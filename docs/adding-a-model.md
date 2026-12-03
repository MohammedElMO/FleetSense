# Adding a model

## A new algorithm for an existing task (a "submodel")

Example: add XGBoost to the resale task.

1. Create `ml/src/fleetsense_ml/tasks/resale/submodels/xgboost/` with:
   - `model.py` exposing exactly:
     ```python
     NAME = "xgboost"
     def build(params: dict) -> estimator: ...      # ONE sklearn-compatible object,
                                                    # preprocessing included
     def search_space(trial) -> dict: ...           # Optuna; return {} if not tuned
     ```
   - `params.yaml`: `tune: true|false` + `defaults:` used when not tuning.
   - `__init__.py`.
2. Register it in `tasks/resale/submodels/__init__.py`: one import + one
   `REGISTRY` line.
3. `make train SUBMODELS=xgboost TRIALS=10` — it is tuned with the same budget,
   scored on the same split, and appears in `comparison.json` and the Model Lab
   screen automatically.
4. If it wins, it is promoted automatically. `make promote RUN=<id> SUBMODEL=xgboost`
   overrides by hand.

Rules: build() must return a single picklable object that transforms inputs
exactly as training did; never edit another submodel to add yours; metrics are
computed by the framework, not by you.

## A new task (a "model family")

Example: feature 3, rental price.

1. Copy the skeleton: `cp -r ml/src/fleetsense_ml/tasks/resale ml/src/fleetsense_ml/tasks/rental_price`
   (a placeholder already exists — replace it).
2. Edit `config.yaml` (dataset, target, bounds, defaults), `features.py`
   (reuse `fleetsense_ml/features/vehicle.py` for anything car-related),
   `schemas.py` (API I/O), and the submodels.
3. Data: if the dataset is new, add it first (below).
4. API: one router `fleetsense_api/routers/rental_price.py` mounted under
   `/api/ai/rental-price/` + one line in `model_store.py:PREDICTORS`.
5. Screen: see `adding-a-feature-screen.md`.
6. Tests: mirror `tests/tasks/resale/` (fixture in `tests/conftest.py`).

## A new dataset

1. One env variable in `.env` + `.env.example`: `<NAME>_DATA_URL=<direct file URL>`
   (comma-separate several files). pydantic-settings field in
   `core/config.py:EnvSettings`.
2. One folder `ml/src/fleetsense_ml/data/sources/<name>/` with `fetch.py`,
   `load.py` (raw -> canonical columns, mapping documented in `data/README.md`),
   `clean.py` + `schema.py` (thin wrappers over the shared
   `data/cleaning.py` / `data/schemas.py`), `prepare.py`.
3. One line in `data/catalog.yaml` (name, page, licence, env_url).
4. One line in `data/sources/merged/prepare.py:SOURCES` to include it in training.
5. `make data` — download is idempotent (checksums in the catalog).
