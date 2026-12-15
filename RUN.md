# Run FleetSense locally

This guide covers the seven features in this checkout. The demo includes trained models, the optimizer shortlist and forecasts. You can run it without a local Python or Node.js installation, an `.env` file, dataset imports or model training.

## 1. Check prerequisites

Install Git and Docker Desktop with Docker Compose 2.24 or newer. On Linux, Docker Engine with the Compose plugin also works. Start Docker and open PowerShell or a terminal. Check that these commands succeed.

```sh
git --version
docker info
docker compose version
```

The first build needs internet access. Keep ports 3000, 8080 and 8000 available.
PostgreSQL 16 runs on the internal Docker network. An existing server on port
5432 can keep running. See [database configuration](backend/README.md) for
external PostgreSQL, migrations, backups and deployment.

## 2. Get the project

For a **new checkout**, run the following commands from the folder where you keep projects.

```sh
git clone --branch feat/backend-postgresql https://github.com/MohammedElMO/FleetSense.git
cd FleetSense
```

For an **existing clone**, open the repository folder and save any local edits before switching branches.

```sh
git fetch origin
git switch feat/backend-postgresql
git pull --ff-only
```

## 3. Start the app

Run these commands in the folder containing `docker-compose.yml`.

```sh
docker compose up -d --build --wait
docker compose ps
```

Check all four services with `docker compose ps`. Open [Spring Boot and database health](http://localhost:3000/api/health) and look for `UP`. The services are `postgres`, `ml-api`, `backend` and `frontend`.

**Open [FleetSense](http://localhost:3000/lab)** in your browser. To check the connection to the Python service, open [API health](http://localhost:3000/api/ai/health).

| Feature | What to try |
| --- | --- |
| [1. Resale](http://localhost:3000/lab/resale) | Select a vehicle and estimate its value. |
| [2. Depreciation](http://localhost:3000/lab/depreciation) | Compare projected values across mileage scenarios. |
| [3. Rental pricing](http://localhost:3000/lab/rental-price) | Choose a vehicle and city to see the daily rate. |
| [4. Demand](http://localhost:3000/lab/demand) | Explore the Moroccan travel calendar and Turin replay. |
| [5. Profitability](http://localhost:3000/lab/profitability) | Check that the default example shows 42,000 MAD annual profit and 28% ROI. |
| [6. Risk](http://localhost:3000/lab/risk) | Enable a stress test and watch the profit distribution change. |
| [7. Fleet Optimizer](http://localhost:3000/lab/optimizer) | Set a budget, review candidate rates and adjust downside protection. |

## 4. Stop, restart and update

To stop the services, run `docker compose down`. The bundled files remain in your checkout.

To start again, run `docker compose up -d --wait`.

To get the latest changes on this branch and rebuild, run the following commands.

```sh
git pull --ff-only
docker compose up -d --build --wait
```

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Docker cannot connect to the daemon | Start Docker Desktop and wait until `docker info` succeeds. |
| No configuration file found | Open the FleetSense folder containing `docker-compose.yml`. |
| Port already allocated | Stop the other application using port 3000 or 8000, then retry. |
| Build fails while fetching dependencies or fonts | Check your connection and retry the build command. |
| A page loads but predictions fail | Check the logs below. Confirm the branch with `git branch --show-current` and check that `release/models` exists. Local champion directories take precedence over bundled models. |

```sh
docker compose logs --tail=80 postgres ml-api backend frontend
```

See the [release notes](release/README.md) for dataset sources, evaluation reports and optional retraining instructions.
