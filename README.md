BismiAllah

# FleetSense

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
its own endpoint and its own Model Lab screen. Read `AGENTS.md` first — it is
the map of the repository.

## Optional local development

For frontend and Python development without Docker or Spring, set
`API_BASE_URL=http://localhost:8000` in `frontend/.env.local` after copying
the examples. For the complete team stack use [RUN.md](RUN.md).

```bash
cp .env.example .env && cp frontend/.env.example frontend/.env.local
make setup          # uv sync (Python) + pnpm install (front end)
make train          # downloads the data if missing, trains all submodels, promotes the champion
make api            # FastAPI on :8000
make front          # Next.js on :3000  ->  open http://localhost:3000/lab/resale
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

`ml/` training + AI API · `frontend/` Next.js Model Lab · `data/` datasets
and source catalog · `bigdata/` Spark/Kafka (placeholder) · `backend/` Spring Boot
and PostgreSQL migrations · `docs/` architecture, checklists, decisions, reports.

## The features

| # | Feature | Status |
|---|---|---|
| 1 | Resale Value Predictor | **ready** — `/lab/resale` |
| 2 | Depreciation Explorer | **ready** — `/lab/depreciation` |
| 3 | Rental Price Estimator | **experimental** — `/lab/rental-price` |
| 4 | Demand Forecaster | **Moroccan travel index and Turin hourly backtest** — `/lab/demand` |
| 5–7 | Profitability, Risk, Optimizer | ready |
| 8–9 | Market Pulse, Monitor | planned |

Run `make demand` to download 48 UK Civil Aviation Authority tables and prepare
the [Moroccan airport seasonality index](docs/reports/feature-4-demand.md).
This feature does not estimate rental occupancy.

Run `make train-turin` for the [hourly car-sharing experiment](docs/reports/feature-4-turin.md).
Open `/lab/demand` and select **Hourly Demand Lab** to replay the held-out
predictions. Keep the matching run directory alongside the Turin champion.
Use **Moroccan Seasonal Demand** to return to the separate travel calendar.

For the [rental experiment](docs/reports/feature-3-rental.md), run `make turo-mad`
and `make train-rental` before starting the API. Retrain older rental champions.
Training reads the TipCar press snapshot (downloaded if missing) and embeds
Moroccan city medians. The estimator applies Turo vehicle factors to these
benchmarks. Moroccan prediction accuracy remains unverified.
