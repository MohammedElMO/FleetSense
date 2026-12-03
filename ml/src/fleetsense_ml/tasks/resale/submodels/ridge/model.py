"""Ridge regression on one-hot categoricals + scaled numerics, log target."""

from typing import Any

import numpy as np
from sklearn.base import BaseEstimator
from sklearn.compose import TransformedTargetRegressor
from sklearn.linear_model import Ridge
from sklearn.pipeline import Pipeline

from fleetsense_ml.tasks.resale.features import make_preprocessor

NAME = "ridge"


def build(params: dict[str, Any]) -> BaseEstimator:
    pipe = Pipeline(
        [
            ("prep", make_preprocessor(encoding="onehot", scale_numeric=True)),
            (
                "model",
                TransformedTargetRegressor(
                    regressor=Ridge(alpha=float(params.get("alpha", 1.0))),
                    func=np.log1p,
                    inverse_func=np.expm1,
                ),
            ),
        ]
    )
    return pipe


def search_space(trial: Any) -> dict[str, Any]:
    return {"alpha": trial.suggest_float("alpha", 1e-2, 1e3, log=True)}
