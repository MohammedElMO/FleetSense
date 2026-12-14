from types import SimpleNamespace
from unittest.mock import Mock

import pandas as pd
from fastapi.testclient import TestClient

from fleetsense_api.main import create_app
from fleetsense_ml.tasks.rental.options import build_options
from fleetsense_ml.tasks.rental.predict import RentalPredictor

BASE = "/api/ai/rental-price"
CAR = dict(make="Ford", model="Fusion", year=2014, automatic=True, category="car", city="Miami", state="FL")


def test_rental_contract(tmp_path, monkeypatch):
    monkeypatch.setenv("ARTIFACTS_DIR", str(tmp_path))
    card = {
        "source": "US",
        "currency": "MAD",
        "submodel": "fixture",
        "run_id": "test",
        "options": build_options(pd.DataFrame([CAR])),
        "metrics": {"mae": 12},
        "fx_date": "2026-12-11",
        "mad_per_usd": 10.2075,
        "coverage_test": 0.89,
        "coverage_target": 0.9,
        "median_interval_width": 100,
        "split_sizes": [10, 2, 2],
        "conformal_q": 0.2,
    }
    app = create_app()
    with TestClient(app) as client:
        assert client.post(BASE + "/predict", json=CAR).status_code == 503
        model = SimpleNamespace(predict=Mock(return_value=[400.0]))
        app.state.model_store.predictors["rental"] = RentalPredictor(model, card)
        assert client.get(BASE + "/options").json()["cities"] == {"FL": ["Miami"]}
        assert "options" not in client.get(BASE + "/model-card").json()
        for invalid in [dict(CAR, year=2024), dict(CAR, city="Marrakech"), {}]:
            assert client.post(BASE + "/predict", json=invalid).status_code == 422
        model.predict.assert_not_called()
        result = client.post(BASE + "/predict", json=CAR)
        assert result.status_code == 200
        estimate = result.json()
        assert estimate["value"] == 400
        assert estimate["low"] < 400 < estimate["high"]
        assert estimate["currency"] == "MAD"
