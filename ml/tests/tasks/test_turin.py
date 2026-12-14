import numpy as np
import pandas as pd

from fleetsense_ml.tasks.turin.features import hourly, predictors
from fleetsense_ml.tasks.turin.train import split


def test_hourly_keeps_both_clock_change_hours_and_discards_boundary_days():
    times = pd.Series(pd.date_range("2017-10-28", "2017-10-30", freq="h", tz="Europe/Rome"))
    counts = hourly(times)
    assert len(counts) == 25
    assert counts.sum() == 25
    assert (counts.index.hour == 2).sum() == 2


def test_no_future_leakage_and_same_local_weekly_lag():
    index = pd.date_range("2017-09-06", "2017-11-02", inclusive="left", freq="h", tz="Europe/Rome")
    counts = pd.Series(np.arange(len(index)), index=index)
    x = predictors(counts)
    train, cal, test = split(x, test_days=14, calibration_days=7)
    assert [len(train), len(cal), len(test)] == [696, 168, 337]
    assert train.index.max() < cal.index.min() < cal.index.max() < test.index.min()
    now = pd.Timestamp("2017-10-30 10:00", tz="Europe/Rome")
    assert x.loc[now, "lag_7d"] == counts.loc["2017-10-23 10:00"]
    counts.loc[now:] = 0
    pd.testing.assert_frame_equal(x.loc[:now], predictors(counts).loc[:now])
