import numpy as np
from sklearn.linear_model import Ridge


def ridge(x: np.ndarray, h: int) -> np.ndarray:
    """Pool annual log changes, then recursively forecast annual growth."""
    y = np.log(x)
    growth = y[:, 12:] - y[:, :-12]
    model = Ridge(alpha=1.0).fit(growth[:, :-12].reshape(-1, 1), growth[:, 12:].ravel())
    last = growth[:, -1]
    total = np.zeros(len(x))
    for _ in range(h // 12):
        last = model.predict(last[:, None])
        total += last
    return np.exp(total)
