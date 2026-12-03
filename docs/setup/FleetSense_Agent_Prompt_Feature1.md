# FleetSense — Agent prompt: project foundation + Feature 1 (Resale Value Predictor)

You are setting up the FleetSense monorepo and building its first feature end to end.
Read the whole prompt before writing code. Follow the structure exactly: teammates will
continue from what you create, and every later model and screen must fit into the same slots
without new top-level folders.

---

## 0. Project context

FleetSense is a Master's project (Big Data & IoT, ENSAM Casablanca). Research question:
**which vehicles should a Moroccan car-rental agency buy, within a budget, to maximize profit?**

The project is built as a chain of AI features, each a separate model or calculation with its
own API endpoint and its own test screen ("Model Lab"):

| # | Feature | Kind | Status |
|---|---|---|---|
| 1 | Resale Value Predictor | ML model, active | **build now** |
| 2 | Depreciation Explorer | calculation on 1, passive | planned |
| 3 | Rental Price Estimator | ML model, active | planned |
| 4 | Demand Forecaster | statistics, passive | planned |
| 5 | Car Profitability Card | finance calculation, active | planned |
| 6 | Risk Simulator | Monte Carlo, active | planned |
| 7 | Fleet Optimizer | optimization, active | planned |
| 8 | Market Pulse | Kafka + Spark Streaming, passive | planned |
| 9 | Data Platform Monitor | big data, passive | planned |

*Active* = the user submits an input and gets an answer immediately.
*Passive* = computed on a schedule or a stream; the user reads the result.

Out of scope now: Spring Boot, authentication, agency management, Spark, Kafka, LLM.
Create their folders as documented placeholders only (section 2).

---

## 1. Architecture rules (non-negotiable)

1. **Training is offline.** Training entry points (run through `make`) train models and write files to `ml/artifacts/`.
   The API only loads files; it never trains during a request.
2. **One Python API serves all AI features** (FastAPI, package `fleetsense_api`).
3. **One path contract for all AI endpoints: `/api/ai/<feature>/...`.**
   Later, Spring Boot will expose the same paths and forward `/api/ai/**` to the Python API,
   so the front end never changes its paths.
4. **The browser never calls the Python API directly.** Next.js has one catch-all proxy route
   (`src/app/api/[...path]/route.ts`) that forwards `/api/*` to `API_BASE_URL`, read **at
   runtime** from the server environment. Today `API_BASE_URL=http://localhost:8000` (Python);
   later `http://localhost:8080` (Spring Boot). Switching is a one-line env change, no rebuild,
   no CORS issues, and the proxy is the single place to add auth headers later.
5. **Every task (model family) is self-contained** in `ml/src/fleetsense_ml/tasks/<task>/`,
   and every algorithm tried for it is a **submodel** in its own folder under
   `tasks/<task>/submodels/<name>/`. Adding an algorithm = add one folder + one registry line.
6. **Every run is kept; one champion is served.** Each training run writes all submodels'
   files and a comparison; the best one is *promoted* to `artifacts/<task>/champion/`.
   The API loads only champions.
7. **Shared logic lives once.** Feature engineering is pure functions (DataFrame in, DataFrame
   out) so training, the API and later Spark jobs compute features identically.
8. **One design system** in the front end, reused by every feature screen.

---

## 2. Repository structure to create

Create every folder below. Folders marked *(placeholder)* get only a `README.md` explaining
what will go there and who owns it; no code. Keep `.gitkeep` in empty git-ignored folders.

