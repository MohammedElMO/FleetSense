"""RandomForestRegressor on ordinal-encoded categoricals, log target."""

from typing import Any

import numpy as np
from sklearn.base import BaseEstimator
from sklearn.compose import TransformedTargetRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.pipeline import Pipeline

from fleetsense_ml.tasks.resale.features import make_preprocessor

NAME = "random_forest"


def build(params: dict[str, Any]) -> BaseEstimator:
    rf = RandomForestRegressor(
        n_estimators=int(params.get("n_estimators", 200)),
        max_depth=params.get("max_depth"),
        min_samples_leaf=int(params.get("min_samples_leaf", 1)),
        max_features=params.get("max_features", 0.7),
        n_jobs=-1,
        random_state=int(params.get("random_state", 42)),
    )
    return Pipeline(
        [
            ("prep", make_preprocessor(encoding="ordinal", impute_numeric=True)),
            (
                "model",
                TransformedTargetRegressor(regressor=rf, func=np.log1p, inverse_func=np.expm1),
            ),
        ]
    )


def search_space(trial: Any) -> dict[str, Any]:
    return {
        "n_estimators": trial.suggest_int("n_estimators", 100, 300),
        "max_depth": trial.suggest_int("max_depth", 8, 30),
        "min_samples_leaf": trial.suggest_int("min_samples_leaf", 1, 8),
        "max_features": trial.suggest_float("max_features", 0.4, 1.0),
    }
