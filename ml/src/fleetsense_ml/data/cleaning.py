"""Generic cleaning for canonical car-listing DataFrames (any source).

Every source's clean.py is a thin wrapper over clean(); rules live here once.
Each step logs rows before/after into a report dict.
"""

import json
from pathlib import Path

import pandas as pd
from rapidfuzz import fuzz

from fleetsense_ml.core.config import TaskConfig
from fleetsense_ml.core.logging import get_logger
from fleetsense_ml.features.vehicle import normalize_name

logger = get_logger(__name__)

# Two listings are "the same car" if all of these match after normalisation.
NEAR_DUP_COLUMNS = [
    "make",
    "model",
    "year",
    "km",
    "price_mad",
    "city",
    "condition",
    "gearbox",
    "fuel",
    "fiscal_hp",
]

FUZZY_THRESHOLD = 92  # rapidfuzz ratio above which two spellings are one

# French listing vocabulary (avito.ma sources) -> canonical English values.
FRENCH_MAPS = {
    "gearbox": {"Manuelle": "Manual", "Automatique": "Automatic"},
    "fuel": {
        "Diesel": "Diesel",
        "Essence": "Petrol",
        "Hybride": "Hybrid",
        "Electrique": "Electrique",
        "LPG": "LPG",
    },
    "condition": {
        "Neuf": "New",
        "Excellent": "Excellent",
        "Très bon": "Very Good",
        "Bon": "Good",
        "Correct": "Fair",
        "Endommagé": "Damaged",
        "Pour Pièces": "For Parts",
    },
    "origin": {
        "WW au Maroc": "WW in Morocco",
        "Dédouanée": "Customs-cleared car",
        "Importée neuve": "Imported New",
        "Pas encore dédouanée": "Car not yet customs-cleared",
    },
    "first_owner": {"Oui": "Yes", "Non": "No"},
}


def _canonical_spelling(series: pd.Series) -> dict[str, str]:
    """normalized form -> most frequent raw spelling."""
    counts = series.value_counts()
    canonical: dict[str, str] = {}
    for spelling in counts.index:
        key = normalize_name(spelling)
        if key and key not in canonical:
            canonical[key] = spelling  # value_counts is frequency-ordered
    return canonical


def _fuzzy_merge(mapping: dict[str, str]) -> dict[str, str]:
    """Merge near-identical normalized keys into the most frequent one."""
    keys = list(mapping)  # insertion order = frequency order (most frequent first)
    alias: dict[str, str] = {}
    kept: list[str] = []
    for key in keys:
        target = next((k for k in kept if fuzz.ratio(key, k) >= FUZZY_THRESHOLD), None)
        if target is None:
            kept.append(key)
        else:
            alias[key] = target
    return {norm: mapping[alias.get(norm, norm)] for norm in keys}


def unify_spellings(df: pd.DataFrame, column: str, group: str | None = None) -> pd.Series:
    """Map each raw value to its canonical spelling.

    With `group` (e.g. model within make), canonicalisation is done per group so
    that "Clio" of one make never absorbs another make's model name.
    """
    result = df[column].copy()
    if group is None:
        mapping = _fuzzy_merge(_canonical_spelling(df[column].dropna()))
        return result.map(lambda v: mapping.get(normalize_name(v), v))
    for _, idx in df.groupby(group, observed=True).groups.items():
        sub = df.loc[idx, column].dropna()
        if sub.empty:
            continue
        mapping = _fuzzy_merge(_canonical_spelling(sub))
        result.loc[idx] = result.loc[idx].map(lambda v, m=mapping: m.get(normalize_name(v), v))
    return result


def clean(df: pd.DataFrame, config: TaskConfig) -> tuple[pd.DataFrame, dict]:
    report: dict[str, dict[str, int]] = {}

    def step(name: str, before: int, after: int) -> None:
        report[name] = {"rows_before": before, "rows_after": after, "dropped": before - after}
        logger.info("clean/%s: %d -> %d", name, before, after)

    out = df.copy()

    before = len(out)
    out = out.dropna(subset=["make", "model", "price_mad"])
    step("drop_missing_make_model_price", before, len(out))

    before = len(out)
    out["make"] = unify_spellings(out, "make")
    out["model"] = unify_spellings(out, "model", group="make")
    step("unify_make_model_spellings", before, len(out))

    before = len(out)
    b = config.bounds
    out = out[
        out["price_mad"].between(*b.price_mad)
        & out["year"].between(*b.year)
        & (out["km"].isna() | out["km"].between(*b.km))
        & (out["fiscal_hp"].isna() | out["fiscal_hp"].between(*b.fiscal_hp))
    ]
    step("drop_out_of_bounds", before, len(out))

    before = len(out)
    out = out.drop_duplicates()
    step("drop_exact_duplicates", before, len(out))

    before = len(out)
    near_key = out[NEAR_DUP_COLUMNS].apply(
        lambda col: col.map(normalize_name) if col.dtype == object else col
    )
    out = out[~near_key.duplicated(keep="first")]
    step("drop_near_duplicates", before, len(out))

    out = out.reset_index(drop=True)
    return out, report


def write_report(report: dict, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(report, indent=2), encoding="utf-8")
