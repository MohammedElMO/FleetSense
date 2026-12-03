"""Split-conformal prediction intervals in log space.

Residuals |log(y) - log(pred)| on the calibration set give a quantile q for
the target coverage. Back in MAD the interval is multiplicative:
    [pred * exp(-q), pred * exp(+q)]
which is [pred - q, pred + q] in log space and can never go below zero.
"""

import math

import numpy as np


def conformal_quantile(y_true: np.ndarray, y_pred: np.ndarray, coverage: float = 0.90) -> float:
    """Finite-sample-corrected quantile of absolute log residuals."""
    y_true = np.asarray(y_true, dtype=float)
    y_pred = np.asarray(y_pred, dtype=float)
    residuals = np.abs(np.log1p(y_true) - np.log1p(y_pred))
    n = len(residuals)
    level = min(math.ceil((n + 1) * coverage) / n, 1.0)
    return float(np.quantile(residuals, level))


def apply_conformal(y_pred: np.ndarray, q: float) -> tuple[np.ndarray, np.ndarray]:
    """Return (low, high) in MAD around predictions given log-space q."""
    y_pred = np.asarray(y_pred, dtype=float)
    low = np.expm1(np.log1p(y_pred) - q)
    high = np.expm1(np.log1p(y_pred) + q)
    return np.clip(low, 0, None), high


def empirical_coverage(y_true: np.ndarray, low: np.ndarray, high: np.ndarray) -> float:
    y_true = np.asarray(y_true, dtype=float)
    return float(np.mean((y_true >= low) & (y_true <= high)))
