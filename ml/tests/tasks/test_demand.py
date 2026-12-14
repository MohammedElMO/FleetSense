import json

import numpy as np
import pytest
from fastapi.testclient import TestClient

from fleetsense_api.main import create_app
from fleetsense_ml.tasks.demand.forecast import profile


def test_daily_normalization_and_holdout():
    days = np.tile([31, 30, 31, 31, 28, 31, 30, 31, 30, 31, 31, 30], 4)
    counts = days * np.repeat([1, 2, 3, 4], 12)
    assert profile(counts, days)["mae"] == 0
    counts[-1] *= 2
    result = profile(counts, days)
    assert result["mae"] == pytest.approx(result["flat_mae"])
    assert result["points"][-1]["index"] > 100
    assert all(p["low"] <= p["index"] <= p["high"] for p in result["points"])
    counts[0] = 0
    with pytest.raises(ValueError):
        profile(counts, days)


def test_demand_api(tmp_path, monkeypatch):
    monkeypatch.setenv("ARTIFACTS_DIR", str(tmp_path))
    endpoint = "/api/ai/demand/forecast"
    path = tmp_path / "demand" / "champion" / "forecast.json"
    path.parent.mkdir(parents=True)
    with TestClient(create_app()) as client:
        assert client.get(endpoint).status_code == 503
        path.write_text("{}", encoding="utf-8")
        assert client.get(endpoint).status_code == 503
        report = dict(run_id="fixture", first="2022-10", last="2026-09", year=2027, cities=[])
        path.write_text(json.dumps(report), encoding="utf-8")
        assert client.get(endpoint).json() == report


def test_hourly_replay(tmp_path, monkeypatch):
    monkeypatch.setenv("ARTIFACTS_DIR", str(tmp_path))
    endpoint = "/api/ai/demand/hourly"
    champion = tmp_path / "turin" / "champion"
    run = tmp_path / "turin" / "runs" / "test"
    champion.mkdir(parents=True)
    run.mkdir(parents=True)
    with TestClient(create_app()) as client:
        assert client.get(endpoint).status_code == 503
        card = dict(
            run_id="test",
            submodel="sample",
            source="fixture",
            complete_day_trips=6,
            config=dict(timezone="Europe/Rome", coverage=0.9),
            split_hours=[5, 2, 2],
        )
        (champion / "model_card.json").write_text(json.dumps(card))
        comparison = dict(champion="sample", submodels=dict(sample=dict(cv_mae=1, mae=1, rmse=1, coverage=1)))
        (run / "comparison.json").write_text(json.dumps(comparison))
        path = run / "predictions.csv"
        rows = "hour,actual,sample,sample_low,sample_high\n2017-10-29 02:00:00+02:00,2,3,1,5\n"
        path.write_text(rows)
        assert client.get(endpoint).status_code == 503
        path.write_text(rows + "2017-10-29 02:00:00+01:00,4,3,1,5\n")
        result = client.get(endpoint).json()
        assert result["points"][0]["hour"] != result["points"][1]["hour"]
        assert result["points"][1]["forecasts"]["sample"]["value"] == 3
        assert client.get("/api/ai/demand/forecast").status_code == 503
