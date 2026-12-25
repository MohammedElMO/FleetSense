import json
from functools import lru_cache

import numpy as np
from fastapi import APIRouter

from fleetsense_api.errors import ApiError
from fleetsense_api.routers.profitability import inflation
from fleetsense_ml.core.paths import task_dir
from fleetsense_ml.tasks.optimizer.solve import FleetRequest, FleetResult, Vehicle, optimize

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
    series = inflation().cities.get(p.city)
    if series is None:
        raise ApiError(503, "missing_prices", "City price history unavailable.")
    costs = [series[k] for k in ("0723", "0721", "0722", "0724")]
    try:
        return optimize(p, np.array([s.history for s in costs]).T, np.array([s.factors for s in costs]).T)
    except RuntimeError as exc:
        raise ApiError(503, "optimizer_busy", "Try a smaller shortlist or lower vehicle limit.") from exc
