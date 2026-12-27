# FleetSense | Team handoff and defence guide

## Start here

Our research question is which vehicles a Moroccan rental agency should buy to maximise projected profitability within its available budget. The central demonstration starts with MAD 800,000 in Casablanca. The system supports the acquisition decision and the operational work that follows it.

Authors: Amine Bouaouda, Mohammed El Amrani and Oussama Ouabbad. Supervisor: Dr. Ibrahim Guelzim. Jury: Dr. Adil Chergui and Dr. Ibrahim Guelzim.

## Get the same version

First checkout:

    git clone --branch feat/role-dashboards https://github.com/MohammedElMO/FleetSense.git
    cd FleetSense

Existing checkout with a clean working tree:

    git fetch origin
    git switch feat/role-dashboards
    git pull --ff-only origin feat/role-dashboards

The private team ZIP contains data/processed/merged. Copy that directory into the checkout before starting the demo. The CSVs contain fleet, market and simulation records. The parquet file supports offline experiments. Use the extracts privately for academic work. Attribution and usage notes are in data/catalog.yaml and docs/decisions. Never share credentials or copy an existing production database.

Start Docker Desktop. For a fresh installation create .env from .env.example and configure ADMIN_EMAIL and ADMIN_PASSWORD. Keep credentials local. The first administrator is created during initial startup. Groq is optional. Use a personally configured key if testing generated answers.

    docker compose -f docker-compose.yml -f docker-compose.rag.yml up -d --build --wait
    docker compose -f docker-compose.yml -f docker-compose.rag.yml ps

For a fresh demo database after startup:

    docker compose --profile demo run --rm --no-deps import-fleet psql -h postgres -U postgres -d fleetsense -v ON_ERROR_STOP=1 -f /demo/expanded.sql

Open http://localhost:3000 and check http://localhost:3000/api/health. Local test mail is available on the configured Mailpit port. Accounts, bookings and uploaded documents are local to the database. Register your own customer and agency. Approve the agency from the administrator dashboard. Test customer verification with Mailpit. Reuse the same Compose files with stop to preserve the demo. See RUN.md for optional services, troubleshooting and controls.

## How the software fits together

The browser uses the Next.js proxy for /api requests. Spring Boot authenticates requests, enforces roles and agency scope, checks prices and dates, and manages PostgreSQL records. FastAPI receives analytical requests under /api/ai. Offline training writes models and metrics. The deployed service loads the selected artifacts from release/models through the Docker snapshot mount. A normal demo requires no training.

- frontend/src/app contains navigation, bookings and damage-review.tsx. frontend/src/features contains scenarios, recommendations and the customer journey.
- backend/src/main/java/com/fleetsense contains business rules. Rentals handles inventory and bookings. RentalFlow handles pickup, return and settlement. Recommendations and Insights provide role-aware decision support.
- backend/src/main/resources/db/migration contains schema migrations. backend/demo contains the import scripts.
- ml/src/fleetsense_api/routers contains prediction and simulation endpoints. ml/src/fleetsense_ml/tasks contains task-specific training and calculations.
- docs/reports holds scientific evidence. docs/decisions records assumptions. release/README.md describes what the application serves.
- Use make test and make lint for Python and frontend checks. The Spring build runs Maven checks. backend/tests/rentals.mjs creates test records and belongs on a disposable QA database. backend/tests/delivery.mjs exercises the staff decision workflow on a seeded local stack.

## Research evidence and seven decision tools

### 1. Resale prediction

137,600 raw records became 87,542 cleaned Moroccan asking prices. MUCars contributes 63,521, Avito 2025 contributes 11,843 and Avito 2026 contributes 12,178. The 2025 collection lacks city information. Mileage bands use midpoints. Cleaning normalises names, applies bounds and removes duplicates. Asking prices may differ from final sale prices.

| Predictor | Test MAE in MAD | Grouped MAE |
|---|---:|---:|
| Median baseline | 28,322 | 79,367 |
| Ridge | 30,214 | 44,770 |
| Random forest | 26,679 | 43,990 |
| LightGBM | 25,815 | 46,072 |
| CatBoost | 26,049 | 36,531 |

LightGBM wins on test MAE. CatBoost deserves attention for unfamiliar vehicle models. The test R² of LightGBM is 0.612 and the nominal 90% conformal interval covers 89.5% of held-out observations. MAE describes average absolute deviation. Coverage describes the fraction falling in the displayed interval. Five-fold comparison and model cards are in docs/reports/feature-1-resale.md.

