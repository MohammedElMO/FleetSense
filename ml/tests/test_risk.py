import numpy as np
import pytest
from pydantic import ValidationError

from fleetsense_ml.tasks.risk.simulate import Plan, simulate


def plan(**changes):
    values = dict(
        city="National",
        years=1,
        purchase=150000,
        rate=300,
        rate_low=300,
        rate_high=300,
        days=240,
        days_low=240,
        days_high=240,
        loss=15000,
        insurance=6000,
        maintenance=4000,
        parts=0,
        fuel=0,
        services=0,
        tax=700,
        other=4300,
        variable=0,
        unexpected=0,
        lower_demand=False,
        higher_maintenance=False,
        lower_rate=False,
        downtime=False,
        higher_fuel=False,
    )
    return Plan(**(values | changes))


def run(**changes):
    return simulate(plan(**changes), np.ones((116, 4)), np.ones((5, 4)))


def test_matches_feature_five():
    result = run()
    assert result.periods[0].mean == result.baseline == 42000
    assert result.gain == 1 and result.roi == 0.28
    assert run(days_low=100, days=100, days_high=100).even == 1
    assert run(purchase=15000, years=2).periods[-1].mean == 99000


def test_stress_and_tail():
    r = run(
        lower_rate=True,
        lower_demand=True,
        higher_fuel=True,
        higher_maintenance=True,
        downtime=True,
        fuel=5000,
        variable=10,
    )
    assert r.periods[0].mean == 138 * (255 - 10) - 31000 - 6000
    assert r.loss == 1 and r.cvar95 == r.var95 == -r.periods[0].mean


def test_reproducible_distribution():
    args = dict(days_low=10, rate_high=500, unexpected=4000, years=5)
    r = run(**args)
    assert r == run(**args)
    assert sum(b.count for b in r.histogram) == 10000
    assert r.gain + r.loss + r.even == pytest.approx(1)
    assert r.cvar95 >= r.var95
    assert r.sensitivity["Booked days"] > 0
    assert r.sensitivity["Unexpected costs"] < 0


def test_hcp_effect():
    history = np.ones((116, 4))
    factors = np.ones((5, 4))
    factors[0, 0] = 1.1
    assert simulate(plan(), history, factors).periods[0].mean == 41600
    history[-12:, 0] = 1.2
    assert simulate(plan(), history, factors).periods[0].low < 41600


@pytest.mark.parametrize("args", [{"rate_low": 301}, {"days_high": 366}, {"purchase": 0}, {"years": 6}])
def test_validation(args):
    with pytest.raises(ValidationError):
        plan(**args)
