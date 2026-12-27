# Current dashboard architecture (supersedes historic Lab references)

Staff inspections use frontend/src/app/damage-review.tsx through the existing
Spring proxy to POST /api/ai/damage/detect. The optional third-party ONNX
champion is a CPU inference exception to the joblib training convention.
See docs/reports/feature-16-damage.md for setup, attribution and validation.

As of Phase 6 the authenticated dashboard replaces all Lab routes and monitoring UI. Add staff tools under frontend/src/features/scenarios and register them in index.tsx. Use /?scenario=resale through the dashboard shell. Keep role checks in Spring and technical diagnostics in docs. Frontend checks use make test-web and make lint-web. Insights.java serves scoped active-fleet summaries and limited city guidance. Historical portfolios compare a second protection weight and can be printed to PDF.

# AGENTS.md — read this first

The map of FleetSense for humans and AI agents. It describes the project **as
built**, not as planned. Keep it up to date: any change to structure, commands
or conventions must update this file.

## 1. The project

FleetSense (Master's project, Big Data & IoT, ENSAM Casablanca) answers:
**which vehicles should a Moroccan car-rental agency buy, within a budget, to
maximize profit?** It is a chain of AI features, each a model or calculation
with its own API endpoint under `/api/ai/<feature>/` and its own Model Lab
screen under `/lab/<feature>`.

| # | Feature | Kind | Mode | Status |
|---|---|---|---|---|
| 1 | Resale Value Predictor | ML model | active | **ready** |
| 2 | Depreciation Explorer | calc on 1 | active | ready |
| 3 | Rental Price Estimator | hybrid | active | experimental (Turo factors and TipCar city medians) |
| 4 | Demand Forecaster | statistics | active | UK air traffic index, no occupancy model |
| 5 | Car Profitability Card | finance calc | active | planned |
| 6 | Risk Simulator | Monte Carlo | active | planned |
| 7 | Fleet Optimizer | optimization | active | planned |
| 8 | Market Pulse | Kafka + Spark | passive | planned (owner: Amine) |
| 9 | Data Platform Monitor | big data | passive | planned (owner: Amine) |

Out of scope so far (documented placeholders only): Spring Boot (`backend/`),
auth, agency management, Spark/Kafka (`bigdata/`), LLM.

## 2. Architecture rules (non-negotiable)

1. **Training is offline** (`make train` → `ml/artifacts/`). The API only loads
   files, never trains in a request.
2. **One Python API** (`fleetsense_api`, FastAPI) serves all AI features.
3. **One path contract**: `/api/ai/<feature>/...`. Spring Boot will later
   forward these same paths — the front end will never change.
4. **The browser never calls the Python API directly.** The Next.js proxy
   (`frontend/src/app/api/[...path]/route.ts`) forwards `/api/*` to
   `API_BASE_URL` read **at runtime** (today :8000 Python, later :8080 Spring).
5. **Every task is self-contained** in `ml/src/fleetsense_ml/tasks/<task>/`;
   every algorithm is a submodel in `tasks/<task>/submodels/<name>/`.
   Adding an algorithm = one folder + one registry line.
6. **Every run is kept; one champion is served.** Runs in
   `artifacts/<task>/runs/<run_id>/`; the best submodel is promoted to
   `artifacts/<task>/champion/`. The API loads only champions; missing champion
   → 503, not a crash.
7. **Shared logic lives once**: features (`fleetsense_ml/features/`), cleaning
   (`fleetsense_ml/data/cleaning.py`), schemas (`fleetsense_ml/data/schemas.py`)
   — pure functions, DataFrame in/out, reusable by training, API and Spark.
8. **One design system** (`frontend/src/design-system/`) reused by every screen.
9. **Every prediction returns a range** (split-conformal), never a bare number.

Details + services diagram: `docs/architecture.md`.

## 3. Setup in 5 lines

```bash
cp .env.example .env && cp frontend/.env.example frontend/.env.local
make setup        # uv sync + pnpm install   (or skip and use Docker: make up)
make train        # downloads data if missing, trains, promotes the champion
make api          # :8000     (second terminal)
make front        # :3000     -> http://localhost:3000/lab/resale
```

Tooling: **uv** for Python (never pip/conda), **pnpm** for the front end
(never npm). Quality gates: `make test`, `make lint` — both must stay green.

## 3b. Makefile reference — use this, never raw `uv run` / `pnpm` calls

The `Makefile` at the repo root is the **single entry point** for every
operation. Any agent or human should run `make <target>` rather than typing
raw commands. `UV=/path/to/uv make …` lets you override the uv binary when it
is not on `PATH`.

| Target | What it does |
|---|---|
| `make setup` | `uv sync` (Python deps) + `pnpm install` (JS deps) |
| `make data` | Download all sources (idempotent) → clean → merge → `merged_clean.parquet` |
| `make train` | Tune + fit all submodels → compare → promote best as champion |
| `make train SUBMODELS=lightgbm TRIALS=20` | Retrain one submodel only, custom budget |
| `make promote RUN=<id> SUBMODEL=<name>` | Override champion manually after reviewing `comparison.json` |
| `make api` | FastAPI dev server on `:8000` (reload on file change) |
| `make front` | Next.js dev server on `:3000` |
| `make gen-api` | Regenerate `frontend/src/lib/api/schema.d.ts` from the running API |
| `make test` | `pytest` (Python) + `vitest` (JS) — both must pass |
| `make lint` | `ruff check`, `ruff format --check`, `mypy`, `eslint`, `tsc` |
| `make up` | Full stack in Docker (API + frontend, `--build -d`) |
| `make down` | Stop the Docker stack |

**Typical workflow for a new training run:**
```bash
make data                       # only needed if sources changed
make train TRIALS=20            # tune with more Optuna trials
make api                        # restart to load the new champion
```

**Workflow for adding one new submodel:**
```bash
make train SUBMODELS=xgboost TRIALS=10
# review ml/artifacts/resale/runs/<latest>/comparison.json
make promote RUN=<id> SUBMODEL=xgboost   # only if xgboost actually wins
```

Documentation: `docs/CONTRIBUTING.md` explains the full Makefile and when to
use each target.

## 4. Where does this go?

| You want to add... | Put it in |
|---|---|
| a dataset | one `<NAME>_DATA_URL` in `.env` + `ml/src/fleetsense_ml/data/sources/<name>/` + one line in `data/catalog.yaml` + one line in `sources/merged/prepare.py:SOURCES` |
| a model family (task) | `ml/src/fleetsense_ml/tasks/<task>/` — copy the `resale/` skeleton (checklist: `docs/adding-a-model.md`) |
| an algorithm | `tasks/<task>/submodels/<name>/` (model.py + params.yaml) + one `REGISTRY` line |
| a non-ML calculation | `fleetsense_ml/finance/` (features 5-6) or `fleetsense_ml/optimization/` (feature 7) |
| an endpoint | `fleetsense_api/routers/<task>.py` under `/api/ai/<task>/` + one line in `model_store.py:PREDICTORS` |
| a screen | `frontend/src/features/<feature>/` (copy `_template/`) + `app/lab/<feature>/page.tsx` + one entry in `src/lab/registry.ts` (checklist: `docs/adding-a-feature-screen.md`) |
| a shared UI component | `frontend/src/design-system/` + show it on `/lab/design-system` |
| Spark/Kafka/Airflow | `bigdata/` (owner: Amine) |
| agency management | `backend/` (Spring Boot, later) |
| a decision/assumption | `docs/decisions/NNNN-<slug>.md` |

## 5. What was built for Feature 1 (Resale Value Predictor)

- **Data** (`make data`): three Moroccan sources merged — MUCars 2024
  (101,896 raw → 63,521 clean, CC BY 4.0), avito2025 (22,842 → 11,843) and
  avito2026 (12,862 → 12,178) → **merged_clean.parquet: 87,542 rows**.
  Cleaning: missing target/make/model, bounds from `tasks/resale/config.yaml`,
  fuzzy spelling unification, exact + near-duplicate removal; per-step counts
  in `data/interim/*/cleaning_report.json`, merge in `merge_report.json`.
- **Submodels** (all tuned with the same Optuna budget, 5-fold CV):
  `baseline_median`, `ridge`, `random_forest`, `lightgbm`, `catboost`
  (native categoricals). Champion = lowest test MAE.
- **v1 (MUCars only, 63,521 rows)**: catboost champion — test MAE 22,497 MAD,
  MAPE 18.7%, R² 0.594, coverage 0.905, GroupKFold 32,086; Friedman p = 5.0e-4.
- **v2 (merged, 87,542 rows, run `20261203T161926Z-e7a2ae2`)**: **lightgbm
  champion** — test MAE 25,815, MAPE 20.8%, R² 0.612, coverage 89.5%,
  GroupKFold 46,072; Friedman p = 6.68e-4. Higher absolute MAE vs v1 is expected
  (more heterogeneous data: avito2025 has no city, sources span different scrape
  years). Best GroupKFold still goes to CatBoost (36,531) — it generalises
  better to never-seen car models.
  Full table + SHAP: `docs/reports/feature-1-resale.md`.
- **Endpoints**: `GET /api/ai/health`, `GET /api/ai/resale/options`,
  `GET /api/ai/resale/model-card`, `POST /api/ai/resale/predict`
  (value + 90% range + 0-5y curve + warnings; 422 on bad input, 503 without
  champion; one error format `{"error": {code, message, details}}`).
- **Screen** `/lab/resale`: Try it (form from `/options`, prediction card,
  range-band curve chart, curve table, warnings callout), Model card
  (visual 4-panel comparison dashboard + detailed table + SHAP top-10 + data
  stats), About (purpose, all 3 data sources, limits). Plus `/lab`
  (feature index) and `/lab/design-system` (living style guide).
- **Design system**: AppShell, FeaturePage, Section, Callout, KpiCard,
  PredictionCard, MetricTable, ModelCard+FactList, StatusBadge,
  DataSourceNote, RangeLineChart, BarChartH, **ModelComparisonChart**,
  SelectField, NumberField, SubmitBar, LoadingState, EmptyState, ErrorState,
  format.ts.
- **Tests**: 42 pytest (core, data, submodels, predictor rules, API contract),
  16 vitest (format, PredictionCard, RangeLineChart, proxy).

## 6. Conventions

- snake_case Python, kebab-case routes/files, PascalCase React components.
- **Configs over constants**: settings from `.env` (pydantic-settings),
  parameters from `ml/configs/global.yaml`, `tasks/<task>/config.yaml`,
  `submodels/<name>/params.yaml`. No hard-coded paths/URLs/numbers.
- All filesystem paths through `fleetsense_ml/core/paths.py`.
- Every prediction returns a range; numbers formatted only via `format.ts`.
- Python ≥ 3.11 (pinned 3.12), ruff + mypy on `core/`+`tasks/`; TS strict.
- Entry points are `python -m` modules wrapped by Makefile targets — no CLI framework.
- `.joblib` is the single model format (CatBoost/LightGBM via sklearn wrappers).
- Data, artifacts, mlruns, `.env` are git-ignored; lockfiles are committed.

## 7. Definition of done (any feature)

1. Data checks: pandera schemas pass; cleaning report written.
2. Submodels compared on the same split + same tuning budget; Friedman reported.
3. Champion promoted with a complete `model_card.json`.
4. Endpoint with contract tests (200 shapes, 422, 503).
5. Lab screen with all three tabs, real data only, all states handled.
6. `make test` and `make lint` green.
7. `AGENTS.md` + relevant docs updated.

## 8. Code structure guide — what lives where

`make train-turin` runs a separate hourly car-sharing experiment under
`tasks/turin/`. Keep its trip counts and artifacts separate from Moroccan forecasts.
The Hourly Demand Lab in `frontend/src/features/demand/hourly-lab.tsx`
replays saved results via `GET /api/ai/demand/hourly` on the shared Demand page.

`make demand` runs the CAA download and seasonal index under `tasks/demand/`.
The demand router serves the offline JSON report. See decision 0005 and
`frontend/src/app/lab/demand/page.tsx`.

`make rental-data` runs `fleetsense_ml.data.rental`.
Keep Getaround research, Turo US listings in USD and TipCar city benchmarks in MAD separate.
Use `make turo-mad` for the Turo-only USD to MAD conversion at the dated catalog rate.
Then `make train-rental` compares offline models under `tasks/rental`.
Use the task's geography-free features for training and inference. Apply TipCar
medians to normalized vehicle predictions. Validation metrics cover US data only.
The shared API serves `/api/ai/rental-price` from `routers/rental.py` and
`/lab/rental-price` from the matching Next.js route. Retrain older champions.
Use `make rental-options` to update choices for an existing hybrid model.

Feature 2 uses `ml/src/fleetsense_api/routers/depreciation.py` and
`frontend/src/app/lab/depreciation/page.tsx`. It reuses the resale champion,
vehicle form, model card and options. No separate model or training task.

This section explains the deep folder structure so you know exactly where to look or write.

### Python ML package (`ml/src/fleetsense_ml/`)

```
fleetsense_ml/
├── core/           # Framework: shared utilities that have NO task knowledge
│   ├── paths.py        → ALL filesystem paths go here (never hardcode a path anywhere)
│   ├── config.py       → Reads YAML configs into typed pydantic models (GlobalConfig, TaskConfig)
│   ├── artifacts.py    → Save/load model files, promote a champion, list runs
│   ├── splits.py       → train/calibration/test split + GroupKFold
│   ├── metrics.py      → MAE, MAPE, RMSE, R² — always in original MAD units
│   ├── conformal.py    → Split-conformal intervals (the [low, high] range)
│   ├── tuning.py       → Optuna wrapper — same budget for every submodel
│   ├── stats.py        → Friedman test across fold scores
│   ├── tracking.py     → MLflow logging wrapper
│   ├── submodel.py     → SubModel protocol (build/search_space) + registry loader
│   └── logging.py      → Structured logger
│
├── data/           # Everything about raw data — download, clean, validate
│   ├── download.py     → Generic: URL from env → download to data/raw/<name>/ (idempotent)
│   ├── prepare.py      → Shared flow: download → load → clean → validate → save parquet
│   ├── cleaning.py     → Generic cleaning rules: bounds, fuzzy spelling, dedup (used by ALL sources)
│   ├── schemas.py      → Pandera schemas: RAW_SCHEMA and CLEAN_SCHEMA (canonical column shapes)
│   ├── catalog.py      → Reads data/catalog.yaml
│   └── sources/        → ONE FOLDER PER DATASET — only load.py is source-specific
│       ├── mucars/         → MUCars 2024 (Mendeley, main source)
│       │   ├── load.py         ← maps MUCars raw columns to canonical columns (UNIQUE per source)
│       │   └── prepare.py      ← entry point: calls shared prepare_source("mucars", load_raw)
│       ├── avito2025/      → CarPriceMA avito scrape (French columns, no city)
│       │   ├── load.py         ← maps avito2025 columns to canonical (UNIQUE per source)
│       │   └── prepare.py      ← entry point: calls shared prepare_source("avito2025", load_raw)
│       ├── avito2026/      → Piktoss avito scrape (mixed columns, has city)
│       │   ├── load.py         ← maps avito2026 columns to canonical (UNIQUE per source)
│       │   └── prepare.py      ← entry point: calls shared prepare_source("avito2026", load_raw)
│       └── merged/         → Combines all sources into one training parquet
│           └── prepare.py      ← concatenates all sources, cross-source dedup, final schema check
│
├── features/       # Shared feature engineering — pure functions (DataFrame in/out)
│   └── vehicle.py      → age_years, normalize_name, mileage helpers (reused by training + API + Spark)
│
└── tasks/          # ONE FOLDER PER MODEL FAMILY (Feature in the product)
    └── resale/         → Feature 1: Resale Value Predictor
        ├── config.yaml     ← task knobs: dataset, target, split ratios, Optuna budget, bounds
        ├── dataset.py      ← loads the processed parquet; triggers merge if missing
        ├── features.py     ← resale-specific feature engineering (on top of features/vehicle.py)
        ├── train.py        ← orchestrates: load → split → tune → fit → evaluate → save → promote
        ├── evaluate.py     ← comparison table, GroupKFold, Friedman, conformal coverage
        ├── explain.py      ← SHAP top-10 for the champion
        ├── predict.py      ← ResalePredictor: predict_value() and predict_curve()
        ├── promote.py      ← manual champion override entry point
        ├── schemas.py      ← pydantic I/O schemas shared between task and API router
        └── submodels/      ← ONE FOLDER PER ALGORITHM — each has the same interface
            ├── __init__.py     ← REGISTRY dict: name → module
            ├── baseline_median/  model.py + params.yaml
            ├── ridge/            model.py + params.yaml
            ├── random_forest/    model.py + params.yaml
            ├── lightgbm/         model.py + params.yaml
            └── catboost/         model.py + params.yaml
```

**Rule of thumb**: If you need to touch data loading, go to `data/sources/<name>/load.py`.
If you need to change cleaning rules, go to `data/cleaning.py` (affects ALL sources).
If you need to change how a model is built, go to `tasks/resale/submodels/<name>/model.py`.
If you need to change what features are used, go to `tasks/resale/features.py`.

### Python API package (`ml/src/fleetsense_api/`)

```
fleetsense_api/
├── main.py         → FastAPI app factory; lifespan hook loads champion at startup
├── settings.py     → pydantic-settings: reads ARTIFACTS_DIR, LOG_LEVEL from .env
├── model_store.py  → Loads and caches champions; returns 503 if champion missing
├── errors.py       → Single JSON error format {"error": {code, message, details}}
└── routers/
    ├── health.py   → GET /api/ai/health (shows which models are loaded)
    └── resale.py   → /api/ai/resale/* (options, model-card, predict)
```

**To add a new feature endpoint**: copy `resale.py` → `<task>.py`, add it to `main.py` and `model_store.py`.

### Frontend (`frontend/src/`)

```
frontend/src/
├── app/                     # Next.js App Router — pages only, no logic
│   ├── layout.tsx               → App shell with sidebar
│   ├── api/[...path]/route.ts   → Proxy: forwards /api/* to API_BASE_URL (never change)
│   └── lab/
│       ├── page.tsx             → Feature index (/lab)
│       ├── design-system/       → Living style guide
│       └── resale/page.tsx      → Feature 1 page (thin: composes features/resale)
│
├── design-system/           # Reusable components — used by EVERY feature screen
│   ├── format.ts                → formatMAD, formatKm, formatPercent — ALWAYS use these
│   ├── components/              → Layout, data display, forms, states
│   └── charts/                  → RangeLineChart, BarChartH, ModelComparisonChart
│
├── features/                # ONE FOLDER PER AI FEATURE — all screen logic lives here
│   └── resale/
│       ├── api.ts               → TanStack Query hooks (useResaleOptions, usePredictResale, ...)
│       ├── form-schema.ts       → Zod schema for the prediction form
│       ├── index.ts             → Re-exports everything the page needs
│       └── components/          → ResaleForm, ResaleResult, ResaleModelCard
│
├── lab/registry.ts          # Feature registry — add one entry per new feature
└── lib/
    ├── api/client.ts        → openapi-fetch client (baseUrl "" = same origin via proxy)
    └── api/schema.d.ts      → Generated types from Python OpenAPI (run: make gen-api)
```

**To add a new feature screen**: create `features/<feature>/` (copy `_template/`), add `app/lab/<feature>/page.tsx`, add one line to `lab/registry.ts`.

### Artifacts layout (git-ignored)

```
ml/artifacts/resale/
├── runs/<run_id>/           # Every training run is kept here
│   ├── <submodel>/
│   │   ├── model.joblib         → trained pipeline (preprocessing + estimator)
│   │   ├── params.json          → hyperparameters used
│   │   └── metrics.json         → test metrics, cv scores, conformal q
│   ├── comparison.json          → all submodels side by side + Friedman p-value
│   └── run.json                 → data hash, config snapshot, feature list
└── champion/                # What the API loads — promoted from a run
    ├── model.joblib
    └── model_card.json      → all metrics + options + SHAP + data stats
```

## 9. How to document work (agents read this)

Every time you change something, update the right doc. See
`docs/CONTRIBUTING.md` for the full guide. Quick rules:

| You changed... | Update |
|---|---|
| Folder structure or conventions | `AGENTS.md` section 8 |
| Non-obvious architectural choice | New `docs/decisions/NNNN-<slug>.md` |
| Training results (new run, new data) | `docs/reports/feature-<N>-*.md` — add v2/v3 sub-section |
| Design-system component | `docs/design-system.md` |
| How-to process (adding a model, screen, etc.) | `docs/adding-a-model.md` or `docs/adding-a-feature-screen.md` |

**Phase report cadence**: create `docs/reports/feature-<N>-<slug>.md` from
`docs/reports/TEMPLATE.md` before you write any code for a new feature; fill
it in sections as milestones land (data → v1 train → served → v2 train).

## 10. Open questions and assumptions

- Asking prices ≠ transaction prices (all sources); one listing period per
  source. Stated on every About tab.
- Mileage is binned in two of three sources → midpoints (decision 0002).
- The two avito scrapes have **no stated licence** — research use with
  attribution; drop-out procedure in decision 0003.
- avito2025 has no city → `__missing__` category (decision 0003).
- Age at prediction uses the current year; training uses per-row
  `listing_year` (decision 0003).
- All ADRs: `docs/decisions/`.

## Phase 5 public rental storefront

The Compose stack uses Spring Boot and PostgreSQL 16 for accounts, vehicles and reservations. Next proxies to Spring, which protects the AI routes for agencies and administrators. Features 5–7 are implemented. The shared public/customer browser lives in frontend/src/features/storefront. Anonymous GET access is limited to /api/public/vehicles and /api/public/photos/{id} for the catalog. Keep uploads, internal purchase information, plates and bookings private.

Use make showroom-data to export the offline catalog and six-city sample via the trainer. Use make showroom after make up for opt-in local demo seeding. The data package entry point is fleetsense_ml.data.showroom, with the transactional PostgreSQL import in backend/demo/import.sql. Keep market.csv and fleet.csv private and generated. Demo agencies are managed by the local admin. Image licenses live in frontend/public/maroc/CREDITS.txt. Use make test-web and make lint-web for the web portion of make test and make lint. See RUN.md.

### Local recommendations
Spring Recommendations.java exposes POST /api/recommendations/criteria for authenticated users and GET /api/manage/market for staff. The former sends only the user's request and extraction instructions to local Ollama. Market search uses parameterized SQL over demo.market. frontend/src/features/recommendations shares analysis with the dashboard. Keep prices, availability, risk and portfolio computations in the existing services. See RUN.md for Ollama and permissions.

Recommendations use Spring Boot POST /api/recommendations/criteria. Set GROQ_API_KEY only for the backend to opt into Groq strict JSON extraction, otherwise use Ollama. See RUN.md. Never include credentials or customer records in prompts.

Agency historical recommendations use authenticated GET /api/manage/market/shortlist in Recommendations.java, through the Next proxy. See decision 0008. The shortlist is independent of the fleet optimizer. Run the backend Maven tests through the Docker build and the web gates through make test-web and make lint-web.

### Extended simulation and historical portfolios
- After make up, make simulation-data prepares the sample and expanded CSV using the rental champion. make simulation includes preparation and the opt-in PostgreSQL import. make simulation-check runs the focused Python checks in Docker. Keep data/processed private. See RUN.md and decision 0009.
- Migration V9 adds simulation provenance. The regular staff fleet and legacy /api/public/vehicles exclude the extension. Storefront uses public GET /api/public/catalog, /api/public/catalog/options and existing public photos. Public pages contain 12 vehicles, server-side availability and filters. Staff GET /api/manage/simulation and /summary are role-scoped. Preserve non-disclosure of registrations and purchases on public routes.
- GET /api/manage/market/shortlist?portfolio=true screens the historical snapshot and returns up to 30 separate models. POST /api/ai/optimizer/market invokes the existing model store and integer optimizer. The marketplace and user-facing dashboard use the same Next.js proxy. Keep anonymous price evidence separate from registrations and private details.

### FleetSense identity and imagery
Use frontend/src/design-system/components/fleet-logo.tsx, app/icon.svg and vehicle-visual.tsx for dashboards and rental images. frontend/public/maroc/studio.png is a 4×4 shared AI illustration sheet. The reservation response includes the scoped vehicle fields and first image ID for authenticated display. See docs/design-system.md and docs/reports/feature-12-visual-identity.md.

### Customer journey
Migration V10 adds private saved vehicles, optional branch pins, proposed dates and a separate extension relationship. CustomerJourney.java and Rentals.java serve the catalog, the per-month public calendar, scoped customer preferences and agency date reviews. The public calendar only returns blocked pickup days. An exclusion requires the booking owner's session. Vehicle details route /cars/[id] uses frontend/src/features/journey. Customer strings use the LanguageProvider (fr/en/ar). See decision 0010 and RUN.md. Run backend/tests/rentals.mjs only against an isolated disposable stack.

## Retrieval
Use make up-rag to start the optional CPU embedding and vector services. make stop-rag restores default keyword retrieval. The dedicated pgvector instance holds only public guidance and is disposable. Do not alter PostgreSQL 16 business volumes. Copilot.java gates sources by account role. GuidanceIndex.java combines with the text matcher and has no training step. Live offers come from Rentals.catalog and business metrics from Insights.performance. The frontend component lives under features/recommendations/copilot.tsx. No external generation until the user opts in. See decision 0011.

## Conversational Copilot
The optional Groq planner in Recommendations.interpret routes questions to the authenticated role's allowlisted passages before retrieval. Copilot.java validates criteria and dates. The browser holds at most three previous opt-in questions in component state and renders server evidence separately. The investment copilot and investment form share features/recommendations/investment-defaults.ts. See decision 0012.

## Delivery verification

Use RUN.md for current Docker setup, DEMO_GUIDE.md for the live walkthrough,
AI_FEATURES.md for model boundaries and FINAL_TEST_REPORT.md for results.
Run `node backend/tests/delivery.mjs` only on a seeded local QA stack with
TEST_URL pointing to the frontend and ADMIN_EMAIL and ADMIN_PASSWORD supplied
through the environment. The public catalog pages matching IDs before loading
photos and ratings. Keep sorting deterministic across pages.
