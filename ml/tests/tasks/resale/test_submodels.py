"""Every registered submodel builds, fits and predicts on the synthetic fixture."""

import numpy as np
import pytest

from fleetsense_ml.core.submodel import load_registry
from fleetsense_ml.tasks.resale.features import build_training_table

FAST_PARAMS = {
    "baseline_median": {},
    "ridge": {"alpha": 1.0},
    "random_forest": {"n_estimators": 10, "max_depth": 6},
    "lightgbm": {"n_estimators": 20, "num_leaves": 15},
    "catboost": {"iterations": 20, "depth": 4},
}

REGISTRY = load_registry("resale")


@pytest.mark.parametrize("name", list(REGISTRY))
def test_submodel_builds_fits_predicts(name, clean_df, task_config):
    X, y = build_training_table(clean_df, task_config)
    model = REGISTRY[name].build(FAST_PARAMS[name])
    model.fit(X, y.to_numpy())
    preds = model.predict(X.iloc[:20])
    assert preds.shape == (20,)
    assert np.all(np.isfinite(preds))
    assert np.all(preds > 0)  # prices in MAD, log-target models exponentiate back


def test_registry_matches_spec():
    assert set(REGISTRY) == {
        "baseline_median",
        "ridge",
        "random_forest",
        "lightgbm",
        "catboost",
    }


def test_older_car_never_worth_more_on_average(clean_df, task_config):
    """The synthetic price drops with age; a fitted model must reflect that."""
    from fleetsense_ml.tasks.resale.features import FEATURE_COLUMNS

    X, y = build_training_table(clean_df, task_config)
    model = REGISTRY["lightgbm"].build(FAST_PARAMS["lightgbm"])
    model.fit(X, y.to_numpy())

    older = X.copy()
    older["age"] = X["age"] + 5
    assert set(older.columns) == set(FEATURE_COLUMNS)
    assert model.predict(older).mean() < model.predict(X).mean()
