"""Conditional vehicle profitability over one to five annual periods."""

from typing import Annotated, Self

import numpy as np
from pydantic import BaseModel, ConfigDict, Field, model_validator
from scipy.stats import rankdata

N = 10_000
Amount = Annotated[int, Field(ge=0, le=1_000_000_000)]
Days = Annotated[int, Field(ge=0, le=365)]


class Plan(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    city: str = Field(min_length=1, max_length=60)
    years: int = Field(ge=1, le=5)
    purchase: int = Field(gt=0, le=1_000_000_000)
    rate: Amount
    rate_low: Amount
    rate_high: Amount
    days: Days
    days_low: Days
    days_high: Days
    loss: Amount
    parts: Amount
    fuel: Amount
    services: Amount
    maintenance: Amount
    other: Amount
    insurance: Amount
    tax: Amount
    variable: Amount
    unexpected: Amount
    lower_demand: bool
    higher_maintenance: bool
    lower_rate: bool
    downtime: bool
    higher_fuel: bool

    @model_validator(mode="after")
    def valid(self) -> Self:
        if not self.days_low <= self.days <= self.days_high:
            raise ValueError("Expected bookings must fall within the range")
        if not self.rate_low <= self.rate <= self.rate_high or self.loss > self.purchase:
            raise ValueError("Check rate range and annual depreciation")
        return self


class Period(BaseModel):
    year: int
    mean: float
    low: float
    median: float
    high: float


class Bin(BaseModel):
    start: float
    end: float
    count: int


class Result(BaseModel):
    paths: int
    periods: list[Period]
    histogram: list[Bin]
    gain: float
    loss: float
    even: float
    roi: float
    var95: float
    cvar95: float
    sensitivity: dict[str, float]
    baseline: float


def paths(p: Plan, history: np.ndarray, factors: np.ndarray) -> tuple[np.ndarray, float, np.ndarray, dict]:
    # Common random draws make comparisons between stress settings reproducible.
    rng = np.random.default_rng(2026)
    shape = (N, p.years)

    def sample(low: int, mid: int, high: int) -> np.ndarray:
        if low == high:
            return np.full(shape, float(mid))
        return rng.triangular(low, mid, high, shape)

    rate = sample(p.rate_low, p.rate, p.rate_high)
    days = sample(p.days_low, p.days, p.days_high)
    extra = sample(0, 0, p.unexpected)
    # One shared historical month per path-year preserves cross-category co-movement.
    ratios = history[12:] / history[:-12]
    shocks = ratios / ratios.mean(axis=0)
    noise = shocks[rng.integers(len(shocks), size=shape)].cumprod(axis=1)
    budgets = np.array([p.maintenance, p.parts, p.fuel, p.services])
    costs = noise * factors[: p.years] * budgets
    fixed = p.other + p.insurance + p.tax
    depreciation = np.clip(p.purchase - np.arange(p.years) * p.loss, 0, p.loss)

    def profit(r: np.ndarray, d: np.ndarray, c: np.ndarray) -> np.ndarray:
        return (r - p.variable) * np.rint(d) - fixed - c.sum(axis=2) - depreciation - extra

    base = profit(rate, days, costs).sum(axis=1).mean()
    if p.lower_demand:
        days *= 0.70
    if p.downtime:
        days = np.maximum(0, days - 30)
    if p.lower_rate:
        rate *= 0.85
    if p.higher_maintenance:
        costs[:, :, 0] *= 1.25
    if p.higher_fuel:
        costs[:, :, 2] *= 1.20

    cumulative = profit(rate, days, costs).cumsum(axis=1).round(2)
    drivers = {"Daily rate": rate, "Booked days": np.rint(days), "Unexpected costs": extra}
    for i, name in enumerate(["Maintenance", "Parts", "Fuel", "Services"]):
        drivers[name] = costs[:, :, i]
    return cumulative, float(base), rate * np.rint(days), drivers


def simulate(p: Plan, history: np.ndarray, factors: np.ndarray) -> Result:
    cumulative, base, _, drivers = paths(p, history, factors)
    total = cumulative[:, -1]
    periods = []
    for year, values in enumerate(cumulative.T, 1):
        low, mid, high = np.percentile(values, [5, 50, 95])
        periods.append(Period(year=year, mean=values.mean(), low=low, median=mid, high=high))
    counts, edges = np.histogram(total, bins=20 if np.ptp(total) else 1)
    bins = [Bin(start=edges[i], end=edges[i + 1], count=n) for i, n in enumerate(counts)]
    ranks = rankdata(total)
    sensitivity = {}
    for key, values in drivers.items():
        series = values.sum(axis=1)
        if np.ptp(total) and np.ptp(series):
            sensitivity[key] = float(np.corrcoef(rankdata(series), ranks)[0, 1])
    return Result(
        paths=N,
        periods=periods,
        histogram=bins,
        gain=np.mean(total > 0),
        loss=np.mean(total < 0),
        even=np.mean(total == 0),
        roi=total.mean() / p.purchase,
        var95=-periods[-1].low,
        cvar95=-np.sort(total)[: N // 20].mean(),
        sensitivity=sensitivity,
        baseline=base,
    )
