"""Raw MUCars CSV -> DataFrame with canonical columns.

Column mapping documented in data/README.md. Parsers here are deliberately
strict: anything unexpected becomes null and is handled (or dropped) by clean.py.
"""

import re
from pathlib import Path

import numpy as np
import pandas as pd

RAW_FILE = "cars_dataframe.csv"

# Mileage bins look like "100 000 - 109 999"; the open bin is "Plus de 500 000".
_KM_RANGE = re.compile(r"^\s*(\d[\d\s]*?)\s*-\s*(\d[\d\s]*?)\s*$")
_KM_OPEN = re.compile(r"^\s*Plus de\s+(\d[\d\s]*?)\s*$", re.IGNORECASE)
_FISCAL = re.compile(r"^\s*(\d+)\s*CV\s*$")
_FISCAL_OPEN = re.compile(r"^\s*Plus de\s+(\d+)\s*CV\s*$", re.IGNORECASE)

KNOWN_FUELS = {"Diesel", "Petrol", "Hybrid", "Electrique", "LPG"}
KNOWN_GEARBOXES = {"Manual", "Automatic"}
KNOWN_CONDITIONS = {"New", "Excellent", "Very Good", "Good", "Fair", "Damaged", "For Parts"}
KNOWN_ORIGINS = {
    "WW in Morocco",
    "Customs-cleared car",
    "Imported New",
    "Car not yet customs-cleared",
}

CANONICAL_COLUMNS = [
    "make",
    "model",
    "year",
    "km",
    "fuel",
    "gearbox",
    "fiscal_hp",
    "city",
    "condition",
    "price_mad",
    "sector",
    "origin",
    "first_owner",
    "doors",
    "equipment",
    "listing_year",
    "source",
]

LISTING_YEAR = 2024  # MUCars was collected in 2024
SOURCE = "mucars"


def parse_km(value: object) -> float:
    """Bin midpoint; open bin -> lower bound + half the width of the top closed bin."""
    if not isinstance(value, str):
        return np.nan
    m = _KM_RANGE.match(value)
    if m:
        low = float(m.group(1).replace(" ", ""))
        high = float(m.group(2).replace(" ", ""))
        return (low + high) / 2
    m = _KM_OPEN.match(value)
    if m:
        return float(m.group(1).replace(" ", "")) + 25_000  # top bins are 50k wide
    return np.nan


def parse_fiscal_hp(value: object) -> float:
    if not isinstance(value, str):
        return np.nan
    m = _FISCAL.match(value)
    if m:
        return float(m.group(1))
    m = _FISCAL_OPEN.match(value)
    if m:
        return float(m.group(1)) + 1  # "Plus de 41 CV" -> 42
    return np.nan


def parse_year(value: object) -> float:
    if not isinstance(value, str):
        return np.nan
    value = value.strip()
    if value == "1980 ou plus ancien":
        return 1980.0
    if re.fullmatch(r"\d{4}", value):
        return float(value)
    return np.nan


def _clean_str(value: object) -> object:
    if not isinstance(value, str):
        return None
    value = re.sub(r"\s+", " ", value).strip()
    return value or None


def _restrict(value: object, known: set[str]) -> object:
    return value if value in known else None


def find_raw_csv(raw_dir) -> Path:
    """The raw CSV inside data/raw/mucars/ (name depends on the download source)."""
    raw_dir = Path(raw_dir)
    preferred = raw_dir / RAW_FILE
    if preferred.exists():
        return preferred
    csvs = sorted(raw_dir.glob("*.csv"))
    if len(csvs) == 1:
        return csvs[0]
    raise FileNotFoundError(f"expected one CSV in {raw_dir}, found {[c.name for c in csvs]}")


def load_raw(raw_dir) -> pd.DataFrame:
    """Read the raw CSV and map to canonical columns (no row filtering here)."""
    df = pd.read_csv(find_raw_csv(raw_dir), dtype=str)
    out = pd.DataFrame(
        {
            "make": df["Brand"].map(_clean_str),
            "model": df["Model"].map(_clean_str),
            "year": df["Year"].map(parse_year),
            "km": df["Mileage"].map(parse_km),
            "fuel": df["Fuel"].map(_clean_str).map(lambda v: _restrict(v, KNOWN_FUELS)),
            "gearbox": df["Gearbox"].map(_clean_str).map(lambda v: _restrict(v, KNOWN_GEARBOXES)),
            "fiscal_hp": df["Fiscal Power"].map(parse_fiscal_hp),
            "city": df["Location"].map(_clean_str),
            "condition": df["Condition"].map(_clean_str).map(lambda v: _restrict(v, KNOWN_CONDITIONS)),
            "price_mad": pd.to_numeric(df["Price"], errors="coerce"),
            "sector": df["Sector"].map(_clean_str),
            "origin": df["Origin"].map(_clean_str).map(lambda v: _restrict(v, KNOWN_ORIGINS)),
            "first_owner": df["First Owner"].map(_clean_str).map(lambda v: _restrict(v, {"Yes", "No"})),
            "doors": pd.to_numeric(df["Number of Doors"], errors="coerce"),
            "equipment": df["Equipment"].map(_clean_str),
            "listing_year": float(LISTING_YEAR),
            "source": SOURCE,
        }
    )
    return out[CANONICAL_COLUMNS]
