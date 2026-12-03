"""Train every submodel of the resale task, compare them, promote the champion.

    uv run python -m fleetsense_ml.tasks.resale.train [--submodels a,b] [--trials N]

Protocol (docs/architecture.md § training):
  dedup (done in clean) -> 70/15/15 split (seeded) -> tune tuned submodels with
  the same Optuna budget -> fit on train -> score on test (MAE = champion
  metric) -> GroupKFold-by-model -> split-conformal intervals -> Friedman ->
  MLflow -> artifacts -> promote the best test MAE.
"""

import argparse
import hashlib
from datetime import UTC, datetime
from typing import Any

import numpy as np
import pandas as pd

from fleetsense_ml.core import artifacts
from fleetsense_ml.core.config import GlobalConfig, TaskConfig, load_global, load_task
from fleetsense_ml.core.logging import get_logger
from fleetsense_ml.core.splits import train_cal_test_split
from fleetsense_ml.core.submodel import load_params, load_registry
from fleetsense_ml.core.tracking import Tracker
from fleetsense_ml.core.tuning import cv_fold_scores, tune_submodel
from fleetsense_ml.tasks.resale import evaluate as ev
from fleetsense_ml.tasks.resale.dataset import load_clean_df, processed_path
from fleetsense_ml.tasks.resale.explain import shap_top10
from fleetsense_ml.tasks.resale.features import FEATURE_COLUMNS, build_training_table

logger = get_logger(__name__)

TASK = "resale"


def build_options(df: pd.DataFrame, config: TaskConfig) -> dict[str, Any]:
    """Dropdown values served by /api/ai/resale/options."""
    makes = df["make"].value_counts()
    models_by_make = {
        make: sorted(df.loc[df["make"] == make, "model"].dropna().unique().tolist()) for make in makes.index
    }
    return {
        "makes": makes.index.tolist(),
        "models_by_make": models_by_make,
        "fuels": sorted(df["fuel"].dropna().unique().tolist()),
        "gearboxes": sorted(df["gearbox"].dropna().unique().tolist()),
        "cities": sorted(df["city"].dropna().unique().tolist()),
        "conditions": ["New", "Excellent", "Very Good", "Good", "Fair", "Damaged", "For Parts"],
        "origins": sorted(df["origin"].dropna().unique().tolist()),
        "first_owner": ["Yes", "No"],
        "defaults": {
            "condition": "Good",
            "origin": "WW in Morocco",
            "first_owner": "No",
            "doors": 5,
            "km_per_year": config.default_km_per_year,
            "years_ahead": config.years_ahead_max,
        },
    }


def data_stats(df: pd.DataFrame, n_train: int, n_cal: int, n_test: int) -> dict[str, Any]:
    return {
        "rows_clean": len(df),
        "rows_train": n_train,
        "rows_calibration": n_cal,
        "rows_test": n_test,
        "makes": int(df["make"].nunique()),
        "models": int(df["model"].nunique()),
        "cities": int(df["city"].nunique()),
        "year_min": int(df["year"].min()),
        "year_max": int(df["year"].max()),
        "price_median_mad": float(df["price_mad"].median()),
    }


