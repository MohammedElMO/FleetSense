"""GET /api/ai/health — status + loaded models and versions."""

from fastapi import APIRouter, Request

router = APIRouter(tags=["health"])


@router.get("/health")
def health(request: Request) -> dict:
    store = request.app.state.model_store
    return {
        "status": "ok" if store.predictors else "degraded",
        "models": store.loaded_models(),
        "missing": store.errors,
    }