```text
fleetsense/
├── AGENTS.md                         # conventions for humans and AI agents (section 8)
├── README.md                         # quick start: setup → data → train → run → test
├── Makefile
├── docker-compose.yml                # ml-api, trainer, frontend (backend later)
├── docker-compose.bigdata.yml        # (placeholder) hdfs, hive, spark, kafka, airflow
├── .env.example                      # dataset URLs, API_BASE_URL, paths (section 3)
├── .gitignore
│
├── docs/
│   ├── architecture.md               # the rules of section 1 + a services diagram (mermaid)
│   ├── adding-a-model.md             # checklist: new task / new submodel
│   ├── adding-a-feature-screen.md    # checklist: new Model Lab page
│   ├── design-system.md              # tokens + component catalogue
│   ├── decisions/                    # ADR-style: 0001-python-api-separate.md, ...
│   └── reports/                      # phase reports for the supervisor
│
├── data/                             # shared by ml/ and bigdata/
│   ├── README.md                     # layout + column mapping per dataset
│   ├── catalog.yaml                  # every dataset: url, licence, files, download date, rows
│   ├── raw/<dataset>/                # downloads, never edited          (git-ignored)
│   ├── interim/<dataset>/            # cleaned                          (git-ignored)
│   └── processed/<dataset>/          # model-ready Parquet              (git-ignored)
│
├── ml/
│   ├── pyproject.toml                # uv project; packages: fleetsense_ml, fleetsense_api
│   ├── .python-version               # pinned Python for uv
│   ├── uv.lock
│   ├── Dockerfile
│   ├── configs/
│   │   └── global.yaml               # paths, seed, mlflow uri, currency
│   ├── notebooks/
│   │   └── resale/01_eda_mucars.ipynb   # exploration only, one folder per task
│   ├── src/
│   │   ├── fleetsense_ml/
│   │   │   ├── __init__.py
│   │   │   ├── core/                 # shared framework, no task-specific code
│   │   │   │   ├── config.py         # YAML → pydantic models
│   │   │   │   ├── paths.py          # all filesystem paths in one place
│   │   │   │   ├── submodel.py       # SubModel protocol + registry helpers
│   │   │   │   ├── splits.py         # train/calibration/test, group k-fold
│   │   │   │   ├── metrics.py        # mae, mape, rmse, r2 (in original units)
│   │   │   │   ├── conformal.py      # split-conformal intervals
│   │   │   │   ├── tuning.py         # Optuna wrapper, same budget for every submodel
│   │   │   │   ├── stats.py          # Friedman test on fold scores
│   │   │   │   ├── tracking.py       # MLflow wrapper
│   │   │   │   ├── artifacts.py      # save run, list runs, promote, load champion
│   │   │   │   └── logging.py
│   │   │   ├── data/
│   │   │   │   ├── catalog.py        # reads data/catalog.yaml
│   │   │   │   ├── download.py       # generic: URL from env → download, unzip, verify, cache
│   │   │   │   └── sources/
│   │   │   │       ├── mucars/       # one folder per dataset
│   │   │   │       │   ├── fetch.py      # ensure_downloaded(): uses download.py + MUCARS_DATA_URL
│   │   │   │       │   ├── load.py       # raw files → DataFrame with canonical columns
│   │   │   │       │   ├── clean.py      # cleaning rules, logs row counts per step
│   │   │   │       │   ├── schema.py     # pandera schemas: raw and clean
│   │   │   │       │   └── prepare.py    # entry point: download if missing → clean → Parquet
│   │   │   │       ├── getaround/    # (placeholder README) feature 3
│   │   │   │       └── turo/         # (placeholder README) feature 3
│   │   │   ├── features/
│   │   │   │   └── vehicle.py        # shared car features (age, mileage, name normalisation)
│   │   │   ├── tasks/                # ONE FOLDER PER MODEL FAMILY
│   │   │   │   ├── resale/           # Feature 1 — build fully
│   │   │   │   │   ├── README.md         # model card: goal, data, metrics, how to train
│   │   │   │   │   ├── config.yaml       # dataset, target, features, split, champion metric
│   │   │   │   │   ├── dataset.py        # processed data → training table
│   │   │   │   │   ├── features.py       # resale-specific features (on top of features/vehicle.py)
│   │   │   │   │   ├── submodels/
│   │   │   │   │   │   ├── __init__.py   # REGISTRY = {"baseline_median": ..., ...}
│   │   │   │   │   │   ├── baseline_median/
│   │   │   │   │   │   │   ├── model.py      # build(params) -> estimator; search_space(trial)
│   │   │   │   │   │   │   └── params.yaml   # defaults + tuning on/off
│   │   │   │   │   │   ├── ridge/
│   │   │   │   │   │   ├── random_forest/
│   │   │   │   │   │   ├── lightgbm/
│   │   │   │   │   │   └── catboost/
│   │   │   │   │   ├── train.py          # orchestrates: tune → fit → evaluate → save each submodel
│   │   │   │   │   ├── promote.py        # entry point: choose the champion by hand
│   │   │   │   │   ├── evaluate.py       # comparison table, group k-fold, Friedman, coverage
│   │   │   │   │   ├── explain.py        # SHAP top features for the champion
│   │   │   │   │   ├── predict.py        # ResalePredictor: predict_value, predict_curve
│   │   │   │   │   └── schemas.py        # pydantic I/O, shared with the API
│   │   │   │   ├── rental_price/     # (placeholder: README + empty submodels/) feature 3
│   │   │   │   └── demand/           # (placeholder) feature 4
│   │   │   ├── finance/              # (placeholder) features 5-6: costs, profitability, risk
│   │   │   └── optimization/         # (placeholder) feature 7: fleet selection
│   │   │
│   │   └── fleetsense_api/
│   │       ├── __init__.py
│   │       ├── main.py               # create_app(), lifespan loads champions
│   │       ├── settings.py           # pydantic-settings: ARTIFACTS_DIR, LOG_LEVEL
│   │       ├── model_store.py        # loads/caches the champion of each registered task
│   │       ├── errors.py             # one JSON error format for all routes
│   │       └── routers/
│   │           ├── health.py         # GET /api/ai/health
│   │           └── resale.py         # /api/ai/resale/*  (one router per task)
│   │
│   ├── artifacts/                    # git-ignored, see section 4
│   ├── mlruns/                       # git-ignored, MLflow local store
│   └── tests/                        # mirrors src/
│       ├── conftest.py               # small synthetic MUCars-like fixture
│       ├── core/
│       ├── data/mucars/
│       ├── tasks/resale/
│       └── api/
│
├── bigdata/                          # (placeholder) owner: Amine
│   ├── README.md
│   ├── spark/jobs/
│   ├── kafka/producers/
│   ├── airflow/dags/
│   ├── hive/ddl/
│   └── benchmarks/
│
├── backend/                          # (placeholder) Spring Boot, later
│   └── README.md                     # will expose /api/** and forward /api/ai/** to ml-api
│
└── frontend/                         # Next.js App Router, TypeScript
    ├── package.json
    ├── .env.example                  # API_BASE_URL=http://localhost:8000
    ├── components.json               # shadcn/ui
    └── src/
        ├── app/
        │   ├── layout.tsx            # app shell: sidebar with Lab features from the registry
        │   ├── page.tsx              # redirects to /lab
        │   ├── api/[...path]/route.ts    # runtime proxy to API_BASE_URL (rule 4)
        │   └── lab/
        │       ├── page.tsx          # feature index cards from the registry
        │       ├── design-system/page.tsx   # living style guide of every DS component
        │       └── resale/page.tsx   # Feature 1 screen (thin: composes features/resale)
        ├── design-system/            # section 6
        │   ├── tokens.css
        │   ├── format.ts             # money (MAD), km, %, dates
        │   ├── components/
        │   ├── charts/
        │   └── index.ts
        ├── components/ui/            # shadcn/ui generated primitives (do not edit by hand)
        ├── features/                 # ONE FOLDER PER AI FEATURE
        │   ├── _template/            # copy this to start a new feature
        │   └── resale/
        │       ├── api.ts            # TanStack Query hooks: useResaleOptions, usePredictResale, useResaleModelCard
        │       ├── form-schema.ts    # zod schema of the form
        │       ├── components/       # ResaleForm, ResaleResult, ResaleModelCard
        │       └── index.ts
        ├── lab/
        │   └── registry.ts           # [{id, name, kind, mode: "active"|"passive", status, route, description}]
        ├── lib/
        │   ├── api/client.ts         # openapi-fetch client, baseUrl "" (same origin, via proxy)
        │   ├── api/schema.d.ts       # generated: npm run gen:api
        │   └── query-client.ts
        └── test/                     # Vitest setup
```

