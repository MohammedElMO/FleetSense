"""LGBMRegressor on ordinal-encoded categoricals, log target."""

from typing import Any

import numpy as np
from lightgbm import LGBMRegressor
from sklearn.base import BaseEstimator
from sklearn.compose import TransformedTargetRegressor
from sklearn.pipeline import Pipeline

from fleetsense_ml.tasks.resale.features import make_preprocessor

NAME = "lightgbm"


def build(params: dict[str, Any]) -> BaseEstimator:
    lgbm = LGBMRegressor(
        n_estimators=int(params.get("n_estimators", 500)),
        learning_rate=float(params.get("learning_rate", 0.05)),
        num_leaves=int(params.get("num_leaves", 63)),
        min_child_samples=int(params.get("min_child_samples", 20)),
        subsample=float(params.get("subsample", 0.9)),
        subsample_freq=1,
        colsample_bytree=float(params.get("colsample_bytree", 0.9)),
        reg_lambda=float(params.get("reg_lambda", 1.0)),
        n_jobs=-1,
        random_state=int(params.get("random_state", 42)),
        verbose=-1,
    )
    return Pipeline(
        [
            ("prep", make_preprocessor(encoding="ordinal", impute_numeric=True)),
            (
                "model",
                TransformedTargetRegressor(regressor=lgbm, func=np.log1p, inverse_func=np.expm1),
            ),
        ]
    )


def search_space(trial: Any) -> dict[str, Any]:
    return {
        "n_estimators": trial.suggest_int("n_estimators", 200, 800),
        "learning_rate": trial.suggest_float("learning_rate", 0.02, 0.2, log=True),
        "num_leaves": trial.suggest_int("num_leaves", 15, 127),
        "min_child_samples": trial.suggest_int("min_child_samples", 5, 60),
        "subsample": trial.suggest_float("subsample", 0.6, 1.0),
        "colsample_bytree": trial.suggest_float("colsample_bytree", 0.6, 1.0),
        "reg_lambda": trial.suggest_float("reg_lambda", 1e-2, 10.0, log=True),
    }
