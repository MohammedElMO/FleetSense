"""Serve the latest offline travel profile."""

import csv
import json
from datetime import datetime, timedelta

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from fleetsense_api.errors import ApiError
from fleetsense_ml.core.paths import champion_dir, runs_dir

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


class HourlyScore(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)
    cv_mae: float
    mae: float
    rmse: float
    coverage: float = Field(ge=0, le=1)


class HourlyPrediction(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)
    value: float
    low: float
    high: float


class HourlyPoint(BaseModel):
    hour: datetime
    actual: int = Field(ge=0)
    forecasts: dict[str, HourlyPrediction]


class HourlyReport(BaseModel):
    run_id: str
    champion: str
    source: str
    timezone: str
    coverage_target: float
    split_hours: list[int]
    trips: int
    scores: dict[str, HourlyScore]
    points: list[HourlyPoint]


@router.get("/hourly")
def hourly() -> HourlyReport:
    """Replay held-out predictions from the promoted run without loading training dependencies."""
    try:
        card = json.loads((champion_dir("turin") / "model_card.json").read_text(encoding="utf-8"))
        run = runs_dir("turin") / card["run_id"]
        comparison = json.loads((run / "comparison.json").read_text(encoding="utf-8"))
        scores = comparison["submodels"]
        if comparison["champion"] != card["submodel"] or card["submodel"] not in scores:
            raise ValueError("Champion mismatch")
        points: list[HourlyPoint] = []
        with (run / "predictions.csv").open(encoding="utf-8", newline="") as file:
            for row in csv.DictReader(file):
                hour = datetime.fromisoformat(row["hour"])
                if hour.utcoffset() is None or (points and hour - points[-1].hour != timedelta(hours=1)):
                    raise ValueError("Invalid hourly sequence")
                forecasts = {
                    name: HourlyPrediction(
                        value=float(row[name]), low=float(row[name + "_low"]), high=float(row[name + "_high"])
                    )
                    for name in scores
                }
                if any(not 0 <= p.low <= p.value <= p.high for p in forecasts.values()):
                    raise ValueError("Invalid interval")
                points.append(HourlyPoint(hour=hour, actual=int(row["actual"]), forecasts=forecasts))
        if not points or len(points) != card["split_hours"][-1]:
            raise ValueError("Incomplete backtest")
        return HourlyReport(
            run_id=card["run_id"],
            champion=card["submodel"],
            source=card["source"],
            timezone=card["config"]["timezone"],
            coverage_target=card["config"]["coverage"],
            split_hours=card["split_hours"],
            trips=card["complete_day_trips"],
            scores=scores,
            points=points,
        )
    except (OSError, ValueError, TypeError, KeyError, IndexError, csv.Error) as exc:
        raise ApiError(503, "hourly_unavailable", "Turin results unavailable. Run make train-turin.") from exc