---

## 3. Data — MUCars

- Dataset: **MUCars 2024**, Moroccan used-car listings (~101,896 rows), Mendeley Data:
  https://data.mendeley.com/datasets/vjrbcb2rrt/2
- **Data is fetched dynamically, never committed and never downloaded by hand in normal use.**
  - Every dataset URL lives in an environment variable in `.env` (documented in
    `.env.example`), e.g. `MUCARS_DATA_URL=<direct file URL>`, plus `DATA_DIR=./data`.
    Load them with `pydantic-settings` (it reads `.env`).
  - `data/download.py` is generic: given a dataset name and its URL from settings, it downloads
    into `data/raw/<dataset>/` with a progress bar, unzips archives, checks the files are
    there, and records url, download date, file names, sizes, checksum and row counts in
    `data/catalog.yaml`.
  - It is **idempotent**: if the files are already there and the checksum matches, it does
    nothing. Training calls `ensure_downloaded("mucars")` first, so a teammate just runs the
    training command and the data appears.
  - Find the direct file URL behind Mendeley's "Download All" button and put it in
    `.env.example`. If no direct URL works, keep the env variable, make the error message tell
    the user exactly what to download and where to unzip it, and **stop and ask me**.
  - Adding a dataset later = one env variable + one `sources/<name>/` folder.
