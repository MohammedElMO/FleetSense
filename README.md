# FleetSense

**FleetSense** helps Moroccan rental agencies compare purchases, forecast resale and estimate risk within a fixed budget. It also supports customer bookings and agency operations.

## Presentation and handoff

- [Professor demonstration](DEMO_GUIDE.md) · [AI methods and limitations](AI_FEATURES.md) · [Verification report](FINAL_TEST_REPORT.md)
- Use the private delivery archive for the presentation. It includes the uncommitted local release and offline demo tables. Never publish the research extracts or share a private .env file.
- [Start the project](RUN.md#delivery) from the extracted project root. The default stack supports local search. Use the RAG overlay for vector retrieval and opt into Groq for conversational understanding.

## Rental workspace and seven AI features

**[How to run FleetSense](RUN.md)** covers installation, startup, testing all seven features and troubleshooting.

Configure the first administrator in [the setup guide](RUN.md) and run
`docker compose up -d --build --wait` with Compose 2.24.4 or newer.
Open [FleetSense](http://localhost:3000). The demo includes trained models.
The [release notes](release/README.md) list the seven features, bundled data,
training results, source licenses and instructions for rebuilding locally.
The older development notes below describe individual services.

**Which vehicles should a Moroccan car-rental agency buy, within a budget, to
maximize profit?** FleetSense answers it as a chain of AI features, each with
a staff dashboard workflow. Read `AGENTS.md` first — it is
the map of the repository.

## Optional local development

Individual services can be developed separately. Dashboard login requires Spring Boot and PostgreSQL. Configure API_BASE_URL for Spring Boot when running Next.js outside Compose. For the complete team stack use [RUN.md](RUN.md).

```bash
cp .env.example .env && cp frontend/.env.example frontend/.env.local
make setup          # uv sync (Python) + pnpm install (front end)
make train          # downloads the data if missing, trains all submodels, promotes the champion
make api            # FastAPI on :8000
make front          # Next.js on :3000  ->  open http://localhost:3000/?scenario=resale
```

For the full stack use `docker compose up -d --build --wait`. The browser reaches
Spring Boot through Next.js. See [PostgreSQL and deployment](backend/README.md).

| Command | Does |
|---|---|
| `make data` | download all car sources if missing → clean → merged Parquet |
| `make train` | train every submodel, compare, promote the champion (`SUBMODELS=`, `TRIALS=`) |
| `make promote RUN=<id> SUBMODEL=<name>` | choose the champion by hand |
| `make gen-api` | regenerate the typed front-end client from the API's OpenAPI |
| `make test` / `make lint` | pytest + vitest / ruff + mypy + eslint + tsc |
| `make up` / `make down` | full stack in Docker |

Requirements: [uv](https://docs.astral.sh/uv/) and [pnpm](https://pnpm.io/)
(or only Docker). Python and Node versions are pinned (`ml/.python-version`,
package manager lockfiles).

## Repository layout

`ml/` training + AI API · `frontend/` Next.js role dashboards · `data/` datasets
and source catalog · `bigdata/` Spark/Kafka (placeholder) · `backend/` Spring Boot
and PostgreSQL migrations · `docs/` architecture, checklists, decisions, reports.

## The features

| # | Feature | Status |
|---|---|---|
| 1 | Resale Value Predictor | **ready** — `/?scenario=resale` |
| 2 | Depreciation Explorer | **ready** — `/?scenario=depreciation` |
| 3 | Rental Price Estimator | **experimental** — `/?scenario=rental-price` |
| 4 | Demand Forecaster | **Moroccan travel index and Turin hourly backtest** — `/?scenario=demand` |
| 5–7 | Profitability, Risk, Optimizer | ready |
| Copilot | Role-scoped guidance and structured queries | Local fallback and optional Groq interpretation |

Run `make demand` to download 48 UK Civil Aviation Authority tables and prepare
the [Moroccan airport seasonality index](docs/reports/feature-4-demand.md).
This feature does not estimate rental occupancy.

Run `make train-turin` for the [hourly car-sharing experiment](docs/reports/feature-4-turin.md).
Open `/?scenario=demand` and select **Turin historical replay** to replay the held-out
predictions. Keep the matching run directory alongside the Turin champion.
Use **Moroccan Seasonal Demand** to return to the separate travel calendar.

For the [rental experiment](docs/reports/feature-3-rental.md), run `make turo-mad`
and `make train-rental` before starting the API. Retrain older rental champions.
Training reads the TipCar press snapshot (downloaded if missing) and embeds
Moroccan city medians. The estimator applies Turo vehicle factors to these
benchmarks. Moroccan prediction accuracy remains unverified.
