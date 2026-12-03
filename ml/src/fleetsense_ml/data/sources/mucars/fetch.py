"""Ensure the MUCars raw files are on disk (thin wrapper over data/download.py)."""

from pathlib import Path

from fleetsense_ml.data.download import ensure_downloaded

DATASET = "mucars"


def ensure_mucars_downloaded() -> Path:
    return ensure_downloaded(DATASET)
