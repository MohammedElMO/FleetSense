"""Shared fixtures: a small synthetic MUCars-like dataset.

Tests never touch the real dataset or the network.
"""

import numpy as np
import pandas as pd
import pytest

from fleetsense_ml.core.config import TaskConfig

MAKES = {
    "Dacia": ["Sandero", "Logan", "Duster"],
    "Renault": ["Clio", "Megane"],
    "Peugeot": ["208", "308"],
}
FUELS = ["Diesel", "Petrol"]
GEARBOXES = ["Manual", "Automatic"]
CITIES = ["Casablanca", "Rabat", "Tétouan"]
CONDITIONS = ["New", "Excellent", "Very Good", "Good", "Fair"]


def make_clean_df(n: int = 300, seed: int = 0) -> pd.DataFrame:
    """Canonical columns (as after load.py + clean.py), price learnable from features."""
    rng = np.random.default_rng(seed)
    rows = []
    for _ in range(n):
        make = rng.choice(list(MAKES))
        model = rng.choice(MAKES[make])
        year = int(rng.integers(2005, 2024))
        age = 2024 - year
        km = float(rng.integers(0, 300_000))
        fiscal_hp = int(rng.integers(4, 12))
        price = (
            180_000
            - 7_000 * age
            - 0.25 * km
            + 8_000 * fiscal_hp
            + (20_000 if make == "Peugeot" else 0)
            + rng.normal(0, 6_000)
        )
        rows.append(
            {
                "make": make,
                "model": model,
                "year": float(year),
                "km": km,
                "fuel": rng.choice(FUELS),
                "gearbox": rng.choice(GEARBOXES),
                "fiscal_hp": float(fiscal_hp),
                "city": rng.choice(CITIES),
                "condition": rng.choice(CONDITIONS),
                "price_mad": float(np.clip(price, 8_000, None)),
                "sector": "Centre",
                "origin": "WW in Morocco",
                "first_owner": rng.choice(["Yes", "No"]),
                "doors": 5.0,
                "equipment": "[]",
            }
        )
    return pd.DataFrame(rows)


@pytest.fixture()
def clean_df() -> pd.DataFrame:
    return make_clean_df()


@pytest.fixture()
def task_config() -> TaskConfig:
    return TaskConfig(task="resale", dataset="mucars", cv_folds=2, optuna_trials=1)


@pytest.fixture()
def raw_like_df() -> pd.DataFrame:
    """Stringly-typed rows as they appear in the raw CSV."""
    return pd.DataFrame(
        {
            "Brand": ["Dacia", "DACIA", "Renault", "Peugeot", None, "Dacia"],
            "Model": ["Sandero", "Sandero ", "Clio", "208", "208", "Logan"],
            "Year": ["2018", "2018", "2015", "1980 ou plus ancien", "2020", "2010"],
            "Condition": ["Good", "Good", "Excellent", "Very Good", "New", "Fair"],
            "Mileage": [
                "100 000 - 109 999",
                "100 000 - 109 999",
                "150 000 - 159 999",
                "Plus de 500 000",
                "0 - 4 999",
                "200 000 - 249 999",
            ],
            "Gearbox": ["Manual", "Manual", "Manual", "Automatic", "Manual", "Manual"],
            "Fiscal Power": ["6 CV", "6 CV", "7 CV", "8 CV", "5 CV", "Plus de 41 CV"],
            "Fuel": ["Diesel", "Diesel", "Petrol", "Petrol", "Electrique", "35 000 - 39 999"],
            "Equipment": ["[]", "[]", "[]", "[]", "[]", "[]"],
            "Number of Doors": ["5.0", "5.0", "5.0", "3.0", "5.0", "5.0"],
            "Origin": ["WW in Morocco"] * 6,
            "First Owner": ["No", "No", "Yes", "No", "Yes", "No"],
            "Location": ["Casablanca", "Casablanca", "Rabat", "Tétouan", "Rabat", "Casablanca"],
            "Sector": ["Centre"] * 6,
            "Price": ["90000", "90000", "60000", "30000", "150000", None],
        }
    )
