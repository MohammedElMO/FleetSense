"""Optuna wrapper: every tuned submodel gets the SAME budget and CV protocol."""

from collections.abc import Callable
from typing import Any

import numpy as np
import optuna
import pandas as pd
from sklearn.base import BaseEstimator, clone
from sklearn.metrics import make_scorer, mean_absolute_error
from sklearn.model_selection import KFold, cross_val_score

from fleetsense_ml.core.logging import get_logger

logger = get_logger(__name__)

optuna.logging.set_verbosity(optuna.logging.WARNING)


def tune_submodel(
    build: Callable[[dict[str, Any]], BaseEstimator],
    search_space: Callable[[optuna.Trial], dict[str, Any]],
    X: pd.DataFrame,
    y: np.ndarray,
    n_trials: int,
    cv_folds: int,
    seed: int,
) -> tuple[dict[str, Any], float]:
    """Minimize CV MAE (original units). Returns (best_params, best_cv_mae)."""
    kf = KFold(n_splits=cv_folds, shuffle=True, random_state=seed)
    scorer = make_scorer(mean_absolute_error)

    def objective(trial: optuna.Trial) -> float:
        params = search_space(trial)
        model = build(params)
        scores = cross_val_score(model, X, y, cv=kf, scoring=scorer, n_jobs=1)
        return float(scores.mean())

    study = optuna.create_study(direction="minimize", sampler=optuna.samplers.TPESampler(seed=seed))
    study.optimize(objective, n_trials=n_trials, show_progress_bar=False)
    logger.info("tuning done: %d trials, best CV MAE %.0f MAD", n_trials, study.best_value)
    return dict(study.best_params), float(study.best_value)


def cv_fold_scores(
    model: BaseEstimator, X: pd.DataFrame, y: np.ndarray, cv_folds: int, seed: int
) -> list[float]:
    """Per-fold MAE scores (original units) for the Friedman test."""
    kf = KFold(n_splits=cv_folds, shuffle=True, random_state=seed)
    scorer = make_scorer(mean_absolute_error)
    scores = cross_val_score(clone(model), X, y, cv=kf, scoring=scorer, n_jobs=1)
    return [float(s) for s in scores]
