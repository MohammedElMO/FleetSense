"""Serve the offline Turo champion and its calibrated daily range."""

import numpy as np
import pandas as pd
from pydantic import BaseModel

from fleetsense_ml.core.conformal import apply_conformal
from fleetsense_ml.tasks.rental.features import features


class RentalVehicle(BaseModel):
    make: str
    model: str
    year: int
    category: str
    automatic: bool


class RentalRequest(RentalVehicle):
    state: str
    city: str


class RentalOptions(BaseModel):
    vehicles: list[RentalVehicle]
    cities: dict[str, list[str]]


class RentalCard(BaseModel):
    run_id: str
    submodel: str
    source: str
    fx_date: str
    mad_per_usd: float
    metrics: dict[str, float]
    coverage_target: float
    coverage_test: float
    median_interval_width: float
    split_sizes: list[int]


class RentalEstimate(BaseModel):
    value: float
    low: float
    high: float
    currency: str
    model_version: str
    source: str


class RentalPredictor:
    def __init__(self, model, card: dict):
        if not card.get("options"):
            raise FileNotFoundError("Missing rental choices. Run make rental-options and restart.")
        self.model = model
        self.card = card
        self.model_version = f"{card['run_id']}/{card['submodel']}"
        self.options = RentalOptions.model_validate(card["options"])
        self.vehicles = {(v.make, v.model, v.year, v.category, v.automatic) for v in self.options.vehicles}

    def supports(self, car: RentalRequest) -> bool:
        vehicle = (car.make, car.model, car.year, car.category, car.automatic)
        return vehicle in self.vehicles and car.city in self.options.cities.get(car.state, [])

    def predict(self, car: RentalRequest) -> RentalEstimate:
        x = features(pd.DataFrame([car.model_dump()]))
        values = np.asarray(self.model.predict(x))
        low, high = apply_conformal(values, self.card["conformal_q"])
        return RentalEstimate(
            value=round(float(values[0]), 2),
            low=round(float(low[0]), 2),
            high=round(float(high[0]), 2),
            currency=self.card["currency"],
            source=self.card["source"],
            model_version=self.model_version,
        )
