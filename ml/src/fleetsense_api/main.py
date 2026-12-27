"""FastAPI app: one API for all AI features, all paths under /api/ai/.

Spring Boot will later expose these same paths and forward /api/ai/** here,
so the front end never changes its paths.
"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from fleetsense_api.errors import register_error_handlers
from fleetsense_api.model_store import ModelStore
from fleetsense_api.routers import (
    damage,
    demand,
    depreciation,
    health,
    optimizer,
    profitability,
    rental,
    resale,
    risk,
)
from fleetsense_api.settings import get_settings
from fleetsense_ml.core.logging import get_logger

logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    store = ModelStore()
    store.load_all()  # champions load once; a missing champion -> 503, not a crash
    app.state.model_store = store
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.api_title,
        version=settings.api_version,
        lifespan=lifespan,
        openapi_url="/openapi.json",
    )
    register_error_handlers(app)
    app.include_router(health.router, prefix="/api/ai")
    app.include_router(resale.router, prefix="/api/ai")
    app.include_router(depreciation.router, prefix="/api/ai")
    app.include_router(rental.router, prefix="/api/ai")
    app.include_router(demand.router, prefix="/api/ai")
    app.include_router(damage.router, prefix="/api/ai")
    app.include_router(profitability.router, prefix="/api/ai")
    app.include_router(risk.router, prefix="/api/ai")
    app.include_router(optimizer.router, prefix="/api/ai")
    return app


app = create_app()
