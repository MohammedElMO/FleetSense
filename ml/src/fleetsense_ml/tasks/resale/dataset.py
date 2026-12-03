"""Processed parquet -> training table (X, y). Ensures the data exists first."""

from pathlib import Path

import pandas as pd

from fleetsense_ml.core.config import TaskConfig, load_task
from fleetsense_ml.core.logging import get_logger
from fleetsense_ml.data.prepare import processed_file
from fleetsense_ml.tasks.resale.features import build_training_table

logger = get_logger(__name__)


def processed_path(config: TaskConfig | None = None) -> Path:
    config = config or load_task("resale")
    return processed_file(config.dataset)


def load_clean_df() -> pd.DataFrame:
    config = load_task("resale")
    path = processed_path(config)
    if not path.exists():
        logger.info("processed data missing; running data preparation")
        from fleetsense_ml.data.sources.merged.prepare import prepare

        prepare()
    return pd.read_parquet(path)


def load_training_table(config: TaskConfig) -> tuple[pd.DataFrame, "pd.Series"]:
    return build_training_table(load_clean_df(), config)
