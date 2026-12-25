"""Export a private market snapshot and an illustrative rental sample offline."""

import pandas as pd

from fleetsense_ml.core import artifacts, paths
from fleetsense_ml.tasks.rental.predict import RentalPredictor, RentalRequest

CITIES = ["Casablanca", "Marrakech", "Rabat", "Tanger", "Fès", "Agadir"]
MODELS = [
    ("Renault", "Clio", 2019, "Economy"),
    ("Dacia", "Duster", 2024, "SUV"),
    ("Peugeot", "208", 2020, "Compact"),
    ("Hyundai", "Tucson", 2021, "SUV"),
    ("Volkswagen", "GOLF 8", 2020, "Compact"),
]


def build() -> None:
    directory = paths.processed_dir("merged")
    data = pd.read_parquet(directory / "merged_clean.parquet").reset_index(drop=True)
    fields = ["make", "model", "year", "km", "fuel", "gearbox", "city", "price_mad", "source"]
    data[fields].to_csv(directory / "market.csv", index_label="listing")
    rental = RentalPredictor(*artifacts.load_champion("rental"))
    choices = {(v.make.lower(), v.model.lower(), v.year, v.automatic): v for v in rental.options.vehicles}
    sample = []
    for photo, (brand, model, first, category) in enumerate(MODELS, 1):
        rows = data.loc[
            (data.make == brand)
            & (data.model == model)
            & (data.year >= first)
            & data.gearbox.notna()
            & (data.km >= 0)
        ].sample(4 * len(CITIES), random_state=42)
        for pos, (idx, car) in enumerate(rows.iterrows()):
            city = CITIES[pos % len(CITIES)]
            ref = city if city in rental.options.benchmarks else "Casablanca"
            rate = rental.options.benchmarks[ref].median_daily_mad
            match = choices.get((brand.lower(), model.lower(), int(car.year), car.gearbox == "Automatic"))
            if match:
                rate = rental.predict(RentalRequest(**match.model_dump(), city=ref)).value
            sample.append((idx, city, category, photo, round(rate), ref, bool(match)))
    columns = ["listing", "city", "category", "photo", "rate", "reference", "matched"]
    fleet = pd.DataFrame(sample, columns=columns)
    fleet.to_csv(directory / "fleet.csv", index=False)
    print(len(data), len(fleet), fleet.matched.sum())


if __name__ == "__main__":
    build()
