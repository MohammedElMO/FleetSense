"""train / calibration / test splits and group k-fold helpers."""

import numpy as np
import pandas as pd
from sklearn.model_selection import GroupKFold, train_test_split


def train_cal_test_split(
    df: pd.DataFrame,
    train: float,
    calibration: float,
    test: float,
    seed: int,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Random split with a fixed seed. Deduplicate BEFORE calling this."""
    if abs(train + calibration + test - 1.0) > 1e-9:
        raise ValueError("split fractions must sum to 1")
    train_df, rest = train_test_split(df, train_size=train, random_state=seed, shuffle=True)
    rel_test = test / (calibration + test)
    cal_df, test_df = train_test_split(rest, test_size=rel_test, random_state=seed, shuffle=True)
    return train_df, cal_df, test_df


def group_kfold_splits(
    df: pd.DataFrame, group_column: str, n_splits: int
) -> list[tuple[np.ndarray, np.ndarray]]:
    """Fold indices where a group (e.g. a car model) never appears in both sides."""
    groups = df[group_column].astype(str).to_numpy()
    gkf = GroupKFold(n_splits=n_splits)
    return list(gkf.split(df, groups=groups))
