import numpy as np
import pytest

from fleetsense_api.errors import ApiError
from fleetsense_api.routers.profitability import inflation
from fleetsense_ml.tasks.inflation.submodels import MODELS
from fleetsense_ml.tasks.inflation.train import CODES, evaluate


def test_constant_prices():
    for predict in MODELS.values():
        np.testing.assert_allclose(predict(np.full((5, 72), 100.0), 60), 1)


def test_validation_never_uses_holdout():
    x = np.ones((5, 116))
    x[:, 104:] = 2
    scores = evaluate(x, np.array(CODES), 104, range(36, 93, 4))
    assert all(value == 0 for model in scores.values() for value in model.values())


def test_missing_projection(tmp_path, monkeypatch):
    monkeypatch.setenv("ARTIFACTS_DIR", str(tmp_path))
    with pytest.raises(ApiError):
        inflation()
