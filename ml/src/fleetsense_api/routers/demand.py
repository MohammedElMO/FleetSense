"""Serve the latest offline travel profile."""

from fastapi import APIRouter
from pydantic import BaseModel, ValidationError

from fleetsense_api.errors import ApiError
from fleetsense_ml.core.paths import champion_dir

router = APIRouter(prefix="/demand", tags=["demand"])


class DemandPoint(BaseModel):
    month: int
    index: float
    low: float
    high: float
    passengers: int
    observed: float
    observed_month: str


class DemandCity(BaseModel):
    city: str
    airport: str
    mae: float
    flat_mae: float
    seasonal_naive_mae: float
    points: list[DemandPoint]


class DemandReport(BaseModel):
    run_id: str
    first: str
    last: str
    year: int
    cities: list[DemandCity]


@router.get("/forecast")
def forecast() -> DemandReport:
    try:
        return DemandReport.model_validate_json((champion_dir("demand") / "forecast.json").read_bytes())
    except (OSError, ValidationError) as exc:
        raise ApiError(503, "forecast_unavailable", "Travel index unavailable. Run make demand.") from exc
