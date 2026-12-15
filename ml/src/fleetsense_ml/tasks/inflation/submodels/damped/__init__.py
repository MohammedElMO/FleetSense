import numpy as np

from ..trend import trend


def damped(x: np.ndarray, h: int) -> np.ndarray:
    return trend(x, 1) ** np.sum(0.97 ** np.arange(h))
