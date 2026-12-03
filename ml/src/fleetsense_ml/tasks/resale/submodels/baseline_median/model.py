"""Baseline: hierarchical median of (make, model, age) -> (make, model) -> make -> global.

Not tuned. This is the number every real model must beat.
"""

from typing import Any

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, RegressorMixin

NAME = "baseline_median"

_LEVELS = (["make", "model", "age"], ["make", "model"], ["make"])


class MedianBaseline(BaseEstimator, RegressorMixin):
    def fit(self, X: pd.DataFrame, y: np.ndarray) -> "MedianBaseline":
        df = X.copy()
        df["__y"] = np.asarray(y, dtype=float)
        self.medians_: list[dict[tuple, float]] = []
        for cols in _LEVELS:
            grouped = df.groupby(cols, observed=True)["__y"].median()
            self.medians_.append({k if isinstance(k, tuple) else (k,): v for k, v in grouped.items()})
        self.global_ = float(df["__y"].median())
        return self

    def predict(self, X: pd.DataFrame) -> np.ndarray:
        preds = []
        for _, row in X.iterrows():
            value = self.global_
            for cols, table in zip(_LEVELS, self.medians_, strict=True):
                key = tuple(row[c] for c in cols)
                if key in table:
                    value = table[key]
                    break
            preds.append(value)
        return np.asarray(preds, dtype=float)


def build(params: dict[str, Any]) -> MedianBaseline:
    return MedianBaseline()


def search_space(trial: Any) -> dict[str, Any]:
    return {}  # not tuned
