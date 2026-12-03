"""Merged dataset: all car-listing sources -> one training table.

    uv run python -m fleetsense_ml.data.sources.merged.prepare     (or `make data`)

Each source is prepared (idempotent) then concatenated; spellings are unified
ACROSS sources (make, model within make, city) and near-duplicates across
sources (same car listed on two platforms) are dropped. Provenance is kept in
the `source` column and the merge report.
"""

import pandas as pd

from fleetsense_ml.core import paths
from fleetsense_ml.core.config import load_task
from fleetsense_ml.core.logging import get_logger
from fleetsense_ml.data.cleaning import NEAR_DUP_COLUMNS, unify_spellings, write_report
from fleetsense_ml.data.prepare import prepare_source, processed_file
from fleetsense_ml.data.schemas import CLEAN_SCHEMA
from fleetsense_ml.features.vehicle import normalize_name

logger = get_logger(__name__)

SOURCES = {
    "mucars": "fleetsense_ml.data.sources.mucars.load",
    "avito2025": "fleetsense_ml.data.sources.avito2025.load",
    "avito2026": "fleetsense_ml.data.sources.avito2026.load",
}


def _load_module(path: str):
    import importlib

    return importlib.import_module(path)


def prepare() -> "paths.Path":
    frames = []
    per_source: dict[str, int] = {}
    for name, module_path in SOURCES.items():
        load_raw = _load_module(module_path).load_raw
        prepare_source(name, load_raw)
        df = pd.read_parquet(processed_file(name))
        per_source[name] = len(df)
        frames.append(df)

    merged = pd.concat(frames, ignore_index=True)
    rows_concat = len(merged)

    # unify spellings across sources (Fes/Fès, DACIA/Dacia, ...)
    merged["make"] = unify_spellings(merged, "make")
    merged["model"] = unify_spellings(merged, "model", group="make")
    merged["city"] = unify_spellings(merged, "city")

    near_key = merged[NEAR_DUP_COLUMNS].apply(
        lambda col: col.map(normalize_name) if col.dtype == object else col
    )
    merged = merged[~near_key.duplicated(keep="first")].reset_index(drop=True)
    rows_final = len(merged)

    CLEAN_SCHEMA.validate(merged, lazy=True)

    out = processed_file("merged")
    out.parent.mkdir(parents=True, exist_ok=True)
    merged.to_parquet(out, index=False)

    config = load_task("resale")
    report = {
        "sources": per_source,
        "rows_concatenated": rows_concat,
        "rows_dropped_cross_source_duplicates": rows_concat - rows_final,
        "rows_final": rows_final,
        "by_source": merged["source"].value_counts().to_dict(),
        "bounds": config.bounds.model_dump(),
    }
    write_report(report, paths.interim_dir("merged") / "merge_report.json")
    logger.info(
        "merged: %d rows (%s), dropped %d cross-source duplicates -> %s",
        rows_final,
        report["by_source"],
        rows_concat - rows_final,
        out,
    )
    return out


def main() -> None:
    prepare()


if __name__ == "__main__":
    main()
