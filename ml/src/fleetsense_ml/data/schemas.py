"""Shared pandera schemas for canonical car-listing data (any source).

RAW = after a source's load.py (canonical columns, values may be null).
CLEAN = after cleaning (required fields present, bounds applied).

The pipeline fails loudly when data stops looking like what the model expects.
"""

import pandera.pandas as pa
from pandera.pandas import Column, DataFrameSchema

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
    "listing_year",  # year the listings were scraped (age = listing_year - year)
    "source",  # dataset name, e.g. "mucars", "avito2025"
]

RAW_SCHEMA = DataFrameSchema(
    {
        "make": Column(str, nullable=True),
        "model": Column(str, nullable=True),
        "year": Column(float, nullable=True),
        "km": Column(float, nullable=True),
        "fuel": Column(str, nullable=True),
        "gearbox": Column(str, nullable=True),
        "fiscal_hp": Column(float, nullable=True),
        "city": Column(str, nullable=True),
        "condition": Column(str, nullable=True),
        "price_mad": Column(float, nullable=True),
        "sector": Column(str, nullable=True),
        "origin": Column(str, nullable=True),
        "first_owner": Column(str, nullable=True),
        "doors": Column(float, nullable=True),
        "equipment": Column(str, nullable=True),
        "listing_year": Column(float, nullable=False),
        "source": Column(str, nullable=False),
    },
    strict=True,
    name="cars_raw",
)

CLEAN_SCHEMA = DataFrameSchema(
    {
        "make": Column(str, nullable=False),
        "model": Column(str, nullable=False),
        "year": Column(float, pa.Check.between(1980, 2030), nullable=False),
        "km": Column(float, pa.Check.between(0, 1_500_000), nullable=True),
        "fuel": Column(str, nullable=True),
        "gearbox": Column(str, nullable=True),
        "fiscal_hp": Column(float, pa.Check.between(1, 60), nullable=True),
        "city": Column(str, nullable=True),
        "condition": Column(str, nullable=True),
        "price_mad": Column(float, pa.Check.between(5_000, 3_000_000), nullable=False),
        "sector": Column(str, nullable=True),
        "origin": Column(str, nullable=True),
        "first_owner": Column(str, nullable=True),
        "doors": Column(float, nullable=True),
        "equipment": Column(str, nullable=True),
        "listing_year": Column(float, pa.Check.between(2020, 2030), nullable=False),
        "source": Column(str, nullable=False),
    },
    strict=True,
    name="cars_clean",
)
