import numpy as np


def trend(x: np.ndarray, h: int) -> np.ndarray:
    t = np.arange(x.shape[1]) - (x.shape[1] - 1) / 2
    return np.exp((np.log(x) @ t) * h / (t @ t))
