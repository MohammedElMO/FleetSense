"""Raw avito2025 CSVs (CarPriceMA, French columns) -> canonical columns.

Source: https://github.com/Rhaoufalkhadija/CarPriceMA (Data/avito_pfm1.csv + pfm2).
Scraped from avito.ma in July 2025. No city column in this source.
Mapping documented in data/README.md.
"""

import re

import numpy as np
import pandas as pd

from fleetsense_ml.data.cleaning import FRENCH_MAPS
from fleetsense_ml.data.schemas import CANONICAL_COLUMNS
from fleetsense_ml.data.sources.mucars.load import parse_fiscal_hp, parse_km

LISTING_YEAR = 2025
SOURCE = "avito2025"

_PRICE = re.compile(r"[^\d]")


def parse_price(value: object) -> float:
    """ "155 000 DH" (with narrow no-break spaces) -> 155000.0"""
    if not isinstance(value, str):
        return np.nan
    digits = _PRICE.sub("", value)
    return float(digits) if digits else np.nan


def parse_year(value: object) -> float:
    if not isinstance(value, str):
        return np.nan
    value = value.strip()
    return float(value) if re.fullmatch(r"\d{4}", value) else np.nan


def _clean_str(value: object) -> object:
    if not isinstance(value, str):
        return None
    value = re.sub(r"\s+", " ", value).strip()
    return value or None


def _map(value: object, mapping: dict[str, str]) -> object:
    value = _clean_str(value)
    return mapping.get(value) if value else None


def load_raw(raw_dir) -> pd.DataFrame:
    """Concatenate the source's CSVs and map to canonical columns."""
    from pathlib import Path

    csvs = sorted(Path(raw_dir).glob("*.csv"))
    if not csvs:
        raise FileNotFoundError(f"no CSV in {raw_dir} — run fetch first")
    df = pd.concat([pd.read_csv(c, dtype=str) for c in csvs], ignore_index=True)

    out = pd.DataFrame(
        {
            "make": df["Marque"].map(_clean_str),
            "model": df["Model"].map(_clean_str),
            "year": df["Année"].map(parse_year),
            "km": df["kilometrage"].map(parse_km),
            "fuel": df["Carburant"].map(lambda v: _map(v, FRENCH_MAPS["fuel"])),
            "gearbox": df["BoiteàV"].map(lambda v: _map(v, FRENCH_MAPS["gearbox"])),
            "fiscal_hp": df["Puissance fiscale"].map(parse_fiscal_hp),
            "city": None,  # this source has no location column
            "condition": df["Etat"].map(lambda v: _map(v, FRENCH_MAPS["condition"])),
            "price_mad": df["Prix"].map(parse_price),
            "sector": None,
            "origin": df["Origine"].map(lambda v: _map(v, FRENCH_MAPS["origin"])),
            "first_owner": df["Première main"].map(lambda v: _map(v, FRENCH_MAPS["first_owner"])),
            "doors": pd.to_numeric(df["NBporte"], errors="coerce"),
            "equipment": df["équipements"].map(_clean_str),
            "listing_year": float(LISTING_YEAR),
            "source": SOURCE,
        }
    )
    return out[CANONICAL_COLUMNS]
