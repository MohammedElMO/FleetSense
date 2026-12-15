"""/api/ai/resale/* — Feature 1: Resale Value Predictor."""

from fastapi import APIRouter, Request, status

from fleetsense_api.errors import ApiError
from fleetsense_ml.tasks.resale.schemas import (
    ModelCardResponse,
    ResaleOptions,
    ResaleRequest,
    ResaleResponse,
)

router = APIRouter(prefix="/resale", tags=["resale"])

TASK = "resale"

_CARD_LARGE_FIELDS = {"options"}


def resale_predictor(request: Request):
    predictor = request.app.state.model_store.get(TASK)
    if predictor is None:
        raise ApiError(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "model_not_loaded",
            f"no champion loaded for {TASK!r} — run `make train` and restart the API",
        )
    return predictor


@router.get("/options", response_model=ResaleOptions)
def options(request: Request) -> dict:
    """Dropdown values (valid makes, models per make, fuels, ...)."""
    return resale_predictor(request).card["options"]


@router.get("/model-card", response_model=ModelCardResponse)
def model_card(request: Request) -> dict:
    """The champion's model card, without the large options block."""
    card = resale_predictor(request).card
    return {k: v for k, v in card.items() if k not in _CARD_LARGE_FIELDS}


@router.post("/predict", response_model=ResaleResponse)
def predict(request: Request, car: ResaleRequest) -> ResaleResponse:
    """Today's value + range, and the value curve for the coming years."""
    return resale_predictor(request).predict(car)
