"""Attach choices offline so deployments need no training data."""

import hashlib
import json

import pandas as pd
import yaml

from fleetsense_ml.core import paths
from fleetsense_ml.data.rental import benchmarks, source


def build_options(data: pd.DataFrame, markets: pd.DataFrame) -> dict:
    columns = ["make", "model", "year", "category", "automatic"]
    cars = data[columns].drop_duplicates().sort_values(columns)
    config = yaml.safe_load((paths.task_dir("rental") / "config.yaml").read_text(encoding="utf-8"))
    return {
        "vehicles": cars.to_dict("records"),
        "cities": list(dict.fromkeys([*config["moroccan_cities"], *markets.city])),
        "benchmarks": markets.set_index("city").to_dict("index"),
    }


def hybrid_options(data: pd.DataFrame) -> dict:
    press = source("tipcar", "press.html")
    return build_options(data, benchmarks(press.read_text(encoding="utf-8")))


def main() -> None:
    source = paths.processed_dir("rental") / "turo_mad.csv"
    path = paths.champion_dir("rental") / "model_card.json"
    card = json.loads(path.read_text(encoding="utf-8"))
    if hashlib.sha256(source.read_bytes()).hexdigest() != card["dataset_sha256"]:
        raise ValueError("Rental data does not match champion")
    if "reference_mad" not in card:
        raise ValueError("Retrain the geography-free model with make train-rental first")
    card["options"] = hybrid_options(pd.read_csv(source, keep_default_na=False))
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(card, indent=2), encoding="utf-8")
    tmp.replace(path)


if __name__ == "__main__":
    main()
