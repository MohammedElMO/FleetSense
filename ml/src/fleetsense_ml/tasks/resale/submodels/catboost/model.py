"""CatBoostRegressor with native categorical handling, log target.

CatBoost needs the raw columns plus the list of categorical names, which a
ColumnTransformer would destroy — so this submodel is a small sklearn-compatible
wrapper instead of a Pipeline. It is still ONE picklable object whose predict()
transforms inputs exactly as fit() did.
"""

from typing import Any

import numpy as np
import pandas as pd
from catboost import CatBoostRegressor
from sklearn.base import BaseEstimator, RegressorMixin

from fleetsense_ml.tasks.resale.features import (
    CATEGORICAL_FEATURES,
    MISSING_CATEGORY,
    NUMERIC_FEATURES,
)

NAME = "catboost"


class CatBoostNative(BaseEstimator, RegressorMixin):
    def __init__(
        self,
        iterations: int = 500,
        learning_rate: float = 0.08,
        depth: int = 8,
        l2_leaf_reg: float = 3.0,
        random_strength: float = 1.0,
        bagging_temperature: float = 1.0,
        log_target: bool = True,
        random_state: int = 42,
    ):
        self.iterations = iterations
        self.learning_rate = learning_rate
        self.depth = depth
        self.l2_leaf_reg = l2_leaf_reg
        self.random_strength = random_strength
        self.bagging_temperature = bagging_temperature
        self.log_target = log_target
        self.random_state = random_state

    def _prepare(self, X: pd.DataFrame) -> pd.DataFrame:
        out = X.copy()
        for col in CATEGORICAL_FEATURES:
            out[col] = out[col].fillna(MISSING_CATEGORY).astype(str)
        return out[CATEGORICAL_FEATURES + NUMERIC_FEATURES]

    def fit(self, X: pd.DataFrame, y: np.ndarray) -> "CatBoostNative":
        y = np.asarray(y, dtype=float)
        self.model_ = CatBoostRegressor(
            iterations=self.iterations,
            learning_rate=self.learning_rate,
            depth=self.depth,
            l2_leaf_reg=self.l2_leaf_reg,
            random_strength=self.random_strength,
            bagging_temperature=self.bagging_temperature,
            cat_features=CATEGORICAL_FEATURES,
            loss_function="RMSE",
            random_seed=self.random_state,
            thread_count=-1,
            verbose=0,
            allow_writing_files=False,
        )
        target = np.log1p(y) if self.log_target else y
        self.model_.fit(self._prepare(X), target)
        return self

    def predict(self, X: pd.DataFrame) -> np.ndarray:
        preds = np.asarray(self.model_.predict(self._prepare(X)), dtype=float)
        return np.expm1(preds) if self.log_target else preds


def build(params: dict[str, Any]) -> CatBoostNative:
    return CatBoostNative(**{k: v for k, v in params.items() if k in CatBoostNative().get_params()})


def search_space(trial: Any) -> dict[str, Any]:
    return {
        "iterations": trial.suggest_int("iterations", 300, 800),
        "learning_rate": trial.suggest_float("learning_rate", 0.02, 0.2, log=True),
        "depth": trial.suggest_int("depth", 4, 10),
        "l2_leaf_reg": trial.suggest_float("l2_leaf_reg", 1.0, 10.0, log=True),
        "random_strength": trial.suggest_float("random_strength", 0.1, 5.0, log=True),
        "bagging_temperature": trial.suggest_float("bagging_temperature", 0.0, 3.0),
    }
