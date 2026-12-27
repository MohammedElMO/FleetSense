# Run FleetSense locally

See [DEMO_GUIDE.md](DEMO_GUIDE.md) for the French walkthrough and [FINAL_TEST_REPORT.md](FINAL_TEST_REPORT.md) for validation results.

This checkout includes the rental workspace and seven AI features with packaged models. Docker supplies Python, Java, PostgreSQL and Node.js.

## Delivery

For today’s presentation on the existing computer, keep the current private .env file. Start Docker Desktop and run the following in the project directory.

```powershell
docker compose -f docker-compose.yml -f docker-compose.rag.yml up -d --no-build --wait
docker compose -f docker-compose.yml -f docker-compose.rag.yml ps
```

Open [FleetSense](http://localhost:3000). To stop without removing data use `docker compose -f docker-compose.yml -f docker-compose.rag.yml stop`. Never delete volumes during rehearsal. If the optional services cannot start, use `docker compose up -d --no-build --wait` for the base application.

### On a teammate’s computer

1. Use the extracted FleetSense folder from the private ZIP. The branch by itself does not contain all release changes or demo extracts. Skip the Git checkout steps below. For a separate database on a machine already running FleetSense, first stop the existing stack and use a different Compose project name consistently.
2. Start Docker Desktop. Copy .env.example to .env only for a new installation. Uncomment ADMIN_EMAIL and ADMIN_PASSWORD, entering a new address and a unique 16–72 character password. The private Groq key is optional. Do not reuse an exposed key.
3. Build with the first command below. With limited RAM, omit the second -f option and its file to use the five-service version. Internet is needed on first build. A cached model download can take a few minutes.
4. On an empty **local demo** database, load the three included CSVs with the second command. Skip this on the presentation machine which is already populated. The script imports historical listings and simulated rentals, never the original accounts or private customer data.

```powershell
docker compose -f docker-compose.yml -f docker-compose.rag.yml up -d --build --wait
docker compose --profile demo run --rm --no-deps import-fleet psql -h postgres -U postgres -d fleetsense -v ON_ERROR_STOP=1 -f /demo/expanded.sql
```

5. Create an agency through registration and approve it from the admin account. Create a customer and use the verification message in [Mailpit](http://localhost:8025). Add a bookable car to the new agency. The sample fleet belongs to demo agencies, so use the new agency’s own car to demonstrate booking approval. See [DEMO_GUIDE.md](DEMO_GUIDE.md).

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
2. Sign in as the agency, add a vehicle with a daily MAD rate and open [Simulations](http://localhost:3000/?scenario=resale). Only administrators and approved agencies can access the AI gateway.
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
| [1. Resale](http://localhost:3000/?scenario=resale) | Select a vehicle and estimate its value. |
| [2. Depreciation](http://localhost:3000/?scenario=depreciation) | Compare projected values across mileage scenarios. |
| [3. Rental pricing](http://localhost:3000/?scenario=rental-price) | Choose a vehicle and city to see the daily rate. |
| [4. Demand](http://localhost:3000/?scenario=demand) | Explore the Moroccan travel calendar and Turin replay. |
| [5. Profitability](http://localhost:3000/?scenario=profitability) | Check that the default example shows 42,000 MAD annual profit and 28% ROI. |
| [6. Risk](http://localhost:3000/?scenario=risk) | Enable a stress test and watch the profit distribution change. |
| [7. Fleet Optimizer](http://localhost:3000/?scenario=optimizer) | Set a budget, review candidate rates and adjust downside protection. |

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
- Admin accounts open the platform overview. Use Agencies to approve or rename agencies and Users to disable or restore verified non-admin accounts. Disable revokes active sessions. Health checks are internal to Docker.
- Customer accounts open Browse. Expand More filters to narrow the catalog and Vehicle details to see specifications. Choose dates to reserve. Reviews accept one rating per completed rental. Profile updates the display name.
- Financials aggregates by Morocco calendar month. Booking value sums confirmed, active and completed quotes by pickup month. Revenue includes recorded cash and bank transfers by transaction creation month. Refunded payments and simulations are excluded. Expenses come from vehicle expense records. Record expenses under Expenses.

## Vehicle intelligence and investment decisions

Agency and admin accounts have four additional views.

- **Expenses** records an operating expense for one car. Select the vehicle, category, date and amount. Remove an incorrect entry and record the correction. Financials groups costs by month. Linked maintenance records cannot be removed from this screen.
- **Intelligence** opens from Fleet → AI Analysis or the sidebar. It loads the registered vehicle, projects its resale value over five years and runs a one-year simulation at the listed rental rate. Enter fiscal horsepower in Edit to override the default 6 CV. If purchase price is missing, estimated current market value is the ROI denominator. Missing model coverage may leave a forecast unavailable. A city median is a general reference only.
- **Compare** shows up to five vehicles with the same forecast assumptions. The trailing 12 months of paid receipts and recorded expenses appear separately. A zero balance may mean missing records. Simulated payments and deposits do not count as operating receipts. The forecast does not assume that a partial expense history represents a full year.
- **Investment Advisor** selects purchases from the extended catalog or the historical shortlist of up to 30 candidates, independent of existing inventory. Select a supported city and one to five years. Review assumed rates, annual booked days, costs, vehicle limits and value losses before using the output. The minimum ROI, expected profit and risk statistics cover the entire period. Operating costs exclude depreciation. Residual value subtracts repeated annual losses capped at purchase price. This is a simulation without financing, tax on profit, discounting or a live inventory feed.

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
5. **Investment Advisor** uses 75 options per city derived from 87,542 Moroccan listings. Simulations retains the original 30 for reproducibility. Estimates without a model match use a city median. Neither catalog adds cars to your agency.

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

### Recommendation assistant

For Groq, put GROQ_API_KEY in the root .env and run `docker compose up -d --build backend frontend`. Only Spring Boot needs the key. Default GROQ_MODEL is openai/gpt-oss-20b. The assistant sends the typed request to Groq, so avoid personal information. Keep keys private and rotate exposed keys. On failure use manual filters.

For local operation leave GROQ_API_KEY empty. On the Docker Desktop host, start Ollama and run `ollama pull qwen2.5:1.5b`. The backend defaults to http://host.docker.internal:11434 and model qwen2.5:1.5b. For a different local installation set OLLAMA_URL and OLLAMA_MODEL in the root .env before starting Compose. Keep the model endpoint on a trusted network. The manual search and optimizer work independently of Ollama.

- Sign in as a customer and choose dates. Under Nos voitures enter “À Rabat, automatique pour 5 personnes, 400 MAD par jour”. Read the applied filters before booking. A new request replaces the assistant filters. Dates remain manual.
- As an approved agency or administrator open Investissement. Try “Investir 800 000 MAD à Casablanca sur 3 ans”. Review the recognized constraints. The optimizer uses its existing 75-option catalog.
- Open Marché automobile under the assistant. Search historical listings and compare up to three. Try Renault Clio from 2020. The purchase ceiling follows the investment budget. The comparison estimates cumulative profit using the selected rental city, horizon, days and costs. Mileage, fiscal power and doors use visible assumptions. Availability of listed vehicles is unknown.
- For a new demo database use the Phase 5 import. For a previously seeded built-in database grant the application read access once with the following commands.

```sh
docker compose exec -T postgres psql -U postgres -d fleetsense -c "GRANT USAGE ON SCHEMA demo TO fleetsense"
docker compose exec -T postgres psql -U postgres -d fleetsense -c "GRANT SELECT ON demo.market TO fleetsense"
```

### Compare recommended historical alternatives

Sign in as an approved agency or administrator. In Investissement try “Investir 800 000 MAD à Casablanca sur 3 ans”. Check the plan, expand Marché automobile and click Recommander jusqu’à 3 modèles. Optional filters include model, year, mileage, fuel and transmission. The purchase cap applies separately to each alternative. The rental city affects forecasts only. Category and seat count are unavailable for historical screening. To return to raw listings choose Comparaison manuelle.

If the provider is down, type filters manually. The shortlist still runs without highlights. It requires the demo.market import. Asking prices and simulated returns do not establish availability or actual profits.

### Extended simulation (optional, local academic demo)
1. Start the stack with `make up` and ensure the cleaned merged parquet and the existing rental champion are present per the data setup above. Use `make data` if the merged file is missing. Keep this historical snapshot and user data private.
2. Run `make simulation` at the repository root. It runs showroom-data, simulation-data, the original sample and the expanded import. Allow time for offline pricing. The fixed snapshot expects 87,542 listings. If counts or historical values differ, review the data before importing. The import preserves existing records, pricing edits and reservations. It does not refresh existing simulations. On a shared database back up first. For the original small setup use `make showroom` on a fresh database.
3. Run `make simulation-check` for the Python optimizer tests and focused lint checks. Use `make test-web` and `make lint-web` for the web client. Backend Maven tests run when rebuilding the backend image.
4. Open http://localhost:3000. Choose a city and dates, filter and sort results, compare up to three cars across pages and sign in to request a booking. The live search uses /api/public/catalog. The original /api/public/vehicles endpoint returns the original inventory only.
5. As admin open Vue générale to inspect rates by city. Parc automobile → Explorer les simulations opens the paged extension. Agency accounts see only their own inventory. Admin handles demo branches. Simulated records use synthetic plates and doors/seats defaults. Images are illustrative. Categories can be unknown.
6. Under Investissement choose a city, budget, duration, annual days, costs, ROI and risk limits. Expand Marché automobile, adjust make/model, fuel, transmission, year and mileage, then choose Optimiser la flotte historique. This workflow is separate from the 75-option editable scenario. It selects at most one unit per shortlisted ad, based on historical asking prices. The assistant is optional.

### Customer booking experience

After rebuilding with `make up`, open http://localhost:3000. Choose FR, EN or العربية. The selected language persists on the same browser; Arabic uses right-to-left layout. Staff tools and existing generated contracts retain their existing languages.

- Click a car to open its shareable /cars/<vehicle-id> page. Gallery thumbnails use the uploaded vehicle photos. A listing without uploads shows the labeled representative image.
- Select a pickup and exclusive return date (1–365 days). Crossed days cannot start a booking. The first blocked day can be a return date. Sign in, review the rate, confirm the dates, then submit for agency approval.
- As a customer save a car using the heart and open Favorites in the catalog header. Favorites span all cities. After a completed rental, the catalog can show three suggestions for the current city and dates.
- In My reservations edit a future pending request, propose changes to an unpaid future confirmed reservation or request a separate extension. The agency can accept or refuse proposals in the calendar. The original reservation stays in effect until acceptance. A new extension requires independent approval and payment.
- Under Parc automobile → Point de retrait sur la carte, agency staff can publish a latitude and longitude for their own branches. Admin staff can manage all branches. Vehicle pages display an on-demand OpenStreetMap view. City-only references are approximate; exact pins require agency coordinates. Maps require internet.
- Run `make test-web` and `make lint-web` for the frontend. API integration checks in backend/tests/rentals.mjs require a disposable Compose stack, Mailpit, TEST_URL, TEST_MAIL, ADMIN_EMAIL and ADMIN_PASSWORD. They create temporary test accounts and bookings.

### Role dashboards and Copilot
Sign in as an agency or administrator. Open **Simulations** for seven calculators, **Analyse IA** for saved vehicles, **Performance du parc** for active fleet figures, and **Investissement** for plans. In the historical market section, run optimization and choose Print → Save as PDF. Annual booked days remain an assumption. Supervision and /lab were retired. Monitoring endpoints remain for containers.

Copilot appears on staff overview, performance and investment pages and in the signed-in customer catalog. Open the disclosure, select a question or write your own and press Ask. Select city, dates and filters in the customer catalog first. Staff can enter a per-listing budget for historical screening. Follow up in Investment to optimize the total budget. The separate vehicle search assistant continues to extract free-text criteria.

Default startup supports keyword retrieval with SQL. For CPU multilingual semantic search use `make up-rag` or `docker compose -f docker-compose.yml -f docker-compose.rag.yml up -d --build`. The first launch downloads multilingual MiniLM weights. Wait for the embeddings service to report Ready. Responses show MiniLM when vector retrieval succeeds. The optional summary checkbox sends only the question and curated passages to the configured provider. Never enter identifying details. Check generated summaries against the source. Use `make stop-rag` to return to keyword mode or `docker compose -f docker-compose.yml -f docker-compose.rag.yml stop` to stop everything. Keep database volumes.

### Conversational Groq mode
Supply GROQ_API_KEY to Spring Boot only and run make up-rag. Open FleetSense Copilot in the signed-in catalog or staff overview. Select Enable Groq before typing a request. This sends the question and up to three previous opted-in questions for interpretation. Avoid private details. Ask for an automatic car in Casablanca under 400 MAD, then give pickup and return dates. Check the applied filters before selecting a car. Use New conversation to clear context. Staff can ask for an investment simulation with the city, budget in MAD and one to five years. A local fallback label means the Groq step was unavailable. The original free-text filter assistant is separate.

### Optional damage review

See [model setup and inspection steps](docs/reports/feature-16-damage.md). The CPU detector requires the pinned ColCar ONNX file under release/models/damage/champion. Rebuild frontend and ml-api after updating from the Phase 10 archive.
