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
    city: str
    reference_city: str | None = None


class CityBenchmark(BaseModel):
    date: str
    vehicles: int
    agencies: int
    median_daily_mad: float


class RentalOptions(BaseModel):
    vehicles: list[RentalVehicle]
    cities: list[str]
    benchmarks: dict[str, CityBenchmark]


class RentalCard(BaseModel):
    reference_mad: float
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
    city: str
    reference_city: str
    benchmark: CityBenchmark
    vehicle_factor: float
    value: float
    low: float
    high: float
    currency: str
    model_version: str
    source: str


class RentalPredictor:
    def __init__(self, model, card: dict):
        if not card.get("options") or not card.get("reference_mad", 0) > 0:
            raise FileNotFoundError("Hybrid rental champion missing. Run make train-rental and restart.")
        self.model = model
        self.card = card
        self.model_version = f"{card['run_id']}/{card['submodel']}"
        self.options = RentalOptions.model_validate(card["options"])
        self.vehicles = {(v.make, v.model, v.year, v.category, v.automatic) for v in self.options.vehicles}

    def supports(self, car: RentalRequest) -> bool:
        vehicle = (car.make, car.model, car.year, car.category, car.automatic)
        if vehicle not in self.vehicles or car.city not in self.options.cities:
            return False
        if car.city in self.options.benchmarks:
            return car.reference_city is None
        return car.reference_city is not None and car.reference_city in self.options.benchmarks

    def predict(self, car: RentalRequest) -> RentalEstimate:
        x = features(pd.DataFrame([car.model_dump()]))
        values = np.asarray(self.model.predict(x))
        low, high = apply_conformal(values, self.card["conformal_q"])
        location = car.reference_city or car.city
        market = self.options.benchmarks[location]
        scale = market.median_daily_mad / self.card["reference_mad"]
        return RentalEstimate(
            city=car.city,
            reference_city=location,
            benchmark=market,
            vehicle_factor=float(values[0]) / self.card["reference_mad"],
            value=round(float(values[0]) * scale, 2),
            low=round(float(low[0]) * scale, 2),
            high=round(float(high[0]) * scale, 2),
            currency=self.card["currency"],
            source=self.card["source"],
            model_version=self.model_version,
        )


def variant_key(make: str, model: str) -> tuple[str, str]:
    return ("".join(filter(str.isalnum, make.lower())), "".join(filter(str.isalnum, model.lower())))


def variants_for(model: RentalPredictor) -> dict[tuple[str, str, int, bool], RentalVehicle]:
    return {(*variant_key(v.make, v.model), v.year, v.automatic): v for v in model.options.vehicles}
