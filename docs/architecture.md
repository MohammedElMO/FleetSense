# FleetSense architecture

FleetSense answers one question: **which vehicles should a Moroccan car-rental
agency buy, within a budget, to maximize profit?** It is built as a chain of AI
features, each a model or calculation with its own API endpoint and its own
Model Lab screen.

## The rules (non-negotiable)

1. **Training is offline.** Training entry points (run through `make`) train
   models and write files to `ml/artifacts/`. The API only loads files; it never
   trains during a request.
2. **One Python API serves all AI features** (FastAPI, package `fleetsense_api`).
3. **One path contract for all AI endpoints: `/api/ai/<feature>/...`.**
   Later, Spring Boot will expose the same paths and forward `/api/ai/**` to the
   Python API, so the front end never changes its paths.
4. **The browser never calls the Python API directly.** Next.js has one
   catch-all proxy route (`frontend/src/app/api/[...path]/route.ts`) that
   forwards `/api/*` to `API_BASE_URL`, read **at runtime** from the server
   environment. Today `API_BASE_URL=http://localhost:8000` (Python); later
   `http://localhost:8080` (Spring Boot). Switching is a one-line env change, no
   rebuild, no CORS issues, and the proxy is the single place to add auth later.
5. **Every task (model family) is self-contained** in
   `ml/src/fleetsense_ml/tasks/<task>/`, and every algorithm tried for it is a
   **submodel** in `tasks/<task>/submodels/<name>/`. Adding an algorithm = one
   folder + one registry line.
6. **Every run is kept; one champion is served.** Each training run writes all
   submodels' files and a comparison; the best one is *promoted* to
   `artifacts/<task>/champion/`. The API loads only champions.
7. **Shared logic lives once.** Feature engineering (`fleetsense_ml/features/`)
   and cleaning (`fleetsense_ml/data/cleaning.py`) are pure functions
   (DataFrame in, DataFrame out) so training, the API and later Spark jobs
   compute features identically.
8. **One design system** in the front end (`frontend/src/design-system/`),
   reused by every feature screen.

## Services

```mermaid
flowchart LR
    subgraph browser
        UI[/lab/* screens/]
    end
    subgraph frontend [Next.js :3000]
        PROXY["/api/* proxy<br/>(runtime API_BASE_URL)"]
    end
    subgraph mlapi [fleetsense_api :8000]
        R1["/api/ai/health"]
        R2["/api/ai/resale/*"]
        STORE[model_store<br/>loads champions at startup]
    end
    subgraph offline [offline, via make]
        DATA["make data<br/>sources -> clean -> merged parquet"]
        TRAIN["make train<br/>tune -> fit -> evaluate -> promote"]
        ART[(ml/artifacts/<br/>runs/ + champion/)]
    end
    UI --> PROXY --> mlapi
    STORE --> ART
    TRAIN --> ART
    DATA --> TRAIN
    BACKEND[Spring Boot backend<br/>PLACEHOLDER] -. will forward /api/ai/** .-> mlapi
```

Planned but not built: `backend/` (Spring Boot), `bigdata/` (Kafka, Spark,
Airflow — features 8-9), auth, agency management.

## Data flow

```
data/raw/<source>/        downloads (never edited, git-ignored)
data/interim/<source>/    cleaning_report.json / merge_report.json
data/processed/<source>/  <source>_clean.parquet
data/processed/merged/    merged_clean.parquet  <- what tasks train on
```

Every source (`mucars`, `avito2025`, `avito2026`) has the same five modules:
`fetch.py` (ensure downloaded), `load.py` (raw -> canonical columns),
`clean.py` (shared rules from `data/cleaning.py`), `schema.py` (shared pandera
schemas), `prepare.py` (entry point). `sources/merged/prepare.py` concatenates
all sources, unifies spellings across them and drops cross-source duplicates.
Adding a source = one `<NAME>_DATA_URL` env variable + one `sources/<name>/`
folder + one line in `sources/merged/prepare.py:SOURCES`.

## Training protocol (task `resale`)

dedup (in cleaning) -> 70/15/15 train/calibration/test split (fixed seed) ->
Optuna tuning with the **same budget for every tuned submodel** (5-fold CV on
train) -> fit on train -> test metrics in MAD (**MAE = champion metric**, MAPE,
RMSE, R²) -> GroupKFold-by-model MAE (cars never seen in training) -> split
conformal intervals (log space, 90% target) -> Friedman test on CV fold scores
-> MLflow logging -> artifacts -> automatic champion promotion.
`make promote RUN=<id> SUBMODEL=<name>` overrides the champion by hand.

## Artifacts

```
ml/artifacts/resale/
├── runs/<run_id>/                      # run_id = UTC timestamp + short git sha
│   ├── <submodel>/{model.joblib, params.json, metrics.json}
│   ├── comparison.json                 # all submodels + Friedman p-value
│   └── run.json                        # data hash, rows, features, config snapshot
└── champion/
    ├── model.joblib                    # the served pipeline (preprocessing included)
    └── model_card.json                 # metrics, conformal q, SHAP, options, data stats
```

`.joblib` is the single model format for every task. The API loads only
`champion/`; a missing champion makes routes return 503, never crash.
