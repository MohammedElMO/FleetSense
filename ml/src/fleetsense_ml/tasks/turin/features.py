"""Aggregate trip starts without retaining any coordinates."""

import hashlib
import io
import zipfile

import httpx
import numpy as np
import pandas as pd

from fleetsense_ml.core import paths
from fleetsense_ml.data.catalog import get_entry


def trip_starts(zone: str) -> pd.Series:
    entry = get_entry("turin")
    path = paths.raw_dir("demand_research") / "turin.zip"
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        response = httpx.get(entry["url"], follow_redirects=True, timeout=90)
        response.raise_for_status()
        path.write_bytes(response.content)
    with zipfile.ZipFile(path) as archive:
        (name,) = [n for n in archive.namelist() if n.endswith("Torino_bookings.csv")]
        csv = archive.read(name)
    if hashlib.sha256(csv).hexdigest() != entry["csv_sha256"]:
        raise ValueError("Unexpected Turin data revision")
    starts = pd.read_csv(io.BytesIO(csv), usecols=["init_time"]).init_time
    if starts.isna().any():
        raise ValueError("Missing start timestamps")
    return pd.to_datetime(starts, unit="s", utc=True).dt.tz_convert(zone)


def hourly(starts: pd.Series) -> pd.Series:
    counts = starts.value_counts().sort_index().resample("h").sum()
    days = counts.index.normalize()
    return counts[(days > days.min()) & (days < days.max())].rename("trips")


def predictors(counts: pd.Series) -> pd.DataFrame:
    idx = counts.index
    wall = idx.tz_localize(None)
    # Both occurrences of 02:00 on the fall-back day remain separate targets.
    by_clock = counts.groupby(wall).mean()
    x = pd.DataFrame(index=idx)
    x["hour"] = idx.hour
    x["weekday"] = idx.day_of_week
    x["weekend"] = (idx.day_of_week >= 5).astype(int)
    x["hour_sin"] = np.sin(idx.hour * np.pi / 12)
    x["hour_cos"] = np.cos(idx.hour * np.pi / 12)
    for lag in (1, 2, 3):
        x[f"lag_{lag}h"] = counts.shift(lag)
    for lag in (1, 7):
        x[f"lag_{lag}d"] = by_clock.reindex(wall - pd.Timedelta(days=lag)).to_numpy()
    for hours in (3, 24, 168):
        x[f"mean_{hours}h"] = counts.shift(1).rolling(hours).mean()
    return x.dropna()
