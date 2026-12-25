# Run FleetSense locally

For the French presentation brief, experiment results and live walkthrough, see [context_ppt.md](context_ppt.md).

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
git clone --branch feat/role-dashboards https://github.com/MohammedElMO/FleetSense.git
cd FleetSense
```

For an **existing clone**, open the repository folder and save any local edits before switching branches.

```sh
git fetch origin
git switch feat/role-dashboards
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
4. As the customer, select pickup and return dates, then request a booking. Pending requests hold the dates. Choose today as pickup to test the whole workflow immediately.
5. As the agency, open Calendar. Reject the request to release the dates, or enter a refundable deposit and approve. Staff-created bookings for verified customers are confirmed directly with zero deposit. Approvals generate an unsigned demonstration PDF. Older or staff-created bookings generate one on first download or payment.
6. Open Reservations as the customer. Download the agreement and click **Pay · Demo** to simulate a full payment. No card, payment provider or money transfer is involved. Alternatively, staff can record cash or bank transfers already received outside the app. Only one payment is accepted. Customers can cancel pending requests and future unpaid or simulated bookings. For recorded real payments the agency must confirm an external refund before cancellation.
7. In Calendar, open Pickup inspection during the rental period after payment. Enter mileage, fuel percentage and vehicle condition, and confirm any deposit received. Check out the car. At return, enter the final inspection and any deposit deduction with its reason. Confirm the external refund of the balance. No deposit funds move through FleetSense.

### Test identity documents

Use fictional images only. After approval, the customer can optionally upload, replace or remove one JPEG or PNG each for CIN and driving licence (5 MiB and 20 megapixels maximum). Only the customer and the assigned agency can retrieve them. Downloaded copies remain on the recipient's device. Administrators have no document endpoint access. Pickup or cancellation removes the current database copies. An hourly cleanup removes expired files and uploads older than 30 days.

The backend re-encodes images and encrypts each with AES-GCM. A local Docker volume named `document_keys` stores the key separately from PostgreSQL. Keep it private and back it up separately if needed. Losing it makes retained uploads unreadable. Production use requires HTTPS, secure cookies, managed keys, access auditing and a retention policy covering backups. The PDF template is unsigned and requires review before business use.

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

## Role dashboards

- Agency accounts open **Overview**. Occupancy is the share of listed vehicles checked out right now. The denominator includes maintenance and excludes archived vehicles. Open Fleet to add a car, manage maintenance or reserve on behalf of a customer. The Calendar tab contains checkout and return controls. Select a day to include rentals and scheduled returns. The Maintenance tab lists service periods.
- Admin accounts open the platform overview. Use Agencies to approve or rename agencies and Users to disable or restore verified non-admin accounts. Disable revokes active sessions. Monitoring checks reachability of the Spring health endpoint and AI gateway every 30 seconds while open.
- Customer accounts open Browse. Expand More filters to narrow the catalog and Vehicle details to see specifications. Choose dates to reserve. Reviews accept one rating per completed rental. Profile updates the display name.
- Financials aggregates by Morocco calendar month. Booking value sums confirmed, active and completed quotes by pickup month. Revenue includes recorded cash and bank transfers by transaction creation month. Refunded payments and simulations are excluded. Expenses come from vehicle expense records. The app does not yet create expense entries.

## Vehicle intelligence and investment decisions

Agency and admin accounts have four additional views.

- **Expenses** records an operating expense for one car. Select the vehicle, category, date and amount. Remove an incorrect entry and record the correction. Financials groups costs by month. Linked maintenance records cannot be removed from this screen.
- **Intelligence** opens from Fleet → AI Analysis or the sidebar. It loads the registered vehicle, projects its resale value over five years and runs a one-year simulation at the listed rental rate. Enter fiscal horsepower in Edit to override the default 6 CV. If purchase price is missing, estimated current market value is the ROI denominator. Missing model coverage may leave a forecast unavailable. A city median is a general reference only.
- **Compare** shows up to five vehicles with the same forecast assumptions. The trailing 12 months of paid receipts and recorded expenses appear separately. A zero balance may mean missing records. Simulated payments and deposits do not count as operating receipts. The forecast does not assume that a partial expense history represents a full year.
- **Investment Advisor** selects purchases from the 30 historical configurations, independent of existing inventory. Select a supported city and one to five years. Review assumed rates, annual booked days, costs, vehicle limits and value losses before using the output. The minimum ROI, expected profit and risk statistics cover the entire period. Operating costs exclude depreciation. Residual value subtracts repeated annual losses capped at purchase price. This is a simulation without financing, tax on profit, discounting or a live inventory feed.

## Vehicle photos