- Inspect the real columns before writing `load.py`. Map them to this canonical schema and
  document the mapping in `data/README.md`:
  `make, model, year, km, fuel, gearbox, fiscal_hp, city, condition (if present),
  price_mad, listing_date (if present), description (kept for later, unused now)`.
  If a column's meaning is unclear, do not guess silently: write the assumption in
  `docs/decisions/`.
- `clean.py`: normalise text (case, accents, whitespace); unify make/model spellings
  (rapidfuzz against the most frequent spelling); drop exact and near-duplicate listings;
  drop impossible values using bounds from `tasks/resale/config.yaml`; log rows before/after
  every step into `data/interim/mucars/cleaning_report.json`.
- pandera schemas validate raw and clean data; the pipeline fails on a broken schema.
- Output: `data/processed/mucars/mucars_clean.parquet`.

---

## 4. Feature 1 — Resale Value Predictor

### 4.1 Goal
Predict what a car sells for **today** and **after 1 to 5 years**, always with a range.

### 4.2 Features
The model should learn from what describes a used car and its market. Choose the exact
transformations yourself after exploring the data, and document your choices in the task
`README.md`:
- **Identity:** make, model (and version or trim if the data has it).
- **Age and usage:** how old the car is at the time of the listing, its mileage.
- **Technical:** fuel type, gearbox, fiscal power.
- **Market:** city, condition, and any other column that plausibly affects price.
- **Target:** the listing price in MAD. A transformed target (e.g. log) is fine, but every
  reported metric and every API value must be in MAD.

Shared car features (anything feature 3 will also need) go in `features/vehicle.py`;
resale-only features go in `tasks/resale/features.py`.

### 4.3 Submodels (one folder each, same interface)
| Folder | What it is | Tuned |
|---|---|---|
| `baseline_median` | median price per (make, model, year), fallback (make, model) → make → global | no |
| `ridge` | one-hot + scaling + Ridge | yes |
| `random_forest` | RandomForestRegressor | yes |
| `lightgbm` | LGBMRegressor | yes |
| `catboost` | CatBoostRegressor with native categoricals | yes |

Each `submodels/<name>/model.py` exposes:
```python
NAME: str
def build(params: dict) -> "sklearn-compatible estimator incl. preprocessing"
def search_space(trial) -> dict   # Optuna; return {} when not tuned
```
`submodels/__init__.py` holds `REGISTRY: dict[str, module]`. Preprocessing and estimator are
one object, so the saved file transforms inputs exactly as training did.

### 4.4 Training protocol (`tasks/resale/train.py`, `evaluate.py`)
- Deduplicate **before** splitting. Fixed seed. Split train 70% / calibration 15% / test 15%.
- Tune tuned submodels with Optuna, **same number of trials for each** (`config.yaml`,
  default 30), 5-fold CV on train.
- Also compute a GroupKFold-by-model score (cars never seen in training).
- Metrics on the test set, in MAD: **MAE (champion metric)**, MAPE, RMSE, R².
- Friedman test on the CV fold scores across submodels.
- Range: split conformal. Absolute residuals in log space on the calibration set → quantile
  for 90% coverage → `[pred − q, pred + q]` back in MAD. Report empirical coverage on test.
- SHAP global importance (top 10) for the champion if it is a tree model.
- Log every submodel run to MLflow (`ml/mlruns`).

### 4.5 Artifacts layout
```text
ml/artifacts/resale/
├── runs/<run_id>/                      # run_id = UTC timestamp + short git sha
│   ├── <submodel>/
│   │   ├── model.joblib                # whole pipeline (preprocessing + estimator)
│   │   ├── params.json
│   │   └── metrics.json                # test metrics, cv scores, groupkfold, conformal q
│   ├── comparison.json                 # all submodels side by side + Friedman p-value
│   └── run.json                        # data hash, rows, features, config snapshot
└── champion/
    ├── model.joblib                    # copy of the promoted submodel
    └── model_card.json                 # run_id, submodel, metrics, conformal q + coverage,
                                        # shap_top10, comparison, options (valid makes,
                                        # models per make, fuels, gearboxes, cities),
                                        # trained_at, data stats
```
`.joblib` is the single model format for every task (CatBoost and LightGBM go through their
scikit-learn wrappers). Training promotes the best submodel automatically; a separate promote
entry point lets us choose another run or submodel by hand (section 7).

