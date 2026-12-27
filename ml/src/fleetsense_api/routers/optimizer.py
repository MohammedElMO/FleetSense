import json
from functools import lru_cache

import numpy as np
from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from fleetsense_api.errors import ApiError
from fleetsense_api.routers.profitability import inflation
from fleetsense_api.routers.rental import predictor as rental_predictor
from fleetsense_api.routers.resale import resale_predictor
from fleetsense_ml.core.paths import task_dir
from fleetsense_ml.tasks.optimizer.solve import Bid, FleetLimits, FleetRequest, FleetResult, Vehicle, optimize
from fleetsense_ml.tasks.rental.predict import RentalRequest, variant_key, variants_for
from fleetsense_ml.tasks.resale.schemas import ResaleRequest

router = APIRouter(prefix="/optimizer", tags=["optimizer"])


@router.get("/catalog")
@lru_cache(maxsize=2)
def catalog(expanded: bool = False) -> dict[str, list[Vehicle]]:
    filename = "expanded.json" if expanded else "catalog.json"
    raw = json.loads((task_dir("optimizer") / filename).read_text(encoding="utf8"))
    return {city: [Vehicle(**v) for v in cars] for city, cars in raw.items()}


@router.post("/solve")
def solve(p: FleetRequest) -> FleetResult:
    names = {v.name for v in catalog(expanded=True).get(p.city, [])}
    names.update(v.name for v in catalog().get(p.city, []))
    if not p.bids.keys() <= names or any(b.loss > b.price for b in p.bids.values()):
        raise ApiError(422, "invalid_bid", "Check city, vehicle and depreciation.")
    return run_optimizer(p)


def run_optimizer(p: FleetRequest) -> FleetResult:
    series = inflation().cities.get(p.city)
    if series is None:
        raise ApiError(503, "missing_prices", "City price history unavailable.")
    costs = [series[k] for k in ("0723", "0721", "0722", "0724")]
    try:
        return optimize(p, np.array([s.history for s in costs]).T, np.array([s.factors for s in costs]).T)
    except RuntimeError as exc:
        raise ApiError(503, "optimizer_busy", "Try a smaller shortlist or lower vehicle limit.") from exc


class Listing(BaseModel):
    listing: int = Field(ge=0)
    make: str = Field(min_length=1, max_length=60)
    model: str = Field(min_length=1, max_length=80)
    price: int = Field(gt=0, le=100_000_000)
    year: int = Field(ge=1980, le=2030)
    km: float = Field(ge=0, le=1_500_000)
    fuel: str = Field(max_length=30)
    gearbox: str = Field(pattern="^(Manual|Automatic)$")


class MarketPlan(FleetLimits):
    listings: list[Listing] = Field(min_length=1, max_length=30)


@router.post("/market")
def market(request: Request, plan: MarketPlan) -> dict:
    """One physical unit per historical record. Values are illustrative scenarios."""
    if len({v.listing for v in plan.listings}) != len(plan.listings):
        raise ApiError(422, "duplicate", "Duplicate listing.")
    resale = resale_predictor(request)
    rental = rental_predictor(request)
    if plan.city not in rental.options.benchmarks:
        raise ApiError(422, "unsupported_city", "Select a city with a benchmark.")
    variants = variants_for(rental)
    bids = {}
    evidence = {}
    for v in plan.listings:
        if v.price > plan.budget:
            continue
        value = resale.predict(
            ResaleRequest(
                make=v.make,
                model=v.model,
                year=v.year,
                km=v.km,
                fuel=v.fuel,
                gearbox=v.gearbox,
                city=plan.city,
                fiscal_hp=6,
                doors=5,
                km_per_year=30000,
                years_ahead=plan.years,
            )
        )
        future = value.curve[-1]
        # Don't assume the buyer can pocket a gap between asking price and predicted value.
        loss = min(v.price, max(0, round((max(v.price, value.current.value) - future.value) / plan.years)))
        rate = round(rental.options.benchmarks[plan.city].median_daily_mad)
        basis = 0
        for offset in (0, -1, 1, -2, 2):
            key = (*variant_key(v.make, v.model), v.year + offset, v.gearbox == "Automatic")
            match = variants.get(key)
            if match:
                rate = round(rental.predict(RentalRequest(**match.model_dump(), city=plan.city)).value)
                basis = match.year
                break
        name = str(v.listing)
        bids[name] = Bid(price=v.price, rate=rate, loss=loss, available=1)
        evidence[name] = {"rate": rate, "basis": basis, "loss": loss, "resale": future}
    if not bids:
        raise ApiError(422, "budget", "No candidate fits the budget.")
    result = run_optimizer(FleetRequest(**plan.model_dump(exclude={"listings"}), bids=bids))
    return {"portfolio": result, "evidence": evidence}
