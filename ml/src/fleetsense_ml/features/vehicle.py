"""Car features shared by every vehicle-related task (resale today, rental price next).

Pure functions only: DataFrame in, DataFrame out. No I/O, no globals.
"""

import re
import unicodedata

import pandas as pd


def normalize_name(value: object) -> str:
    """Lowercase, strip accents, collapse non-alphanumerics to single spaces.

    Used to compare make/model spellings ("Mercedes-Benz" == "mercedes benz").
    """
    if not isinstance(value, str):
        return ""
    value = unicodedata.normalize("NFKD", value)
    value = "".join(c for c in value if not unicodedata.combining(c))
    value = re.sub(r"[^a-zA-Z0-9]+", " ", value.lower())
    return value.strip()


def add_age(df: pd.DataFrame, reference_year: int | pd.Series, year_column: str = "year") -> pd.DataFrame:
    """age = reference_year - year (clipped at 0). `reference_year` is the year
    the listing was scraped — a single int, or a per-row Series (listings from
    different scrape years in one table)."""
    out = df.copy()
    out["age"] = (reference_year - out[year_column]).clip(lower=0)
    return out


def add_usage(df: pd.DataFrame, km_column: str = "km", age_column: str = "age") -> pd.DataFrame:
    """km_per_age: average yearly usage. A new car (age 0) counts as 1 year."""
    out = df.copy()
    denominator = out[age_column].clip(lower=1)
    out["km_per_age"] = out[km_column] / denominator
    return out


def add_vehicle_features(df: pd.DataFrame, reference_year: int | pd.Series) -> pd.DataFrame:
    return add_usage(add_age(df, reference_year))


def car_age(year: float, as_of_year: int) -> float:
    """Age of a car built in `year`, as of `as_of_year` (used at prediction time)."""
    return max(as_of_year - year, 0)
