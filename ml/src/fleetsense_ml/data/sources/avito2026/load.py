"""Raw avito2026 CSV (Piktoss, mixed FR/EN columns) -> canonical columns.

Source: https://github.com/Piktoss/UsedCarsPricePredection-morocco (data/cars_raw.csv).
Scraped from avito.ma in 2026; numeric price/km already, has city + neighborhood.
Mapping documented in data/README.md.
"""

import re

import pandas as pd

from fleetsense_ml.data.cleaning import FRENCH_MAPS
from fleetsense_ml.data.schemas import CANONICAL_COLUMNS

LISTING_YEAR = 2026
SOURCE = "avito2026"


def _clean_str(value: object) -> object:
    if not isinstance(value, str):
        return None
    value = re.sub(r"\s+", " ", value).strip()
    return value or None


def _map(value: object, mapping: dict[str, str]) -> object:
    value = _clean_str(value)
    return mapping.get(value) if value else None


def load_raw(raw_dir) -> pd.DataFrame:
    from pathlib import Path

    csvs = sorted(Path(raw_dir).glob("*.csv"))
    if not csvs:
        raise FileNotFoundError(f"no CSV in {raw_dir} — run fetch first")
    df = pd.concat([pd.read_csv(c, dtype=str, encoding="utf-8-sig") for c in csvs], ignore_index=True)

    out = pd.DataFrame(
        {
            "make": df["brand"].map(_clean_str),
            "model": df["model"].map(_clean_str),
            "year": pd.to_numeric(df["year"], errors="coerce"),
            "km": pd.to_numeric(df["mileage_km"], errors="coerce"),
            "fuel": df["fuel_type"].map(lambda v: _map(v, FRENCH_MAPS["fuel"])),
            "gearbox": df["transmission"].map(lambda v: _map(v, FRENCH_MAPS["gearbox"])),
            "fiscal_hp": pd.to_numeric(df["fiscal_power_cv"], errors="coerce"),
            "city": df["city"].map(_clean_str),
            "condition": df["condition"].map(lambda v: _map(v, FRENCH_MAPS["condition"])),
            "price_mad": pd.to_numeric(df["price_dh"], errors="coerce"),
            "sector": df["neighborhood"].map(_clean_str),
            "origin": df["origin"].map(lambda v: _map(v, FRENCH_MAPS["origin"])),
            "first_owner": df["first_owner"].map(lambda v: _map(v, FRENCH_MAPS["first_owner"])),
            "doors": pd.to_numeric(df["doors"], errors="coerce"),
            "equipment": None,  # not collected by this source
            "listing_year": float(LISTING_YEAR),
            "source": SOURCE,
        }
    )
    return out[CANONICAL_COLUMNS]
