"""Compare annual usage scenarios using the served resale champion."""

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from fleetsense_api.routers.resale import resale_predictor
from fleetsense_ml.tasks.resale.schemas import ResaleRequest, ResaleResponse

router = APIRouter(prefix="/depreciation", tags=["depreciation"])
PRESETS = (15_000, 30_000, 50_000)


class ProjectionRequest(ResaleRequest):
    years_ahead: int = Field(ge=1, le=10)
    km_per_year: int = Field(gt=0, le=200_000)
    purchase_price: float | None = Field(default=None, gt=0, allow_inf_nan=False)


class Scenario(BaseModel):
    annual_km: int
    estimate: ResaleResponse
    loss: float
    monthly_loss: float
    loss_per_km: float
    retained: float | None
    purchase_gap: float | None


def summarize(result: ResaleResponse, mileage: int, purchase: float | None) -> Scenario:
    start, end = result.current.value, result.curve[-1]
    loss = start - end.value
    return Scenario(
        annual_km=mileage,
        estimate=result,
        loss=loss,
        monthly_loss=loss / (12 * end.years_ahead),
        loss_per_km=loss / (mileage * end.years_ahead),
        retained=end.value / start if start else None,
        purchase_gap=purchase - end.value if purchase is not None else None,
    )


@router.post("/predict")
def project(request: Request, car: ProjectionRequest) -> list[Scenario]:
    predictor = resale_predictor(request)
    vehicle = ResaleRequest.model_validate(car.model_dump(exclude={"purchase_price"}))
    return [
        summarize(predictor.predict(vehicle.model_copy(update={"km_per_year": km})), km, car.purchase_price)
        for km in dict.fromkeys((car.km_per_year, *PRESETS))
    ]
