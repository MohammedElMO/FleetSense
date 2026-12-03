"""Comparison of submodels: test metrics, group k-fold, Friedman, coverage.

Used by train.py; can also re-print the comparison of a past run:
    uv run python -m fleetsense_ml.tasks.resale.evaluate [run_id]
"""

import sys
from typing import Any

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator

from fleetsense_ml.core import artifacts
from fleetsense_ml.core.conformal import apply_conformal, conformal_quantile, empirical_coverage
from fleetsense_ml.core.logging import get_logger
from fleetsense_ml.core.metrics import regression_metrics
from fleetsense_ml.core.splits import group_kfold_splits
from fleetsense_ml.core.stats import friedman_test

logger = get_logger(__name__)

TASK = "resale"


def evaluate_on_test(
    model: BaseEstimator,
    X_cal: pd.DataFrame,
    y_cal: np.ndarray,
    X_test: pd.DataFrame,
    y_test: np.ndarray,
    coverage: float,
) -> dict[str, Any]:
    """Test metrics in MAD + split-conformal interval quality."""
    cal_pred = model.predict(X_cal)
    test_pred = model.predict(X_test)
    q = conformal_quantile(y_cal, cal_pred, coverage)
    low, high = apply_conformal(test_pred, q)
    return {
        "test": regression_metrics(y_test, test_pred),
        "conformal_q": q,
        "conformal_coverage_target": coverage,
        "conformal_coverage_test": empirical_coverage(y_test, low, high),
    }


def group_kfold_mae(
    build, params: dict, X: pd.DataFrame, y: np.ndarray, group_column_values: pd.Series, n_splits: int
) -> float:
    """MAE on folds where whole car models were never seen in training."""
    df = X.copy()
    df["__group"] = group_column_values.to_numpy()
    scores = []
    for train_idx, test_idx in group_kfold_splits(df, "__group", n_splits):
        model = build(params)
        model.fit(X.iloc[train_idx], y[train_idx])
        pred = model.predict(X.iloc[test_idx])
        scores.append(float(np.mean(np.abs(y[test_idx] - pred))))
    return float(np.mean(scores))


def build_comparison(results: dict[str, dict[str, Any]], champion_metric: str) -> dict[str, Any]:
    """Side-by-side table + Friedman p-value + champion pick."""
    fold_scores = {name: r["cv_fold_maes"] for name, r in results.items()}
    friedman = friedman_test(fold_scores)
    champion = min(results, key=lambda n: results[n]["test"][champion_metric])
    return {
        "champion_metric": champion_metric,
        "champion": champion,
        "friedman": friedman,
        "submodels": {
            name: {
                "params": r["params"],
                "test": r["test"],
                "cv_mae_mean": float(np.mean(r["cv_fold_maes"])),
                "cv_fold_maes": r["cv_fold_maes"],
                "groupkfold_mae": r["groupkfold_mae"],
                "conformal_q": r["conformal_q"],
                "conformal_coverage_test": r["conformal_coverage_test"],
            }
            for name, r in results.items()
        },
    }


def print_comparison(comparison: dict[str, Any]) -> None:
    rows = []
    for name, r in comparison["submodels"].items():
        rows.append(
            {
                "submodel": name + (" *" if name == comparison["champion"] else ""),
                "test_MAE": round(r["test"]["mae"]),
                "test_MAPE_%": round(r["test"]["mape"] * 100, 1),
                "test_RMSE": round(r["test"]["rmse"]),
                "test_R2": round(r["test"]["r2"], 3),
                "cv_MAE": round(r["cv_mae_mean"]),
                "groupKFold_MAE": round(r["groupkfold_mae"]),
                "coverage": round(r["conformal_coverage_test"], 3),
            }
        )
    print(pd.DataFrame(rows).to_string(index=False))
    fr = comparison["friedman"]
    print(f"\nFriedman p-value: {fr['p_value']:.2e}  (* = champion, by {comparison['champion_metric']})")


def main() -> None:
    run_id = sys.argv[1] if len(sys.argv) > 1 else artifacts.list_runs(TASK)[-1]
    comparison = artifacts.load_run_comparison(TASK, run_id)
    print(f"run: {run_id}")
    print_comparison(comparison)


if __name__ == "__main__":
    main()
