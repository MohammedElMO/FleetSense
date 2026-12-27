from itertools import product

import numpy as np
import pytest
from pydantic import ValidationError

from fleetsense_api.routers.optimizer import catalog
from fleetsense_ml.tasks.optimizer.solve import Bid, FleetRequest, optimize


def run(**overrides):
    p = dict(
        city="Casablanca",
        budget=300000,
        maximum=3,
        days=240,
        roi=0,
        caution=0,
        maintenance=4000,
        fixed=11000,
        variable=0,
        unexpected=6000,
        bids={
            "A": Bid(price=160000, rate=400, loss=15000, available=2),
            "B": Bid(price=100000, rate=300, loss=11000, available=3),
        },
    )
    return optimize(FleetRequest(**(p | overrides)), np.ones((116, 4)), np.ones((5, 4)))


def test_optimum_matches_exhaustive_search():
    a = run(budget=160000, maximum=1).expected
    b = run(budget=100000, maximum=1).expected
    optimum = max(
        i * a + j * b
        for i, j in product(range(3), range(4))
        if 160000 * i + 100000 * j <= 300000 and i + j <= 3
    )
    result = run()
    assert result.expected == pytest.approx(optimum)
    assert result.invested <= 300000
    assert sum(x.units for x in result.allocations) <= 3
    assert result.roi == pytest.approx(result.expected / result.invested)


def test_no_purchase():
    for change in [{"budget": 1}, {"roi": 500}, {"days": 0}]:
        assert run(**change).allocations == []
    with pytest.raises(ValidationError):
        run(days=366)


def test_expanded_catalog():
    for options in catalog(expanded=True).values():
        assert len({v.name for v in options}) == len(options) == 75
        assert all(v.price > 0 and 0 <= v.loss <= v.price for v in options)


def test_catalog():
    for options in catalog().values():
        assert len({v.name for v in options}) == len(options) == 30
        assert all(v.price > 0 and 0 <= v.loss <= v.price for v in options)
        assert any(v.matched for v in options)


def test_market_rejects_duplicate_inventory():
    from fleetsense_api.errors import ApiError
    from fleetsense_api.routers.optimizer import MarketPlan, market

    row = dict(
        listing=3,
        make="Renault",
        model="Clio",
        year=2021,
        price=110000,
        km=80000,
        fuel="Diesel",
        gearbox="Manual",
    )
    plan = MarketPlan(
        listings=[row, row],
        city="Casablanca",
        budget=250000,
        maximum=2,
        days=200,
        roi=10,
        caution=25,
        maintenance=4000,
        fixed=11000,
        variable=0,
        unexpected=6000,
    )
    with pytest.raises(ApiError):
        market(None, plan)