### 2. Depreciation

Use the same estimator while advancing age and mileage. Demonstrate a 2019 Dacia Sandero, diesel, manual, 6 fiscal HP, Casablanca, 85,000 km, annual driving 30,000 km. The recorded estimates were MAD 94,894 today, 91,744 after one year, 88,145 after two and 82,844 after three. The three-year change was MAD 12,050. Re-running in another calendar year may affect these estimates.

### 3. Rental rates

Turo provides 36,279 US search results representing 30,784 unique vehicles. The split uses 21,548 training, 4,618 calibration and 4,618 test records. CatBoost learns differences between vehicles. Morocco-specific TipCar city references anchor the price level. Check the source label for exact, nearby-year or city-median coverage. US evaluation metrics do not establish accuracy for accepted Moroccan rates.

### 4. Seasonal demand

The UK Civil Aviation Authority passenger index compares six Moroccan destinations. A value of 120 means 20% above the city's reference traffic. Booked days are an agency assumption. The Turin experiment separately examines hourly car-sharing trips.

### 5. Profitability

Cumulative profit equals rental receipts less running costs and the difference between acquisition price and residual value. Count depreciation once. Divide cumulative profit by invested capital to calculate cumulative ROI. HCP indices provide 318,304 historical price-index observations. Agencies supply maintenance estimates. At 300 MAD per day for 240 days, revenue is 72,000. Subtract 15,000 operating costs and 15,000 depreciation for 42,000 profit. On a 150,000 purchase this gives 28% for one year.

### 6. Monte Carlo risk

10,000 draws vary inputs such as booked days, rental rates and unexpected costs. The example median is MAD 36,785 and the central 90% spans 17,991 to 56,925. The worst 5% average 14,461. A zero observed loss frequency depends on the assumed distributions. These draws are hypothetical outcomes.

### 7. Optimisation

SciPy and HiGHS select a combination of candidates under the budget, vehicle count and minimum ROI constraints. The objective combines mean simulated profit with mean profit in each vehicle's worst 5% of scenarios. The historical shortlist contains up to 30 eligible candidates. The optimiser's scope is limited to those candidates.

In Agency → Investment, choose Casablanca, 800,000 MAD, three years, seven vehicles maximum, 15% cumulative ROI minimum and 25% protection. Use 240 booked days per year, 4,000 maintenance, 11,000 fixed costs, zero variable cost and 6,000 unexpected-cost input. Leave make and category unrestricted. Expand the historical market and run the historical optimiser.

| Selected model | MAD |
|---|---:|
| Geely GX3 Pro 2024 | 140,000 |
| Dacia Sandero 2025 | 146,000 |
| Chery Tiggo 2 Pro 2022 | 105,000 |
| Citroën C-Elysée 2022 | 109,000 |
| Volkswagen Caddy 2021 | 155,000 |
| Citroën Berlingo 2020 | 128,000 |
| Total | 783,000 |

17,000 remains. Projected revenue reaches 1,446,799 and cumulative profit 999,161 MAD over three years. Both tested protection levels selected the same portfolio. A reduction of 30 days at a hypothetical rate of 350 MAD removes 10,500 MAD from annual gross revenue per car. This sensitivity is why real utilisation matters.

## What the benchmark proves

The separate benchmark in docs/reports/benchmark_fleet.json uses a 500,000 budget and 30 candidates. Cheapest-first projects 216,949 MAD profit on 426,000 spent. Highest individual ROI projects 252,100 on 433,500 spent. MILP projects 254,219 on 483,000 spent. The optimiser improves absolute profit by 2,119 over ROI-first, which uses less capital. Present these as simulated results under distinct assumptions from the Casablanca case. Future work should compare realised results over identical periods and budgets.

## Application walkthrough

1. Customer searches by city and dates, opens details, checks availability, saves favourites and reviews the price. Feb 10 to Feb 14 at 135 MAD gives four charged days and 540 MAD. The return day is excluded. The customer can request changes or an extension, access a contract, submit documents and review a completed trip.
2. Agency manages cars, pricing, photos, maintenance, calendar, contracts and expenses. Approve a Logan booking at 350 MAD for four days. The rental is 1,400 MAD and the example deposit is 1,000. The simulated payment creates no cash receipt. A 450 MAD expense therefore leaves a balance of minus 450 in the isolated example.
3. Admin approves agencies and manages access. Demonstrate role separation using independent browser profiles. Real customer documents should stay outside demonstrations.
4. For a pickup today, use a confirmed paid booking with start on or before today and return in the future. In Calendar scroll below the calendar, expand Pickup inspection and then AI damage review. Verify mileage, fuel and deposit conditions before recording pickup. Return inspection is available for an active rental.

