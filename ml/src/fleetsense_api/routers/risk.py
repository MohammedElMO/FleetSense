import numpy as np
from fastapi import APIRouter

from fleetsense_api.errors import ApiError
from fleetsense_api.routers.profitability import inflation
from fleetsense_ml.tasks.risk.simulate import Plan, Result, simulate

router = APIRouter(prefix="/risk", tags=["risk"])


@router.post("/simulate")
def simulate_plan(plan: Plan) -> Result:
    series = inflation().cities.get(plan.city)
    if series is None:
        raise ApiError(422, "invalid_city", "Choose a location from the list.")
    costs = [series[k] for k in ("0723", "0721", "0722", "0724")]
    return simulate(plan, np.array([s.history for s in costs]).T, np.array([s.factors for s in costs]).T)
