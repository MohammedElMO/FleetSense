from fastapi import APIRouter, Request

from fleetsense_api.errors import ApiError
from fleetsense_ml.tasks.rental.predict import (
    RentalCard,
    RentalEstimate,
    RentalOptions,
    RentalPredictor,
    RentalRequest,
)

router = APIRouter(prefix="/rental-price", tags=["rental-price"])


def predictor(request: Request) -> RentalPredictor:
    model = request.app.state.model_store.get("rental")
    if model is None:
        raise ApiError(503, "model_not_loaded", "Rental model unavailable. Check the rental champion.")
    return model


@router.get("/options")
def options(request: Request) -> RentalOptions:
    return predictor(request).options


@router.get("/model-card")
def card(request: Request) -> RentalCard:
    return RentalCard.model_validate(predictor(request).card)


@router.post("/predict")
def predict(request: Request, car: RentalRequest) -> RentalEstimate:
    model = predictor(request)
    if not model.supports(car):
        raise ApiError(422, "unsupported_selection", "Check the vehicle, Moroccan city and reference city.")
    return model.predict(car)
