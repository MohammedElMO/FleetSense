"""ResalePredictor: the champion, wrapped with the prediction business rules.

- today's value + 90% conformal range
- value curve 0..N years ahead (same car, older, more km)
- never predicts a value that goes UP over time (corrects + warns)
- predicts unseen makes/models but says so in the warnings
"""

from datetime import datetime
from typing import Any

import numpy as np
from sklearn.base import BaseEstimator

from fleetsense_ml.core.config import TaskConfig, load_task
from fleetsense_ml.core.conformal import apply_conformal
from fleetsense_ml.tasks.resale.features import car_to_frame
from fleetsense_ml.tasks.resale.schemas import CurvePoint, ResaleRequest, ResaleResponse, ValueRange

TASK = "resale"


class ResalePredictor:
    def __init__(self, model: BaseEstimator, card: dict[str, Any], config: TaskConfig | None = None):
        self.model = model
        self.card = card
        self.config = config or load_task(TASK)
        self.q: float = float(card["conformal_q"])
        self.model_version = f"{card['run_id']}/{card['submodel']}"

    @classmethod
    def from_champion(cls, model: BaseEstimator, card: dict[str, Any]) -> "ResalePredictor":
        return cls(model, card)

    # -- helpers -----------------------------------------------------------

    def _defaults(self) -> dict[str, Any]:
        return self.card.get("options", {}).get("defaults", {})

    def _fill(self, car: ResaleRequest) -> dict[str, Any]:
        d = self._defaults()
        return {
            "make": car.make,
            "model": car.model,
            "year": car.year,
            "km": car.km,
            "fuel": car.fuel,
            "gearbox": car.gearbox,
            "fiscal_hp": car.fiscal_hp,
            "city": car.city,
            "condition": car.condition or d.get("condition", "Good"),
            "origin": car.origin or d.get("origin", "WW in Morocco"),
            "first_owner": car.first_owner or d.get("first_owner", "No"),
            "doors": car.doors if car.doors is not None else d.get("doors", 5),
        }

    def _warnings_for(self, car: ResaleRequest) -> list[str]:
        warnings = []
        options = self.card.get("options", {})
        makes = options.get("makes", [])
        if makes and car.make not in makes:
            warnings.append(
                f"make {car.make!r} was never seen in training; this prediction is an extrapolation"
            )
        elif makes:
            known_models = options.get("models_by_make", {}).get(car.make, [])
            if known_models and car.model not in known_models:
                warnings.append(
                    f"model {car.model!r} was never seen for make {car.make!r} in training; "
                    "this prediction is an extrapolation"
                )
        return warnings

    def _value_range(self, value: float) -> ValueRange:
        low, high = apply_conformal(np.array([value]), self.q)
        return ValueRange(
            value=round(float(value), 0), low=round(float(low[0]), 0), high=round(float(high[0]), 0)
        )

    def _predict_one(self, features: dict[str, Any], as_of_year: int) -> float:
        frame = car_to_frame(features, self.config.reference_year, as_of_year)
        return float(self.model.predict(frame)[0])

    # -- public API --------------------------------------------------------

    def predict(self, car: ResaleRequest, as_of_year: int | None = None) -> ResaleResponse:
        as_of_year = as_of_year or datetime.now().year
        d = self._defaults()
        km_per_year = car.km_per_year or int(d.get("km_per_year", self.config.default_km_per_year))
        years_ahead = car.years_ahead if car.years_ahead is not None else self.config.years_ahead_max
        years_ahead = min(years_ahead, 10)

        filled = self._fill(car)
        warnings = self._warnings_for(car)

        curve: list[CurvePoint] = []
        previous_value = float("inf")
        capped = False
        for t in range(years_ahead + 1):
            features = {**filled, "km": filled["km"] + t * km_per_year, "year": filled["year"]}
            frame = car_to_frame(features, self.config.reference_year, as_of_year + t)
            value = float(self.model.predict(frame)[0])
            if value > previous_value:
                value = previous_value
                capped = True
            previous_value = value
            rng = self._value_range(value)
            curve.append(
                CurvePoint(
                    years_ahead=t,
                    age=int(as_of_year + t - filled["year"]),
                    km=int(features["km"]),
                    **rng.model_dump(),
                )
            )
        if capped:
            warnings.append(
                "the raw model output increased for an older car; the curve was capped "
                "so the value never goes up over time"
            )

        return ResaleResponse(
            model_version=self.model_version,
            currency=self.card.get("currency", "MAD"),
            current=ValueRange(value=curve[0].value, low=curve[0].low, high=curve[0].high),
            curve=curve,
            warnings=warnings,
        )