### 4.6 Prediction logic (`tasks/resale/predict.py`)
One predictor object, loaded from the champion, that can:
- **Estimate today's value** of a car: a value plus its range (low, high).
- **Project the value over the next years** (default 0 to 5): the same car, older by T years
  and with T years of extra mileage. Yearly mileage comes from the request, with a default in
  `config.yaml` (rental cars drive more than private ones).
- **Stay sensible:** the projected value must never go up over time; if the raw model output
  does, correct it and return a warning.
- **Be honest:** for a make or model never seen in training, still predict and add a warning.

### 4.7 API (`fleetsense_api/routers/resale.py`)
| Method | Path | Returns |
|---|---|---|
| GET | `/api/ai/health` | status + loaded models and versions |
| GET | `/api/ai/resale/options` | dropdown values from the model card |
| GET | `/api/ai/resale/model-card` | model card without large fields |
| POST | `/api/ai/resale/predict` | prediction (below) |

Request: `{make, model, year, km, fuel, gearbox, fiscal_hp, city, km_per_year?, years_ahead?}`
Response:
```json
{
  "model_version": "run_id/submodel",
  "currency": "MAD",
  "current": {"value": 0, "low": 0, "high": 0},
  "curve": [{"years_ahead": 0, "age": 0, "km": 0, "value": 0, "low": 0, "high": 0}],
  "warnings": []
}
```
- Pydantic schemas come from `tasks/resale/schemas.py`, with examples.
- Champions load once at startup through `model_store.py`; a missing champion makes the
  route return 503 with a clear message, not a crash.
- One error format: `{"error": {"code", "message", "details"}}`.
- OpenAPI at `/openapi.json`.

### 4.8 Screen (`/lab/resale`)
Built only from design-system components:
- **Header:** title, one-line purpose, badges `Active` and `ML model`, model version.
- **Tab "Try it":** form (dropdowns from `/options`, numeric inputs, `km_per_year`) →
  a prediction card with today's value and range; a resale curve chart with a shaded range
  band; a table of the curve; warnings shown in a callout.
- **Tab "Model card":** comparison table of all submodels (champion highlighted), coverage,
  GroupKFold score, top-10 factors bar chart, data stats, training date.
- **Tab "About":** what the model does, data source with link, limits
  (asking prices, not sale prices; one year of listings).
- Loading, empty and error states everywhere. No mock data in the UI.

---

## 5. Front end — data access

- Next.js App Router, TypeScript strict, Tailwind, shadcn/ui, TanStack Query, Recharts,
  react-hook-form + zod.
- Typed client generated from the Python API: `npm run gen:api` runs `openapi-typescript`
  against `${API_BASE_URL}/openapi.json` → `src/lib/api/schema.d.ts`; `openapi-fetch` client
  with `baseUrl: ""` (same origin).
- `src/app/api/[...path]/route.ts` forwards method, body, query and relevant headers to
  `process.env.API_BASE_URL` at request time; returns upstream status and body; 502 with the
  standard error format if upstream is down.
- Feature hooks live in `features/<feature>/api.ts`; pages stay thin.

---

## 6. Design system (build once, reuse for every feature)

**Use shadcn/ui as the base. Do not build components from scratch.** Install the shadcn
primitives you need (button, card, tabs, table, badge, select, input, form, skeleton, alert,
tooltip, sidebar, chart) and compose them. shadcn's chart component (built on Recharts) is the
starting point for charts. The goal is consistency across features, not a custom library.

**Colour template** (CSS variables in the shadcn theme, light and dark):