## AI beyond the investment tools

Copilot retrieves catalogue records with SQL and applies role scope. The optional semantic service uses multilingual MiniLM, 384 dimensions, pgvector and 23 guidance passages. With consent Groq can interpret a question and three preceding questions, then summarise grounded results. Example: Which automatic cars in Casablanca cost less than 400 MAD per day? Set dates before claiming availability. The language model was supplied by a provider. We did not fine-tune it. Personalised suggestions use similarity to the latest completed trip.

The damage detector uses a pretrained ColCar YOLO11m ONNX model locally on CPU. It handles dents, scratches, cracks, shattered glass, broken lamps and flat tyres. Four photo angles use 640-pixel padded inputs. Temporary images generate boxes and scores. The agent reviews the results before adding category markers to notes. Comparing categories for a side cannot identify the exact same scratch. Six public examples included a missed detection and a tyre mistaken for a dent. No automatic charge is justified. See docs/reports/feature-16-damage.md for model source, checksum and installation.

## How to defend the work

The main acceptance run covered 72 Python and 30 frontend tests plus Maven and browser workflows. Two later vision tests exercised bounding boxes and endpoint handling. Avoid claiming complete translation, production-scale load testing or real payment processing. Live Groq was verified on fictional customer questions. Describe incomplete validation explicitly. The next research step is to measure disposal prices, actual days rented and maintenance invoices from Moroccan agencies.

For a 15-minute defence, prioritise the decision question, the data, the seven tools and the budget result. Keep the app demo to 90 seconds. Use the screenshots if a service is unavailable. The following outline gives the team an alternative 14-slide format.

# Team briefing · FleetSense

Read Slide-plan.md first. Build the deck around the Casablanca decision. Use one main figure per slide. The supplied captures come from isolated demo accounts.

## Speaker handoffs
Amine opens with the MAD 800,000 question, names the three Moroccan data sources and explains the architecture. Hand over with “Can we estimate what a car will still be worth after three years?”

Mohammed follows the Sandero through resale, depreciation, pricing, seasonality, operating costs and Monte Carlo risk. Hand over with “How do we choose a whole fleet when several vehicles compete for the same budget?”

Oussama presents the six-vehicle allocation, the separate smaller-budget benchmark, the three user roles, Copilot and damage detection. Close with the need for observed agency outcomes.

## Questions to rehearse
- Is the return guaranteed? Profit is simulated and depends especially on 240 rented days per vehicle per year.
- Did we train the LLM? Groq provides optional generation. FleetSense trained tabular predictors and retrieves scoped evidence. ColCar is a third-party pretrained vision model.
- Are all data Moroccan? The resale listings are Moroccan. The rental model uses US Turo factors and Moroccan city benchmarks. The demand proxy uses UK–Morocco flights.
- How was the system tested? Consult FINAL_TEST_REPORT.md for the Phase 10 run and the vision report for subsequent tests.
- How to demonstrate? Show the investment result first. Open an eligible agency booking in Calendar → Pickup inspection → AI damage review. Use a screenshot if time is short.

## Supporting files
The English thesis covers methods, results, workflows and limitations. AI_FEATURES.md describes the seven decision tools. DEMO_GUIDE.md gives the reproducible scenario. RUN.md explains Docker setup.


﻿# FleetSense · 14-slide presentation plan

15 minutes. Suggested speakers: Amine (1–4), Mohammed (5–8), Oussama (9–14). Rehearse to 13:45 and reserve 1:15 for transitions.

## 1. FleetSense (30 seconds)

**Which cars should a Moroccan rental agency buy with MAD 800,000?**

Amine Bouaouda · Mohammed El Amrani · Oussama Ouabbad
Supervisor · Dr. Ibrahim Guelzim
ENSAM Casablanca · Master’s Programme in Big Data & IoT

Suggested visual: captures/public-accueil.png

## 2. The agency’s investment decision (45 seconds)

**Purchase price is only the first cash flow.**

Compare rental income, operating costs and residual value over the same holding period.
Select a fleet within the agency’s budget and vehicle limit.

