import numpy as np

from fleetsense_ml.core.conformal import apply_conformal, conformal_quantile, empirical_coverage


def test_coverage_close_to_target_on_synthetic_data():
    rng = np.random.default_rng(0)
    n = 4000
    y_cal = rng.normal(100_000, 10_000, n).clip(1)
    pred_cal = y_cal + rng.normal(0, 8_000, n)  # noisy model
    y_test = rng.normal(100_000, 10_000, n).clip(1)
    pred_test = y_test + rng.normal(0, 8_000, n)

    q = conformal_quantile(y_cal, pred_cal, coverage=0.90)
    low, high = apply_conformal(pred_test, q)
    cov = empirical_coverage(y_test, low, high)
    assert 0.86 <= cov <= 0.94


def test_interval_is_positive_and_ordered():
    low, high = apply_conformal(np.array([50_000.0, 10.0]), q=1.5)
    assert np.all(low >= 0)
    assert np.all(low < high)