| Token | Use | Suggested value (light) |
|---|---|---|
| `--background` / `--foreground` | page and text | white / slate 900 |
| `--primary` | main actions, active nav, champion highlight | deep blue (≈ #1f4e79) |
| `--accent` | subtle highlights, hover | light blue-grey |
| `--muted` / `--muted-foreground` | secondary surfaces and text | slate 100 / slate 500 |
| `--success` / `--warning` / `--destructive` | good, caution, error | green / amber / red |
| `--chart-1 … --chart-5` | series colours | blue, teal, amber, violet, slate |
| `--chart-band` | prediction range fill | primary at ~15% opacity |

Font: Inter or Geist; tabular figures for numbers. Radius: shadcn default. Adjust values if
something reads badly, but keep the token names.

**Suggested shared components** (in `frontend/src/design-system/`, thin wrappers over shadcn;
create them as the resale screen needs them, keep these names so later features reuse them):

- Layout: `AppShell` (sidebar from `lab/registry.ts`), `FeaturePage` (header with title,
  description, badges, model version + tabs `Try it` | `Model card` | `About`), `Section`,
  `Callout`.
- Data: `KpiCard`, `PredictionCard` (value + `low – high` range), `MetricTable` (highlights the
  champion), `ModelCard`, `StatusBadge` (active/passive, ready/planned, ML/stats/optimization),
  `DataSourceNote`.
- Charts: `RangeLineChart` (line + shaded band), `BarChartH`. Others are added by the
  feature that needs them.
- Forms: `FormField`, `SelectField`, `NumberField` (unit suffix: MAD, km, CV), `SubmitBar`.
- States: `LoadingState`, `EmptyState`, `ErrorState` (API message + retry).
- `format.ts`: `formatMAD`, `formatKm`, `formatPercent`, `formatDate`. Numbers are always
  formatted through these.

`/lab/design-system` shows the components that exist, so teammates can see what to reuse.
`features/_template/` is a copyable skeleton of a feature using `FeaturePage`.

---

## 7. Setup, tooling, tests

### 7.1 Setup: uv + Docker, fast for every teammate

**Python with uv only** (no pip, no conda, no requirements.txt):
- `ml/pyproject.toml` + committed `uv.lock`; Python version pinned in `.python-version`.
- Teammates run `uv sync` once; every command runs through `uv run ...`.
- Keep uv's global cache (default location) so repeated installs are near-instant; split
  dependencies into groups (`dev`, `train`, `api`) so the API image installs only what it needs.

**Everything also runs in Docker**, so a teammate can start without installing Python or Node:
- `ml/Dockerfile`: multi-stage, based on the official uv image. Install dependencies first
  from `pyproject.toml` + `uv.lock` (layer cached), then copy the source. Use BuildKit cache
  mounts (`--mount=type=cache,target=/root/.cache/uv`) and `UV_COMPILE_BYTECODE=1`,
  `UV_LINK_MODE=copy`. Two targets: `api` (slim) and `trainer` (with training extras).
- `frontend/Dockerfile`: multi-stage Next.js build (`output: "standalone"`), package-manager
  cache mount, dependencies installed before copying the source.
- `docker-compose.yml` services:
  - `ml-api`: FastAPI on :8000, mounts `ml/artifacts` read-only, healthcheck on `/api/ai/health`.
  - `trainer`: runs on demand (`docker compose run --rm trainer ...`), mounts `data/` and
    `ml/artifacts/`, reads `.env` for dataset URLs.
  - `frontend`: Next.js on :3000 with `API_BASE_URL=http://ml-api:8000`.
  - Named volumes for caches; `.env` shared by all services.
- `docker-compose.bigdata.yml` stays a documented placeholder for Amine.
- Goal: a new teammate runs `cp .env.example .env && make up` and gets the API and front end;
  `make train` (or the Docker trainer) downloads the data and trains.

### 7.2 Entry points (no CLI framework)
Do not build a CLI tool. Each step is a Python module with a `main()` that reads its config,
run with `uv run python -m ...` and wrapped by Makefile targets:

| Make target | Runs | Does |
|---|---|---|
| `make setup` | `uv sync` + front end install | installs everything |
| `make data` | `fleetsense_ml.data.sources.mucars.prepare` | download if missing → clean → Parquet |
| `make train` | `fleetsense_ml.tasks.resale.train` | ensures data, trains all submodels, promotes the champion |
| `make train SUBMODELS=catboost,lightgbm TRIALS=10` | same | subset and budget from make variables |
| `make promote RUN=<id> SUBMODEL=<name>` | `fleetsense_ml.tasks.resale.promote` | manual champion choice |
| `make api` / `make front` | uvicorn :8000 / next dev :3000 | local dev |
| `make gen-api` | openapi-typescript | regenerate the typed client |
| `make test` / `make lint` | pytest + vitest / ruff + eslint + tsc | quality gates |
| `make up` / `make down` | docker compose | full stack |

### 7.3 Python rules
- Python ≥ 3.11; `ruff` (lint + format); `mypy` on `core/` and `tasks/`; `pytest`.
- Main dependencies: pandas, pyarrow, numpy, scikit-learn, lightgbm, catboost, optuna,
  mlflow, shap, pandera, rapidfuzz, scipy, joblib, pydantic, pydantic-settings, pyyaml,
  httpx, tqdm, fastapi, uvicorn.
- No hard-coded paths, URLs or numbers: settings from `.env` (pydantic-settings), parameters
  from `configs/global.yaml`, `tasks/<task>/config.yaml` and `submodels/<name>/params.yaml`.
- Notebooks only explore; reusable code lives in `src/`.

### 7.4 Tests
- Python (a synthetic MUCars-like fixture in `conftest.py`, so tests never need the real
  dataset or the network):
  - `core/`: metrics, splits (no leakage between sets), conformal coverage on synthetic data.
  - `data/`: download is idempotent (mocked HTTP), cleaning rules, schemas.
  - `tasks/resale/`: every registered submodel builds, fits and predicts on the fixture;
    the same car with higher age or mileage never gets a higher prediction; the projected
    value never goes up over time.
  - `api/`: contract tests with TestClient (200 shapes, 422 on bad input, 503 without a champion).
- Front end: ESLint + TypeScript strict; Vitest + Testing Library on `format.ts`,
  `PredictionCard`, `RangeLineChart`, and the proxy route (mocked upstream).

**Git:** ignore `data/raw|interim|processed`, `ml/artifacts`, `ml/mlruns`, `.env`; keep
`.gitkeep`; commit `uv.lock` and the front-end lock file.

---

## 8. AGENTS.md (write it at the repo root, last)

When you finish, write `AGENTS.md` at the repo root. It is the first file teammates and future
agents read, so it must describe the project **as you actually built it**, not as planned:

1. **Project in one paragraph** and the feature table of section 0 with current statuses.
2. **Architecture rules** of section 1, updated with anything you changed and why.
3. **Setup in 5 lines:** `.env`, `make setup` or `make up`, `make train`, open `/lab/resale`.
4. **Where does this go?** new dataset → env variable + `ml/src/fleetsense_ml/data/sources/<name>/`;
   new model family → `tasks/<task>/` (copy the resale skeleton); new algorithm →
   `tasks/<task>/submodels/<name>/` + one registry line; non-ML calculation → `finance/` or
   `optimization/`; new endpoint → `fleetsense_api/routers/<task>.py` under `/api/ai/<task>/`;
   new screen → `frontend/src/features/<feature>/` + `app/lab/<feature>/page.tsx` + one entry in
   `lab/registry.ts`; Spark/Kafka/Airflow → `bigdata/`; agency management → `backend/`.
5. **What was built for Feature 1:** data stats, submodels and their scores, the champion,
   endpoints, screen, design-system components that now exist.
6. **Conventions:** snake_case Python, kebab-case routes, PascalCase React components, configs
   over constants, every prediction returns a range.
7. **Definition of done** for any feature: data checks, submodels compared, champion
   promoted, endpoint with contract tests, Lab screen with all three tabs, AGENTS.md updated.
8. **Open questions and assumptions** (links to `docs/decisions/`).

---

## 9. Done when

- `cp .env.example .env && make setup && make train` downloads MUCars, produces
  `ml/artifacts/resale/runs/<id>/` and `ml/artifacts/resale/champion/`.
- `make api` + `make front` (or `make up`): `/lab/resale` predicts with the real champion,
  draws the value curve with its range, and shows the comparison in the Model card tab.
- Changing `API_BASE_URL` re-targets all front-end calls without code changes.
- Docker images rebuild quickly after a source-only change (dependency layers cached).
- `make test` and `make lint` pass.
- `AGENTS.md` summarizes everything you built.
- Reply to me with: data stats (rows in, rows kept, main removal reasons), the comparison
  table, which submodel won and why, conformal coverage on test, and every assumption written
  in `docs/decisions/`.

Do not: add Spring Boot, auth, Spark or LLM code; invent column meanings; commit data or
model files; build UI components from scratch when shadcn has them; put mock data in the UI;
format numbers inside components.