Suggested visual: captures/agence-investissement.png

## 3. The Moroccan reference market (60 seconds)

**87,542 cleaned asking-price listings**

MUCars 2024 · 63,521 retained
Avito 2025 · 11,843 retained · city missing
Avito 2026 · 12,178 retained
Agency inventory and simulated listings are labelled separately.

Suggested visual: captures/agence-marche.png

## 4. How FleetSense works (55 seconds)

**One rental platform, three roles and seven decision tools**

Next.js → Spring Boot → PostgreSQL and FastAPI.
Resale and depreciation → rental price and seasonal demand → profitability and risk → budget allocation.
Docker Compose runs the services. Models are trained offline.

Suggested visual: captures/agence-simulations.png

## 5. Predicting a resale price (65 seconds)

**LightGBM achieved a test MAE of MAD 25,815.**

Five methods used the same evaluation split. Median baseline MAE was MAD 28,322.
The nominal 90% interval covered 89.5% of test listings.
CatBoost performed better on grouped validation for unfamiliar models.

Suggested visual: captures/agence-revente.png

## 6. Following one car over time (55 seconds)

**Dacia Sandero · diesel · manual · model year 2019**

At 85,000 km, estimated value is MAD 94,894.
After three years at 30,000 km per year, estimated value is MAD 82,844.
Projected depreciation is MAD 12,050.

Suggested visual: captures/agence-courbe.png

## 7. Estimating rental income (65 seconds)

**Daily rate × booked days drives revenue.**

CatBoost learns vehicle price differences from US Turo data. TipCar city benchmarks anchor estimates in MAD.
UK–Morocco passenger traffic describes seasonal patterns in six cities. Agencies supply the booked-days assumption.

Suggested visual: captures/agence-demande.png

## 8. Profitability and downside risk (65 seconds)

**Cumulative profit = rental revenue − expenses − depreciation.**

HCP price indices inform cost projections.
In an individual 10,000-draw simulation, median profit is MAD 36,785. The central 90% spans MAD 17,991 to 56,925.
Results depend on the chosen inputs.

Suggested visual: captures/agence-risques.png

## 9. The Casablanca portfolio (100 seconds)

**6 vehicles selected · MAD 783,000 invested · MAD 17,000 left**

Three years · 240 rental days per car per year · seven-car limit · 30 candidates.
Geely GX3 Pro, Dacia Sandero, Chery Tiggo 2 Pro, Citroën C-Elysée, Volkswagen Caddy and Citroën Berlingo.
Projected cumulative profit · MAD 999,161.

Suggested visual: captures/agence-allocation.png

## 10. Comparing investment strategies (55 seconds)

**Separate benchmark · MAD 500,000 budget · 30 candidates**

Projected profit by strategy
Lowest purchase price first · MAD 216,949
Highest individual ROI first · MAD 252,100
Optimized portfolio · MAD 254,219
Highest-ROI selection used less capital.

Suggested visual: captures/agence-portefeuille.png

## 11. One booking across three roles (65 seconds)

**Four rental days at MAD 350 produce a MAD 1,400 booking.**

Customer · search, save, check availability and request dates.
Agency · approve, issue the PDF contract, record payment, inspect and track the deposit.
Admin · approve agencies and manage accounts.
The demo payment creates no bank debit.

Suggested visual: captures/agence-contrats.png

## 12. Copilot and personalised suggestions (55 seconds)

**“Which automatic cars in Casablanca cost under MAD 400 per day?”**

SQL applies catalogue filters. MiniLM and pgvector retrieve role-specific guidance. Groq can interpret and summarise with consent.
Similarity to a completed rental supports personalised suggestions.

Suggested visual: captures/client-reponse.png

## 13. Computer vision at pickup and return (65 seconds)

**Staff review six types of possible vehicle damage.**

ColCar YOLO11m runs locally on CPU. Photos from matching sides help compare recorded categories.
In six public test examples, one case was missed and one flat tyre was labelled a dent.
The agent confirms findings and decides any deposit action.

Suggested visual: captures/agence-vision.png

## 14. What the agency can conclude (45 seconds)

**The proposed fleet fits the budget. Realised profit needs field validation.**

The case leaves MAD 17,000 available after purchase.
Collect actual booked days, expenses and disposal prices from partner agencies. Compare realised profit with the baseline strategies under equal budgets.
Questions

Suggested visual: captures/agence-performance.png
