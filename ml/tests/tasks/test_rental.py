import numpy as np
import pandas as pd
import pytest

from fleetsense_ml.tasks.rental.features import features
from fleetsense_ml.tasks.rental.train import estimator


def vehicles():
    return pd.DataFrame(
        {
            "make": ["Ford", "Honda"],
            "model": ["Fusion", "Civic"],
            "year": [2014, 2016],
            "category": ["car", "car"],
            "automatic": [True, False],
            "city": ["Iowa Falls ", "Miami"],
            "state": ["IA", "FL"],
            "listing_id": [1, 2],
            "daily_usd": [29, 40],
            "daily_mad": [296.02, 408.30],
            "fx_date": ["2026-12-11"] * 2,
            "mad_per_usd": [10.2075] * 2,
        }
    )


def test_features_exclude_price_and_identifiers():
    x = features(vehicles())
    assert set(x) == {"make", "model", "year", "category", "automatic"}
    pd.testing.assert_frame_equal(x, features(vehicles().drop(columns=["city", "state"])))
    assert x.model.iloc[1] == "honda/civic"
    with pytest.raises(ValueError):
        features(vehicles().assign(make=None))


def test_catboost_roundtrip(tmp_path):
    import joblib

    data = vehicles()
    x = features(data)
    model = estimator("catboost", {"iterations": 2, "verbose": False, "allow_writing_files": False}, 42)
    model.fit(x, data.daily_mad)
    path = tmp_path / "model.joblib"
    joblib.dump(model, path)
    np.testing.assert_allclose(joblib.load(path).predict(x), model.predict(x))
