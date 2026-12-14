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
