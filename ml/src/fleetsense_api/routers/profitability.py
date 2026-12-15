"""Read the published HCP release without fitting models during requests."""

from fastapi import APIRouter
from pydantic import BaseModel, Field, PositiveFloat

from fleetsense_api.errors import ApiError
from fleetsense_ml.core.paths import champion_dir

router = APIRouter(prefix="/profitability", tags=["profitability"])


class CostSeries(BaseModel):
    history: list[PositiveFloat] = Field(min_length=116, max_length=116)
    factors: list[PositiveFloat] = Field(min_length=5, max_length=5)


class CostPanel(BaseModel):
    cities: dict[str, dict[str, CostSeries]] = Field(min_length=19)


@router.get("/inflation")
def inflation() -> CostPanel:
    try:
        path = champion_dir("inflation") / "forecast.json"
        panel = CostPanel.model_validate_json(b'{"cities":' + path.read_bytes() + b"}")
        if "National" not in panel.cities or any(
            not {"0721", "0722", "0723", "0724"} <= city.keys() for city in panel.cities.values()
        ):
            raise ValueError("Incomplete cost panel")
        return panel
    except (OSError, ValueError) as exc:
        raise ApiError(503, "inflation_unavailable", "HCP projections are unavailable.") from exc
