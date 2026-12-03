"""Shared prepare flow for every source: download -> load -> clean -> validate -> Parquet."""

from collections.abc import Callable
from pathlib import Path

import pandas as pd

from fleetsense_ml.core import paths
from fleetsense_ml.core.config import load_task
from fleetsense_ml.core.logging import get_logger
from fleetsense_ml.data.cleaning import clean, write_report
from fleetsense_ml.data.download import ensure_downloaded
from fleetsense_ml.data.schemas import CLEAN_SCHEMA, RAW_SCHEMA

logger = get_logger(__name__)

TASK = "resale"  # cleaning bounds come from the task that owns the data


def processed_file(name: str) -> Path:
    return paths.processed_dir(name) / f"{name}_clean.parquet"


def prepare_source(name: str, load_raw: Callable[[Path], pd.DataFrame]) -> Path:
    raw_dir = ensure_downloaded(name)

    df = load_raw(raw_dir)
    RAW_SCHEMA.validate(df, lazy=True)
    logger.info("[%s] loaded %d raw rows", name, len(df))

    config = load_task(TASK)
    cleaned, report = clean(df, config)
    CLEAN_SCHEMA.validate(cleaned, lazy=True)

    write_report(report, paths.interim_dir(name) / "cleaning_report.json")

    out_path = processed_file(name)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cleaned.to_parquet(out_path, index=False)
    logger.info("[%s] wrote %d clean rows -> %s", name, len(cleaned), out_path)
    return out_path