def train_submodel(
    name: str,
    module,
    X_train: pd.DataFrame,
    y_train: np.ndarray,
    X_cal: pd.DataFrame,
    y_cal: np.ndarray,
    X_test: pd.DataFrame,
    y_test: np.ndarray,
    config: TaskConfig,
    trials: int,
) -> dict[str, Any]:
    """Tune (if configured) -> fit -> score one submodel. Returns its results."""
    stored = load_params(TASK, name)
    defaults: dict[str, Any] = stored.get("defaults", {})
    params = dict(defaults)
    tuned_cv_mae = None
    if stored.get("tune", False) and trials > 0:
        logger.info("[%s] tuning with %d trials", name, trials)
        best, tuned_cv_mae = tune_submodel(
            module.build,
            module.search_space,
            X_train,
            y_train,
            n_trials=trials,
            cv_folds=config.cv_folds,
            seed=config.seed,
        )
        params.update(best)

    logger.info("[%s] fitting on %d rows", name, len(X_train))
    model = module.build(params)
    model.fit(X_train, y_train)

    logger.info("[%s] scoring (cv, group k-fold, test)", name)
    fold_maes = cv_fold_scores(model, X_train, y_train, config.cv_folds, config.seed)
    result = ev.evaluate_on_test(model, X_cal, y_cal, X_test, y_test, config.conformal_coverage)
    result.update(
        {
            "params": params,
            "cv_fold_maes": fold_maes,
            "tuned_cv_mae": tuned_cv_mae,
            "groupkfold_mae": ev.group_kfold_mae(
                module.build,
                params,
                X_train,
                y_train,
                X_train[config.group_column],
                config.cv_folds,
            ),
        }
    )
    return {"model": model, **result}


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description="Train resale submodels and promote a champion.")
    parser.add_argument(
        "--submodels", type=str, default=None, help="comma-separated subset (default: all registered)"
    )
    parser.add_argument(
        "--trials",
        type=int,
        default=None,
        help="Optuna trials per tuned submodel (default: config optuna_trials)",
    )
    args = parser.parse_args(argv)

    config = load_task(TASK)
    gconfig: GlobalConfig = load_global()
    trials = args.trials if args.trials is not None else config.optuna_trials
    registry = load_registry(TASK)
    names = args.submodels.split(",") if args.submodels else list(registry)
    unknown = set(names) - set(registry)
    if unknown:
        raise SystemExit(f"unknown submodels: {sorted(unknown)}; registered: {sorted(registry)}")

    df = load_clean_df()
    X, y = build_training_table(df, config)
    y = y.to_numpy(dtype=float)
    train_df, cal_df, test_df = train_cal_test_split(
        df, config.split.train, config.split.calibration, config.split.test, config.seed
    )
    idx = {"train": train_df.index, "cal": cal_df.index, "test": test_df.index}
    X_train, y_train = X.loc[idx["train"]], y[idx["train"]]
    X_cal, y_cal = X.loc[idx["cal"]], y[idx["cal"]]
    X_test, y_test = X.loc[idx["test"]], y[idx["test"]]
    logger.info("split: train=%d cal=%d test=%d", len(X_train), len(X_cal), len(X_test))

    run_id = artifacts.new_run_id()
    tracker = Tracker(f"{gconfig.mlflow_experiment_prefix}-{TASK}")
    results: dict[str, dict[str, Any]] = {}
    for name in names:
        r = train_submodel(
            name, registry[name], X_train, y_train, X_cal, y_cal, X_test, y_test, config, trials
        )
        results[name] = r
        artifacts.save_submodel_run(
            TASK,
            run_id,
            name,
            r["model"],
            r["params"],
            {k: v for k, v in r.items() if k not in ("model", "params")},
        )
        tracker.log_submodel(
            run_id,
            name,
            r["params"],
            {f"test_{k}": v for k, v in r["test"].items()}
            | {"groupkfold_mae": r["groupkfold_mae"], "cv_mae_mean": float(np.mean(r["cv_fold_maes"]))},
        )

    comparison = ev.build_comparison(results, config.champion_metric)
    ev.print_comparison(comparison)

    data_hash = hashlib.sha256(processed_path().read_bytes()).hexdigest()
    artifacts.save_run_metadata(
        TASK,
        run_id,
        comparison,
        {
            "run_id": run_id,
            "created_at": datetime.now(UTC).isoformat(timespec="seconds"),
            "task": TASK,
            "data": {"file": str(processed_path()), "sha256": data_hash, "rows": len(df)},
            "features": FEATURE_COLUMNS,
            "target": config.target,
            "config": config.model_dump(),
            "trials": trials,
            "submodels": names,
        },
    )

    champion = comparison["champion"]
    card = {
        "trained_at": datetime.now(UTC).isoformat(timespec="seconds"),
        "currency": gconfig.currency,
        "target": config.target,
        "log_target": config.log_target,
        "features": FEATURE_COLUMNS,
        "reference_year": config.reference_year,
        "default_km_per_year": config.default_km_per_year,
        "years_ahead_max": config.years_ahead_max,
        "conformal_coverage_target": config.conformal_coverage,
        "metrics": comparison["submodels"][champion]["test"],
        "conformal_q": comparison["submodels"][champion]["conformal_q"],
        "conformal_coverage_test": comparison["submodels"][champion]["conformal_coverage_test"],
        "groupkfold_mae": comparison["submodels"][champion]["groupkfold_mae"],
        "cv_mae_mean": comparison["submodels"][champion]["cv_mae_mean"],
        "comparison": comparison,
        "shap_top10": shap_top10(results[champion]["model"], X_train),
        "options": build_options(df, config),
        "data_stats": data_stats(df, len(X_train), len(X_cal), len(X_test)),
    }
    artifacts.promote(TASK, run_id, champion, card)
    logger.info("run %s done; champion: %s", run_id, champion)


if __name__ == "__main__":
    main()