After saving a vehicle, select **Add photo** on its card. Add up to six photos, one at a time. Each JPEG or PNG can be up to 5 MiB and 20 megapixels. FleetSense stores resized JPEGs in PostgreSQL. Select a thumbnail before replacing or removing that photo. Archiving a car hides its photos from customers. Use photos you have permission to publish and avoid visible personal details.

## Agency inventory

- Choose a brand and model from the Moroccan resale catalog. Select fuel, transmission and category. Enter seats and doors. Purchase cost and date are optional and hidden from customers. Older vehicles need these required details when edited.
- Use the ordinary plate pattern 45821-ب-6. The form allows a Latin letter for keyboard convenience. It checks the structure only. It does not verify issuance, special plates or regional codes.
- Try a 2017 automatic Toyota Corolla in Casablanca to test **Apply AI rate**. Exact matching uses brand, model, model year and transmission. The model uses its own historical vehicle class. Newer cars such as a 2024 Logan get a labeled city median where available. Choose a comparison city if needed. The agency always controls the final rate.
- Clear the date filter to see all vehicles. A booking in its pickup period is Reserved until checkout, then Rented until marked returned. Start maintenance blocks bookings until End maintenance. Resolve outstanding bookings before starting maintenance or archiving. Restore an archived vehicle to list it again.

### Phase 4.1 · Agency planning

Run `docker compose up -d --build --wait` from the repository root. Open http://localhost:3000 and sign in as an approved agency or administrator. No additional dataset import is needed.

1. Open **Outlook**. Administrators can select an agency. Only active cars contribute. Select a month to compare booked days against capacity after maintenance and calendar blocks.
2. Seasonal demand comes from UK air routes to Morocco. The index averages 100. Cities without a reliable seasonal signal use a multiplier of one. Each car uses completed rental days divided by elapsed days since its first observed trip within the last year. With fewer than three completed trips or 90 observed days, set the fallback occupancy slider. The estimate cannot fall below booked days.
3. **Apply rate** asks for confirmation. It changes the base rate for all future quotes. Existing reservations keep their agreed price. Half of the seasonal deviation plus 30% of booking share above expected occupancy adjusts the matched AI price or the price when Outlook opened, capped at ±20%. Reopening Outlook resets the listed reference.
4. **Profitability and replacement** shows the last 12 months of receipts and expenses. Record costs under Expenses. With enough trips, receipts, costs and a valuation, a negative balance after forecast depreciation flags a replacement review. Check incomplete years and missing costs before deciding. The simulation is a separate scenario.
5. **Investment Advisor** uses 75 options per city derived from 87,542 Moroccan listings. The lab retains the original 30 for reproducibility. Estimates without a model match use a city median. Neither catalog adds cars to your agency.

Run `node --test frontend/tests/outlook.test.mjs` with Node 24 to check month boundaries, maintenance, historical occupancy and price adjustments.

### Phase 5 · Presentation

1. Run `make up` and open http://localhost:3000. Anonymous visitors can browse inventory, filter by city and dates and inspect a vehicle. Booking requires a verified customer. The selected car and dates survive sign-in via query parameters. The server checks availability and rate again on submission.
2. Optional local demo only. Use the built-in PostgreSQL 16 service and the existing processed Moroccan parquet plus the bundled rental champion under release/models. If needed, first run `make data`. Build the trainer with `docker compose build trainer`. Run `make showroom` once. Normal restarts only need `make up`.
3. Windows without GNU Make can run the same two import steps from the repository root in PowerShell after the stack is healthy.

```powershell
docker compose run --rm --no-deps -v "${PWD}/ml/src:/app/src:ro" -v "${PWD}/release/models:/app/snapshot:ro" -e FLEETSENSE_SNAPSHOT=/app/snapshot -e PYTHONPATH=/app/src --entrypoint python trainer -m fleetsense_ml.data.showroom
docker compose --profile demo run --rm import-fleet
```

Use only the original 87,542-row snapshot. The importer expects that fixed dataset and 120 distinct sample rows. Keep source order unchanged for repeatable IDs. The local demo schema stores market asking prices and links to the demo sample. Registration, seats, doors, agency allocation and initial prices are demonstration assumptions. The six FleetSense Démo agencies have no login credentials. Manage their requests via the admin calendar. Real agencies continue to manage their own vehicles. Use fictional documents only.

Show Casablanca, switch to Rabat, select future dates and a car, then sign in and submit the request. Use Mes réservations to check pending status. Sign in separately as administrator to approve it. Visit Perspectives and Investissement for the AI demonstration. Market rows are private research inputs. The optimizer still evaluates the curated 75 options per supported city. Unsupported rental benchmark cities use Casablanca for the initial demonstration rate. No payment is charged in demo mode.
