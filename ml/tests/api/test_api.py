"""Contract tests for the API: 200 shapes, 422 on bad input, 503 without a champion."""

import pytest
from fastapi.testclient import TestClient

from fleetsense_api.main import create_app
from fleetsense_ml.core import artifacts
from fleetsense_ml.core.submodel import load_registry
from fleetsense_ml.tasks.resale.features import build_training_table

VALID_CAR = {
    "make": "Dacia",
    "model": "Sandero",
    "year": 2019,
    "km": 85000,
    "fuel": "Diesel",
    "gearbox": "Manual",
    "fiscal_hp": 6,
    "city": "Casablanca",
}


@pytest.fixture()
def client(tmp_path, clean_df, task_config, monkeypatch):
    """App with a real (tiny) champion trained on synthetic data."""
    monkeypatch.setenv("ARTIFACTS_DIR", str(tmp_path))
    X, y = build_training_table(clean_df, task_config)
    model = load_registry("resale")["baseline_median"].build({})
    model.fit(X, y.to_numpy())
    artifacts.save_submodel_run("resale", "test-run-1", "baseline_median", model, {}, {"test": {"mae": 9000}})
    card = {
        "conformal_q": 0.25,
        "conformal_coverage_test": 0.9,
        "metrics": {"mae": 9000},
        "currency": "MAD",
        "options": {
            "makes": ["Dacia", "Renault"],
            "models_by_make": {"Dacia": ["Sandero", "Logan"], "Renault": ["Clio"]},
            "fuels": ["Diesel", "Petrol"],
            "gearboxes": ["Manual", "Automatic"],
            "cities": ["Casablanca", "Rabat"],
            "conditions": ["Good"],
            "origins": ["WW in Morocco"],
            "first_owner": ["Yes", "No"],
            "defaults": {
                "condition": "Good",
                "origin": "WW in Morocco",
                "first_owner": "No",
                "doors": 5,
                "km_per_year": 30000,
            },
        },
        "data_stats": {"rows_clean": len(clean_df)},
    }
    artifacts.promote("resale", "test-run-1", "baseline_median", card)
    with TestClient(create_app()) as c:
        yield c


@pytest.fixture()
def empty_client(tmp_path, monkeypatch):
    """App with NO champion on disk."""
    monkeypatch.setenv("ARTIFACTS_DIR", str(tmp_path / "empty"))
    with TestClient(create_app()) as c:
        yield c


def test_depreciation(client, empty_client):
    url = "/api/ai/depreciation/predict"
    car = dict(VALID_CAR, years_ahead=2, km_per_year=30000, purchase_price=150000)
    assert empty_client.post(url, json=car).status_code == 503
    assert client.post(url, json=dict(car, years_ahead=0)).status_code == 422
    response = client.post(url, json=car)
    assert response.status_code == 200
    scenarios = response.json()
    assert [row["annual_km"] for row in scenarios] == [30000, 15000, 50000]
    for row in scenarios:
        first, _, last = row["estimate"]["curve"]
        loss = first["value"] - last["value"]
        assert row["monthly_loss"] == pytest.approx(loss / 24)
        assert row["loss_per_km"] == pytest.approx(loss / (2 * row["annual_km"]))
        assert row["purchase_gap"] == 150000 - last["value"]
        assert last["low"] <= last["value"] <= last["high"]


def test_health(client):
    body = client.get("/api/ai/health").json()
    assert body["status"] == "ok"
    assert body["models"]["resale"] == "test-run-1/baseline_median"


def test_options(client):
    body = client.get("/api/ai/resale/options").json()
    assert body["makes"] == ["Dacia", "Renault"]
    assert body["models_by_make"]["Dacia"] == ["Sandero", "Logan"]


def test_model_card_hides_options(client):
    body = client.get("/api/ai/resale/model-card").json()
    assert "options" not in body
    assert body["run_id"] == "test-run-1"
    assert body["metrics"]["mae"] == 9000


def test_predict_shape(client):
    resp = client.post("/api/ai/resale/predict", json=VALID_CAR)
    assert resp.status_code == 200
    body = resp.json()
    assert body["currency"] == "MAD"
    assert body["model_version"].endswith("/baseline_median")
    current = body["current"]
    assert current["low"] <= current["value"] <= current["high"]
    assert len(body["curve"]) == 6  # default years_ahead = 5 -> 0..5
    values = [p["value"] for p in body["curve"]]
    assert values == sorted(values, reverse=True)
    assert isinstance(body["warnings"], list)


def test_predict_validation_error_format(client):
    resp = client.post("/api/ai/resale/predict", json={"make": "Dacia", "km": -5})
    assert resp.status_code == 422
    body = resp.json()
    assert set(body["error"]) == {"code", "message", "details"}
    assert body["error"]["code"] == "validation_error"


def test_predict_503_without_champion(empty_client):
    resp = empty_client.post("/api/ai/resale/predict", json=VALID_CAR)
    assert resp.status_code == 503
    assert resp.json()["error"]["code"] == "model_not_loaded"

    health = empty_client.get("/api/ai/health").json()
    assert health["status"] == "degraded"
    assert "resale" in health["missing"]
