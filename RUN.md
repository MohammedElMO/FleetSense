# Run FleetSense locally

This checkout includes the rental workspace and seven AI features with packaged models. Docker supplies Python, Java, PostgreSQL and Node.js.

## 1. Check prerequisites

Install Git and Docker Desktop with Docker Compose 2.24 or newer. On Linux, Docker Engine with the Compose plugin also works. Start Docker and open PowerShell or a terminal. Check that these commands succeed.

```sh
git --version
docker info
docker compose version
```

The first build needs internet access. Keep ports 3000, 8080, 8025 and 8000 available.
PostgreSQL 16 runs on the internal Docker network. An existing server on port
5432 can keep running. See [database configuration](backend/README.md) for
external PostgreSQL, migrations, backups and deployment.

## 2. Get the project

For a **new checkout**, run the following commands from the folder where you keep projects.

```sh
git clone --branch feat/auth-security https://github.com/MohammedElMO/FleetSense.git
cd FleetSense
```

For an **existing clone**, open the repository folder and save any local edits before switching branches.

```sh
git fetch origin
git switch feat/auth-security
git pull --ff-only
```

## 3. Start the app

Before first startup, add `ADMIN_EMAIL` and `ADMIN_PASSWORD` to the private root `.env` file beside `docker-compose.yml`. Use a fresh email and a unique random password of 16–72 ASCII characters. Never commit this file. These values create the first administrator only. Changing them later does not reset credentials. Save them securely. You can remove the two settings after bootstrap.

```sh
docker compose up -d --build --wait
docker compose ps
```

Check all five services with `docker compose ps`. Open [Spring Boot and database health](http://localhost:3000/api/health) and look for `UP`. The services are `postgres`, `ml-api`, `backend`, `mailpit` and `frontend`.

**Open [FleetSense](http://localhost:3000)** and try the following workflow.

1. Register an agency with its city. Sign in as the administrator and approve the agency.
2. Sign in as the agency, add a vehicle with a daily MAD rate and open [AI Intelligence](http://localhost:3000/lab). Only administrators and approved agencies can access the AI gateway.
3. Register a customer. Copy the code from [Mailpit](http://localhost:8025) into Verify email within 24 hours. This local test inbox captures all outgoing mail.
4. Sign in as the customer and choose pickup and return dates. Reserve the vehicle and check My reservations. Customers can cancel before the pickup day.
5. The agency can also reserve for a verified customer using their email. Check out a confirmed rental during its rental period and mark it returned. Archiving a vehicle preserves its history and requires no outstanding future or current bookings.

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

## Vehicle photos

After saving a vehicle, select **Add photo** on its card. Add up to six photos, one at a time. Each JPEG or PNG can be up to 5 MiB and 20 megapixels. FleetSense stores resized JPEGs in PostgreSQL. Select a thumbnail before replacing or removing that photo. Archiving a car hides its photos from customers. Use photos you have permission to publish and avoid visible personal details.

## Agency inventory

- Choose a brand and model from the Moroccan resale catalog. Select fuel, transmission and category. Enter seats and doors. Purchase cost and date are optional and hidden from customers. Older vehicles need these required details when edited.
- Use the ordinary plate pattern 45821-ب-6. The form allows a Latin letter for keyboard convenience. It checks the structure only. It does not verify issuance, special plates or regional codes.
- Try a 2017 automatic Toyota Corolla in Casablanca to test **Apply AI rate**. Exact matching uses brand, model, model year and transmission. The model uses its own historical vehicle class. Newer cars such as a 2024 Logan get a labeled city median where available. Choose a comparison city if needed. The agency always controls the final rate.
- Clear the date filter to see all vehicles. A booking in its pickup period is Reserved until checkout, then Rented until marked returned. Start maintenance blocks bookings until End maintenance. Resolve outstanding bookings before starting maintenance or archiving. Restore an archived vehicle to list it again.
