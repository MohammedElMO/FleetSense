# syntax=docker/dockerfile:1
# FleetSense ML image — two targets:
#   api      slim FastAPI runtime (no training deps)
#   trainer  everything needed to prepare data and train
# Build:  docker build --target api -t fleetsense-ml-api ./ml
FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim AS base

ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PROJECT_ENVIRONMENT=/usr/local

WORKDIR /app

# Dependencies first (pyproject + lock only): this layer is cached until they change.
FROM base AS deps-api
RUN --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=pyproject.toml,target=pyproject.toml \
    --mount=type=bind,source=uv.lock,target=uv.lock \
    uv sync --frozen --no-install-project --no-default-groups --group api

FROM base AS deps-trainer
RUN --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=pyproject.toml,target=pyproject.toml \
    --mount=type=bind,source=uv.lock,target=uv.lock \
    uv sync --frozen --no-install-project --no-default-groups --group api --group train

# --- API runtime -----------------------------------------------------------
FROM deps-api AS api
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && rm -rf /var/lib/apt/lists/*
COPY pyproject.toml uv.lock ./
COPY src ./src
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --frozen --no-default-groups --group api

ENV FLEETSENSE_ROOT=/app \
    DATA_DIR=/app/data \
    ARTIFACTS_DIR=/app/ml/artifacts \
    MLFLOW_TRACKING_URI=/app/ml/mlruns
EXPOSE 8000
CMD ["python", "-m", "uvicorn", "fleetsense_api.main:app", "--host", "0.0.0.0", "--port", "8000"]

# --- Trainer ---------------------------------------------------------------
FROM deps-trainer AS trainer
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && rm -rf /var/lib/apt/lists/*
COPY pyproject.toml uv.lock ./
COPY src ./src
COPY configs ./ml/configs
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --frozen --no-default-groups --group api --group train

ENV FLEETSENSE_ROOT=/app \
    DATA_DIR=/app/data \
    ARTIFACTS_DIR=/app/ml/artifacts \
    MLFLOW_TRACKING_URI=/app/ml/mlruns
# Usage: docker compose run --rm trainer python -m fleetsense_ml.tasks.resale.train
CMD ["python", "-m", "fleetsense_ml.tasks.resale.train"]
