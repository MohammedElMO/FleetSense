"""One to five years of integer fleet selection, using shared Feature 6 shocks."""

from typing import Annotated

import numpy as np
from pydantic import BaseModel, ConfigDict, Field
from scipy.optimize import Bounds, LinearConstraint, milp

from fleetsense_ml.tasks.risk.simulate import N, Plan, paths

Money = Annotated[int, Field(ge=0, le=100_000_000)]


class Vehicle(BaseModel):
    name: str
    make: str
    gear: str
    fuel: str
    year: int
    price: int
    rate: int
    loss: int
    samples: int
    matched: bool


class Bid(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    price: int = Field(gt=0, le=100_000_000)
    rate: Money
    loss: Money
    available: int = Field(ge=1, le=100)


class FleetLimits(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    city: str
    budget: int = Field(gt=0, le=1_000_000_000)
    maximum: int = Field(ge=1, le=100)
    years: int = Field(default=1, ge=1, le=5)
    days: int = Field(ge=0, le=365)
    roi: int = Field(ge=0, le=1000)
    caution: int = Field(ge=0, le=100)
    maintenance: Money
    fixed: Money
    variable: Money
    unexpected: Money


class FleetRequest(FleetLimits):
    bids: dict[str, Bid] = Field(min_length=1, max_length=75)


class Allocation(BaseModel):
    name: str
    units: int
    invested: int
    profit: float


class FleetResult(BaseModel):
    allocations: list[Allocation]
    invested: int
    revenue: float
    expected: float
    roi: float
    loss_probability: float
    low: float
    high: float
    worst_average: float


def optimize(p: FleetRequest, history: np.ndarray, factors: np.ndarray) -> FleetResult:
    names = list(p.bids)
    prices = np.array([b.price for b in p.bids.values()])
    caps = np.array([b.available for b in p.bids.values()])
    profits = []
    revenues = []
    for b in p.bids.values():
        plan = Plan(
            city=p.city,
            years=p.years,
            purchase=b.price,
            loss=b.loss,
            rate=b.rate,
            rate_low=round(b.rate * 0.75),
            rate_high=round(b.rate * 1.25),
            days=p.days,
            days_low=max(0, p.days - 90),
            days_high=min(365, p.days + 60) if p.days else 0,
            maintenance=p.maintenance,
            variable=p.variable,
            other=p.fixed,
            unexpected=p.unexpected,
            parts=0,
            fuel=0,
            services=0,
            insurance=0,
            tax=0,
            lower_demand=False,
            higher_maintenance=False,
            lower_rate=False,
            downtime=False,
            higher_fuel=False,
        )
        cumulative, _, revenue, _ = paths(plan, history, factors)
        profits.append(cumulative[:, -1])
        revenues.append(revenue.sum(axis=1).mean())
    samples = np.asarray(profits)
    means = samples.mean(axis=1)
    tail = np.sort(samples, axis=1)[:, : N // 20].mean(axis=1)
    scores = means + (tail - means) * p.caution / 100
    constraints = LinearConstraint(
        np.vstack([prices, np.ones(len(names)), prices * p.roi / 100 - means]),
        -np.inf,
        [p.budget, p.maximum, 0],
    )
    # Zero purchases are allowed. Avoid buying units with no positive contribution.
    solution = milp(
        -scores,
        integrality=np.ones(len(names)),
        bounds=Bounds(0, np.where(scores > 0, caps, 0)),
        constraints=constraints,
        options={"time_limit": 3.0, "mip_rel_gap": 0.0},
    )
    if not solution.success:
        raise RuntimeError("No verified optimum")
    units = np.rint(solution.x).astype(int)
    invested = int(prices @ units)
    if (
        invested > p.budget
        or units.sum() > p.maximum
        or np.any(units < 0)
        or np.any(units > caps)
        or means @ units + 1e-6 < invested * p.roi / 100
    ):
        raise RuntimeError("Constraint violation")
    totals = (samples * units[:, None]).sum(axis=0)
    rows = [
        Allocation(name=names[i], units=int(n), invested=int(prices[i] * n), profit=float(means[i] * n))
        for i, n in enumerate(units)
        if n
    ]
    return FleetResult(
        allocations=rows,
        invested=invested,
        revenue=float(units @ revenues),
        expected=float(totals.mean()),
        roi=float(totals.mean() / invested) if invested else 0,
        loss_probability=float(np.mean(totals < 0)),
        low=float(np.percentile(totals, 5)),
        high=float(np.percentile(totals, 95)),
        worst_average=float(np.sort(totals)[: N // 20].mean()),
    )
