"""Merging sources: cross-source duplicates are dropped, provenance is kept."""

import pandas as pd

from fleetsense_ml.core.submodel import load_registry  # noqa: F401  (import sanity)
from fleetsense_ml.data.cleaning import NEAR_DUP_COLUMNS, unify_spellings
from fleetsense_ml.features.vehicle import normalize_name


def _row(source, city, price=100_000.0):
    return {
        "make": "Dacia",
        "model": "Sandero",
        "year": 2019.0,
        "km": 100_000.0,
        "fuel": "Diesel",
        "gearbox": "Manual",
        "fiscal_hp": 6.0,
        "city": city,
        "condition": "Good",
        "price_mad": price,
        "sector": None,
        "origin": "WW in Morocco",
        "first_owner": "No",
        "doors": 5.0,
        "equipment": None,
        "listing_year": 2024.0 if source == "mucars" else 2025.0,
        "source": source,
    }


def test_cross_source_duplicates_are_dropped():
    df = pd.DataFrame([_row("mucars", "Casablanca"), _row("avito2025", "Casablanca")])
    near_key = df[NEAR_DUP_COLUMNS].apply(lambda col: col.map(normalize_name) if col.dtype == object else col)
    deduped = df[~near_key.duplicated(keep="first")]
    assert len(deduped) == 1
    assert deduped.iloc[0]["source"] == "mucars"  # first source wins


def test_different_cars_survive_the_merge():
    df = pd.DataFrame([_row("mucars", "Casablanca"), _row("avito2025", "Casablanca", price=120_000.0)])
    near_key = df[NEAR_DUP_COLUMNS].apply(lambda col: col.map(normalize_name) if col.dtype == object else col)
    assert len(df[~near_key.duplicated(keep="first")]) == 2


def test_city_spellings_unify_across_sources():
    df = pd.DataFrame([_row("mucars", "Fes"), _row("avito2026", "Fès")])
    unified = unify_spellings(df, "city")
    assert unified.nunique() == 1


def test_age_uses_each_rows_listing_year(clean_df, task_config):
    from fleetsense_ml.tasks.resale.features import build_training_table

    df_2024 = clean_df.copy()
    df_2024["listing_year"] = 2024.0
    df_2026 = clean_df.copy()
    df_2026["listing_year"] = 2026.0
    X_2024, _ = build_training_table(df_2024, task_config)
    X_2026, _ = build_training_table(df_2026, task_config)
    # the same cars scraped 2 years later are exactly 2 years older
    assert ((X_2026["age"] - X_2024["age"]) == 2).all()
