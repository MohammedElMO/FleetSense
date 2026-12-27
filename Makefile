# FleetSense — one entry point for humans and agents.
# Everything Python runs through uv; everything also runs in Docker.

UV        ?= uv
.PHONY: train-turin showroom showroom-data test-web lint-web
showroom-data:
	docker compose run --rm --no-deps -v "$(CURDIR)/ml/src:/app/src:ro" -v "$(CURDIR)/release/models:/app/snapshot:ro" -e FLEETSENSE_SNAPSHOT=/app/snapshot -e PYTHONPATH=/app/src --entrypoint python trainer -m fleetsense_ml.data.showroom

showroom: showroom-data
	docker compose --profile demo run --rm import-fleet

.PHONY: simulation-data simulation simulation-check
simulation-check:
	docker compose run --rm --no-deps -v "$(CURDIR)/ml:/repo/ml" -e PYTHONPATH=/repo/ml/src --entrypoint sh trainer -c "cd /repo/ml && uv sync --inexact --only-group dev --frozen && ruff format --check src/fleetsense_ml/data/simulation.py src/fleetsense_api/routers/optimizer.py tests/test_optimizer.py && ruff check src/fleetsense_ml/data/simulation.py src/fleetsense_api/routers/optimizer.py src/fleetsense_ml/tasks/optimizer/solve.py src/fleetsense_ml/tasks/rental/predict.py tests/test_optimizer.py && pytest tests/test_optimizer.py"

simulation-data: showroom-data
	docker compose run --rm --no-deps -v "$(CURDIR)/ml/src:/app/src:ro" -v "$(CURDIR)/release/models:/app/snapshot:ro" -e FLEETSENSE_SNAPSHOT=/app/snapshot -e PYTHONPATH=/app/src --entrypoint python trainer -m fleetsense_ml.data.simulation

simulation: simulation-data
	docker compose --profile demo run --rm import-fleet psql -h postgres -U postgres -d fleetsense -v ON_ERROR_STOP=1 -f /demo/expanded.sql


# nvm installs node lazily through shell functions that `make` (which runs
# recipes with /bin/sh) never loads, so frontend targets fail with
# "node: not found". Put the newest installed nvm node — it also bundles pnpm —
# on PATH. No-op when nvm is absent (e.g. a system-wide node install).
NVM_NODE_BIN := $(shell ls -d $(HOME)/.nvm/versions/node/*/bin 2>/dev/null | sort -V | tail -1)
ifneq ($(NVM_NODE_BIN),)
export PATH := $(NVM_NODE_BIN):$(PATH)
endif

.PHONY: train-turin
SUBMODELS ?=
TRIALS    ?=
RUN       ?=
SUBMODEL  ?=

# Extra args forwarded to training (subset of submodels / tuning budget).
TRAIN_ARGS := $(if $(SUBMODELS),--submodels $(SUBMODELS)) $(if $(TRIALS),--trials $(TRIALS))

.DEFAULT_GOAL := setup
.PHONY: train-inflation
train-inflation:
	docker compose run --build --rm --no-deps trainer python -m fleetsense_ml.tasks.inflation.train

.PHONY: setup data train promote api front gen-api test lint up down

setup:            ## Install everything (uv sync + frontend install)
	$(UV) sync --directory ml --all-groups
	cd frontend && pnpm install

.PHONY: rental-data turo-mad train-rental rental-options demand-data demand
train-turin:      ## Isolated hourly car-sharing study, CPU-only XGBoost
	$(UV) run --directory ml --with xgboost-cpu==3.0.4 python -m fleetsense_ml.tasks.turin.train

demand-data:      ## Cache public CAA route tables
	$(UV) run --directory ml python -m fleetsense_ml.tasks.demand.download

demand: demand-data  ## Build and backtest the monthly travel index
	$(UV) run --directory ml python -m fleetsense_ml.tasks.demand.forecast

rental-options:   ## Add vehicle and location choices to a previously trained rental champion
	$(UV) run --directory ml python -m fleetsense_ml.tasks.rental.options

train-rental:     ## Train historical US rental estimators from make turo-mad
	$(UV) run --directory ml python -m fleetsense_ml.tasks.rental.train

turo-mad:         ## Convert Turo alone to MAD at the catalog rate
	$(UV) run --directory ml python -m fleetsense_ml.data.rental --turo-only

rental-data:      ## Prepare separate Getaround, Turo and TipCar research tables
	$(UV) run --directory ml python -m fleetsense_ml.data.rental

data:             ## All car sources: download if missing -> clean -> merged Parquet
	$(UV) run --directory ml python -m fleetsense_ml.data.sources.merged.prepare

train:            ## Train all resale submodels, promote champion. Vars: SUBMODELS, TRIALS
	$(UV) run --directory ml python -m fleetsense_ml.tasks.resale.train $(TRAIN_ARGS)

promote:          ## Manual champion choice: make promote RUN=<id> SUBMODEL=<name>
	$(UV) run --directory ml python -m fleetsense_ml.tasks.resale.promote --run $(RUN) --submodel $(SUBMODEL)

api:              ## FastAPI dev server on :8000
	FLEETSENSE_SNAPSHOT=$(CURDIR)/release/models $(UV) run --directory ml uvicorn fleetsense_api.main:app --reload --port 8000

front:            ## Next.js dev server on :3000
	cd frontend && pnpm dev

gen-api:          ## Regenerate the typed client from the running API's OpenAPI
	cd frontend && pnpm gen:api

test: test-web    ## pytest + vitest
	$(UV) run --directory ml pytest

test-web:
	cd frontend && pnpm test

lint: lint-web    ## ruff + mypy + eslint + tsc
	$(UV) run --directory ml ruff check src tests
	$(UV) run --directory ml ruff format --check src tests
	$(UV) run --directory ml mypy src/fleetsense_ml/core src/fleetsense_ml/tasks

lint-web:
	cd frontend && pnpm lint && pnpm typecheck

up:               ## Full stack in Docker (ml-api + frontend)
	docker compose up --build -d

down:             ## Stop the stack
	docker compose down

.PHONY: up-rag stop-rag
up-rag: ## Enable the role-aware assistant with local multilingual embeddings
	docker compose -f docker-compose.yml -f docker-compose.rag.yml up -d --build
stop-rag: ## Return to lexical retrieval without stopping the rental database
	docker compose up -d --no-deps backend
	docker compose -f docker-compose.yml -f docker-compose.rag.yml stop embeddings vectors
