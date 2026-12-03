import pandas as pd

from fleetsense_ml.core.splits import group_kfold_splits, train_cal_test_split


def _df(n=100):
    return pd.DataFrame({"x": range(n), "model": [f"m{i % 10}" for i in range(n)]})


def test_split_sizes_and_no_overlap():
    df = _df()
    train, cal, test = train_cal_test_split(df, 0.7, 0.15, 0.15, seed=42)
    assert len(train) == 70
    assert len(cal) + len(test) == 30
    assert not (set(train.index) & set(cal.index))
    assert not (set(train.index) & set(test.index))
    assert not (set(cal.index) & set(test.index))
    assert len(train) + len(cal) + len(test) == len(df)


def test_split_is_deterministic():
    df = _df()
    a = train_cal_test_split(df, 0.7, 0.15, 0.15, seed=42)[0].index
    b = train_cal_test_split(df, 0.7, 0.15, 0.15, seed=42)[0].index
    assert list(a) == list(b)


def test_split_rejects_bad_fractions():
    import pytest

    with pytest.raises(ValueError):
        train_cal_test_split(_df(), 0.5, 0.3, 0.3, seed=1)


def test_group_kfold_no_group_leakage():
    df = _df(50)
    for train_idx, test_idx in group_kfold_splits(df, "model", n_splits=5):
        train_groups = set(df.iloc[train_idx]["model"])
        test_groups = set(df.iloc[test_idx]["model"])
        assert not (train_groups & test_groups)
