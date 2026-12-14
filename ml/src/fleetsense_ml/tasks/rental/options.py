"""Attach choices offline so deployments need no training data."""

import hashlib
import json

import pandas as pd

from fleetsense_ml.core import paths


def build_options(data: pd.DataFrame) -> dict:
    columns = ["make", "model", "year", "category", "automatic"]
    cars = data[columns].drop_duplicates().sort_values(columns)
    cities = data.assign(city=data.city.str.strip()).groupby("state").city
    return {
        "vehicles": cars.to_dict("records"),
        "cities": {state: sorted(set(values)) for state, values in cities},
    }


def main() -> None:
    source = paths.processed_dir("rental") / "turo_mad.csv"
    path = paths.champion_dir("rental") / "model_card.json"
    card = json.loads(path.read_text(encoding="utf-8"))
    if hashlib.sha256(source.read_bytes()).hexdigest() != card["dataset_sha256"]:
        raise ValueError("Rental data does not match champion")
    card["options"] = build_options(pd.read_csv(source, keep_default_na=False))
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(card, indent=2), encoding="utf-8")
    tmp.replace(path)


if __name__ == "__main__":
    main()
