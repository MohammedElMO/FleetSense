import numpy as np

from fleetsense_ml.core.metrics import mae, mape, r2, regression_metrics, rmse


def test_mae():
    assert mae(np.array([100.0, 200.0]), np.array([110.0, 190.0])) == 10.0


def test_mape():
    assert mape(np.array([100.0, 200.0]), np.array([110.0, 180.0])) == 0.1


def test_rmse():
    assert rmse(np.array([0.0, 0.0]), np.array([3.0, 4.0])) == np.sqrt(12.5)


def test_r2_perfect():
    y = np.array([1.0, 2.0, 3.0])
    assert r2(y, y) == 1.0


def test_regression_metrics_keys():
    out = regression_metrics(np.array([1.0, 2.0]), np.array([1.0, 2.0]))
    assert set(out) == {"mae", "mape", "rmse", "r2"}
