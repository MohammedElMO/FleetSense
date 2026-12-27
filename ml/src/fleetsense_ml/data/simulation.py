"""Prepare the extended, opt-in simulation without changing the 120-car seed."""

from functools import cache

import pandas as pd

from fleetsense_ml.core import artifacts, paths
from fleetsense_ml.data.showroom import CITIES, MODELS
from fleetsense_ml.tasks.rental.predict import RentalPredictor, RentalRequest, variant_key, variants_for


def build() -> None:
    directory = paths.processed_dir("merged")
    data = pd.read_csv(directory / "market.csv", keep_default_na=False)
    seed = set(pd.read_csv(directory / "fleet.csv").listing)
    predictor = RentalPredictor(*artifacts.load_champion("rental"))
    variants = variants_for(predictor)
    categories = {variant_key(b, m): c for b, m, _, c in MODELS}
    for v in predictor.options.vehicles:
        category = {"suv": "SUV", "truck": "Pickup", "minivan": "Van", "van": "Van"}.get(v.category)
        if category:
            categories.setdefault(variant_key(v.make, v.model), category)

    @cache
    def quote(make: str, model: str, year: int, automatic: bool, ref: str) -> tuple[int, str, int]:
        for offset in (0, -1, 1, -2, 2):
            match = variants.get((make, model, year + offset, automatic))
            if match:
                request = RentalRequest(**match.model_dump(), city=ref)
                rate = round(predictor.predict(request).value)
                return rate, "near" if offset else "model", year + offset
        return round(predictor.options.benchmarks[ref].median_daily_mad), "median", 0

    rows = []
    for car in data.itertuples(index=False):
        if car.listing in seed or car.gearbox not in ("Automatic", "Manual"):
            continue
        city = car.city if car.city in CITIES else CITIES[car.listing % len(CITIES)]
        ref = city if city in predictor.options.benchmarks else "Casablanca"
        pair = variant_key(car.make, car.model)
        rate, method, basis = quote(*pair, int(car.year), car.gearbox == "Automatic", ref)
        rows.append((car.listing, city, categories.get(pair, ""), rate, ref, method, basis))
    columns = ["listing", "city", "category", "rate", "reference", "method", "basis"]
    fleet = pd.DataFrame(rows, columns=columns)
    if not fleet.listing.is_unique or (fleet.rate <= 0).any():
        raise ValueError("Invalid inventory or daily prices")
    fleet.to_csv(directory / "simulation.csv", index=False)
    print(fleet.groupby("method").size().to_dict(), "excluded", len(data) - len(seed) - len(fleet))


if __name__ == "__main__":
    build()
