# FleetSense engineering and model results | 14 December 2026

**Branch** `feat/depreciation-explorer` · **Dashboard** [Local Model Lab](http://localhost:3000/lab) · **Scope** Features 2–4 and the Turin research experiment

**Integration update.** After the initial report, we added **Hourly Demand Lab**
to [Demand Forecaster](http://localhost:3000/lab/demand). Training still runs
offline. The dashboard uses `GET /api/ai/demand/hourly` to replay all 337
held-out hours and compare three models with weekly persistence. The Moroccan
index remains independent. See the [updated Turin report](feature-4-turin.md).

## 1. What changed today

The team can now compare vehicle depreciation, simulate rental revenue using Moroccan city prices and explore seasonal passenger traffic in six Moroccan cities from one dashboard. We also trained three models to forecast car-sharing trips in Turin. That experiment runs offline.

| Decision for a rental agency | What FleetSense provides | Main limitation |
|---|---|---|
| Which vehicle loses less value? | [Depreciation Explorer](http://localhost:3000/lab/depreciation) compares up to three vehicles over 1–10 years. | Future values assume today's market relationships continue. |
| What might a vehicle rent for? | [Rental Price Estimator](http://localhost:3000/lab/rental-price) combines a vehicle price factor with a Moroccan city median. | We have no Moroccan booking-level test set. |
| When does travel activity peak? | [Demand Forecaster](http://localhost:3000/lab/demand) shows a 2027 calendar based on UK air routes. | The index measures a single travel market. |
| Can recent trip counts help forecast the next hour? | The [Turin experiment](feature-4-turin.md) reduced hourly error by **40.1%** against weekly persistence. | The test covers two weeks of Italian car sharing. |

**Occupancy remains a user assumption.** Neither the airport index nor the Turin model supplies a Moroccan rental occupancy rate. The simulator reports gross revenue before costs.

## 2. Starting point and datasets

Mohammed's [Resale Value Predictor](feature-1-resale.md) was the starting point. It already generated resale curves by increasing age and mileage. Today's work reused that capability. The table separates original observations from the smaller number of examples that some models actually used.

| Source | Records inspected or available | Use and decision |
|---|---:|---|
| [MUCars 2024](https://data.mendeley.com/datasets/vjrbcb2rrt/2), [Avito 2025](https://github.com/Rhaoufalkhadija/CarPriceMA), [Avito 2026](https://github.com/Piktoss/UsedCarsPricePredection-morocco) | 63,521 + 11,843 + 12,178 = **87,542** cleaned listings | Existing Moroccan asking-price model for resale and depreciation. No additional training for Feature 2. |
| [Getaround pricing](https://huggingface.co/datasets/pradelf/getaround-dataset) | 4,843 raw → **4,841** retained | Removed one negative mileage and one zero engine power. Excluded from rental training because currency, geography and booking dates were unconfirmed. |
| [Turo pricing by theriley106](https://www.kaggle.com/datasets/theriley106/turo-rental-car-pricing-info) | 36,279 results → **30,784** distinct vehicle IDs | Removed 5,495 repeated listings. The US quotes include explicit USD amounts and vehicle attributes. No missing values in the nine exported columns. |
| [TipCar press data](https://tipcar.ma/presse) | **5 city summaries** covering 142 advertised vehicles on 14 December | Local medians anchor prices. The five summaries cannot be expanded into 142 individual training rows. |
| [UK Civil Aviation Authority, Table 12.1](https://www.caa.co.uk/data-and-analysis/uk-aviation-market/airports/uk-airport-data/) | 48 files → 85,084 route rows → 1,397 Morocco rows → 1,289 rows for six airports → **288 city-months** | The seasonal model uses monthly totals. The 85,084 raw records include routes outside Morocco. |
| [Turin car-sharing trips, Mendeley Data v1](https://doi.org/10.17632/drtn5499j2.1) | 122,016 trips → **120,669** starts on complete days → **1,369 hourly counts** | Real trip timestamps support short-term forecasting. Coordinates and row IDs are excluded from model inputs. |

The [dataset review](demand-dataset-review.md) explains why we also excluded driver cancellations, undated listing files and synthetic ride-hailing records. The [data catalog](../../data/catalog.yaml) records source URLs, reuse notes, checksums where available and the exchange rate. Verify redistribution rights before sharing raw sources.

### How to read the results

- **MAE** is the average absolute prediction error. Lower is better. The unit changes by task.
- **Validation MAE** compares candidates before final evaluation. **Test MAE** measures performance on held-out examples.
- **RMSE** gives more weight to large errors. **MAPE** measures average absolute percentage error.
- **Coverage** is the fraction of observed outcomes inside a predicted range. A target of 90% does not guarantee 90% coverage in another market.

## 3. Feature 2 — Depreciation Explorer

### Why reuse LightGBM?

A resale curve already answers how the model values an older vehicle with more kilometres. A second model trained on the same asking prices would lack an independent target for actual depreciation. We added a financial comparison layer. Training a dedicated depreciation model would require repeated valuations or purchase and sale records for the same vehicles.

The team's original merged-data report recorded a test MAE of **25,815 MAD** and MAPE of **20.8%**. The local one-trial LightGBM run from 13 December recorded **28,360 MAD** and **22.91%**. Dashboard checks used that local run. These scores measure resale estimation accuracy only.

### What the user can do

Choose up to three vehicles, set a shared holding period and compare annual mileage of 15,000, 30,000 and 50,000 km with a custom plan. A matching preset is shown only once. Each year includes the odometer, resale estimate, range and annual loss.

| Measure | Calculation |
|---|---|
| Projected loss | Current estimated value − final estimated value |
| Average monthly loss | Projected loss ÷ months held |
| Depreciation per km | Projected loss ÷ additional kilometres |
| Value retained | Final estimated value ÷ current estimated value |
| Purchase gap | Original purchase price − final estimated value |

The purchase gap can include losses incurred before today. Keeping it separate avoids charging those losses to the future holding period.

**Live example.** A 2019 Dacia Sandero starting at 85,000 km and travelling 24,000 km/year produced a ten-year projected loss of **38,518 MAD**, or about **321 MAD per month**. All four scenarios returned 11 points including today. Inflation, accidents and changing market conditions are outside the projection. The inherited resale intervals have no multi-year coverage validation.

[Feature 2 report](feature-2-depreciation.md) · [Calculation code](../../ml/src/fleetsense_api/routers/depreciation.py)

## 4. Feature 3 — Rental pricing and Moroccan localization

### Preparing the target

We used Turo alone for training. We retained the original USD field and converted amounts to MAD at **10.2075 MAD per USD**, using the [11 December 2026 historical close](https://fr.investing.com/currencies/usd-mad-historical-data). A USD 64 median became 653.28 MAD. All 30,784 conversions were checked. The conversion preserves relative US prices. It does not correct for geography, inflation or differing vehicle mixes.

The sample contains 56 makes, 816 make/model combinations and five categories. Model years span 1927–2019. The middle half of daily rates ran from 398.09 to 1,122.83 MAD. The 99th percentile reached 6,512.39 MAD. Keeping high-end vehicles preserves genuine variation but makes large errors particularly important.

### Comparing the two training runs

Both experiments used 21,548 training listings, 4,618 calibration listings and 4,618 test listings with seed 42. We excluded identifiers, original prices, exchange rates and conversion dates from the predictors. Each candidate used fixed parameters and the same five training folds. We selected the lowest validation MAE before scoring the test set.

- **Version 1** used make, model, year, vehicle class, transmission, US state and city.
- **Version 2** removed both US location fields. The five remaining features determine a relative vehicle factor. The Moroccan city enters only after model inference.

All MAE columns below are in MAD per day **on US listings**.

| Model | V1 validation MAE | V1 test MAE | V2 validation MAE | V2 test MAE | V2 test MAPE |
|---|---:|---:|---:|---:|---:|
| Median baseline | 594.81 | 574.18 | 594.81 | 574.18 | 56.90% |
| Ridge | 372.27 | 357.03 | 383.85 | 367.55 | 34.42% |
| Random Forest | 385.16 | 368.43 | 392.38 | 369.16 | 36.11% |
| LightGBM | 377.65 | 346.28 | 391.77 | 357.39 | 33.42% |
| **CatBoost** | **363.93** | **343.65** | **378.93** | **355.62** | **32.95%** |

**Why CatBoost?** It had the lowest validation MAE in both experiments. Version 2 beat the median baseline by about 38% on the US test set. It beat LightGBM by just 1.77 MAD/day on that test, so the advantage was small. In version 1, LightGBM had slightly better RMSE. We kept MAE as the decision metric because the team wanted typical absolute pricing error in MAD.

**Why accept a higher error in version 2?** Removing geography raised US test MAE by 11.97 MAD/day. It also removed the need to enter an unrelated American city for a Moroccan agency. The original SHAP analysis ranked make/model, make and year as the leading influences. That analysis belongs to version 1.

### How the hybrid calculation works

1. Predict the vehicle's daily rate without geographic inputs.
2. Divide by **671.411 MAD**, the median prediction on the training partition.
3. Multiply this dimensionless factor by the chosen TipCar city median.
4. Scale the daily bounds by the same ratio. Display the result as an illustrative range.

The same 2017 automatic Toyota Corolla produced a factor of approximately **0.658** in the browser check.

| City | Vehicles | Agencies | TipCar median per day | Corolla estimate per day |
|---|---:|---:|---:|---:|
| Casablanca | 23 | 7 | 350 MAD | 230.33 MAD |
| Marrakech | 56 | 12 | 330 MAD | 217.17 MAD |
| Agadir | 46 | 11 | 300 MAD | 197.42 MAD |
| Kénitra | 9 | 2 | 700 MAD | 460.65 MAD |
| Tétouan | 8 | 2 | 380 MAD | 250.07 MAD |

Kénitra and Tétouan trigger low-sample warnings. For Rabat, Tanger, Fès, Oujda, Essaouira, Meknès and Nador, the user must explicitly choose a reference market. For example, Rabat using Marrakech reproduces Marrakech's 217.17 MAD. The interface labels the source and clears stale estimates when the selection changes.

CatBoost's version 2 interval covered **90.17%** of US test quotes with a median width of **973.12 MAD**. Moroccan coverage remains unknown. Sampling uncertainty in the city medians and differences in vehicle mix are additional sources of error.

**Revenue simulation.** Gross revenue equals daily estimate × days × assumed occupancy. The dashboard uses 7 or 30 days. At 70% occupancy, the Casablanca example implies 21 booked days and about **4,837 MAD** in a 30-day month. Insurance, repairs, commissions, financing, discounts and depreciation still need to be deducted to estimate profit.

[Feature 3 report](feature-3-rental.md) · [Hybrid predictor](../../ml/src/fleetsense_ml/tasks/rental/predict.py) · [Moroccan quotation template](../rental-quote-template.csv)

## 5. Feature 4 — Moroccan travel seasonality

### Why an airport index?

We could not verify a public history of Moroccan self-drive bookings and fleet availability. ONDA's report download returned HTTP 403, and the Tourism Observatory and Eurostat tables inspected were less recent. The UK CAA published comparable route counts through September 2026. This source lets agencies explore seasonal patterns on UK routes. It misses domestic travel, other international origins and the distinction between residents and visiting renters.

We counted the current-period passenger field once per route and month. Both directions are included. We required positive activity for every month from October 2022 through September 2026. Six cities qualified. The resulting 288 monthly observations provided **216 for the historical backtest fit and 72 for evaluation**.

### Forecasting method and results

Divide each monthly total by its number of days. Divide that daily average by the mean of the twelve monthly daily averages in the same October–September cycle, then multiply by 100. This separates seasonal intensity from changes in annual traffic. Each city's mean is 100, so an index of 120 represents 20% above that city's usual daily activity.

We tested the mean of three prior seasonal profiles against the fourth year, October 2025–September 2026. The alternatives were the previous year's score and a constant 100. For the 2027 calendar, we moved the three-year window forward to October 2023–September 2026.

| City | Seasonal MAE | Prior-year MAE | Flat MAE | 2027 peak | Peak index |
|---|---:|---:|---:|---|---:|
| Agadir | 8.52 | 10.09 | **5.59** | February | 108.7 |
| Casablanca | 9.18 | **8.71** | 18.28 | August | 131.7 |
| Marrakech | 6.23 | **5.80** | 8.54 | April | 112.7 |
| Tanger | **6.76** | 7.36 | 20.26 | August | 143.0 |
| Fès | 19.34 | 25.78 | **19.27** | March | 109.1 |
| Rabat | **8.46** | 23.44 | 8.54 | August | 119.9 |

Errors are in index points. The seasonal mean beat the flat baseline in four cities and both alternatives in two. We kept one transparent rule across cities because choosing separate winners from a single test year risks fitting noise. The dashboard flags Agadir and Fès. The shaded range spans the four historical scores for the month. It carries no probability guarantee.

**How to interpret a result.** Tanger's August score of 143 means traffic on these routes averaged a seasonal peak 43% above the city's reference level. It does not imply 43% more rental reservations or a larger market than Casablanca.

The dashboard provides a 72-cell calendar, peak-month shortcut, historical passenger counts, a comparison chart, a backtest table and methodology notes. We verified the September 2026 Marrakech total of 135,831 passenger journeys against the source.

[Feature 4 results](feature-4-demand.md) · [Decision record](../decisions/0005-demand-index.md) · [Forecast code](../../ml/src/fleetsense_ml/tasks/demand/forecast.py)

## 6. Feature 4 research — Hourly trip forecasting in Turin

### Why a separate experiment?

The Italian dataset records real short trips, with a median duration of about 20 minutes. It supports an experiment in forecasting hourly starts when recent demand is known. Its 59 calendar dates cannot establish annual seasonality. Combining those trips with a Moroccan airport index would mix different outcomes, countries, periods and units.

### Preparing the time series

| Stage | Count | Reason |
|---|---:|---|
| Original trip starts | 122,016 | Validate timestamps and duplicates before aggregation. |
| Starts on complete local days | 120,669 | Remove partial September 5 and November 2. |
| Hourly observations | 1,369 | September 6–November 1, 2017, including both occurrences of the clock-change hour in Turin. |
| Initial history | 168 hours | Supply full weekly lag and rolling history. |
| Training | 696 hours | Fit models and compare five expanding validation folds of 72 hours each. |
| Calibration | 168 hours | Estimate the forecast error range separately from model fitting. |
| Final test | 337 hours | October 19–November 1, including the extra autumn hour. |

The four partitions sum to 1,369 hours. Nine hours had no recorded starts. A missing observation could reflect a collection gap. No GPS coordinates or customer identifiers entered the model.

At every step we forecast the **next hour** using the hour, day of week, weekend flag, cyclical time, previous three hourly counts, same local hour yesterday and last week, and rolling averages over 3, 24 and 168 hours. Rolling windows were shifted before averaging. Earlier test observations become available as time advances. A two-week evaluation is therefore different from forecasting all 337 hours at once.

### Model comparison

The weekly baseline repeats the same local hour from the previous week. Random Forest averages trees, while LightGBM and XGBoost build trees sequentially to correct errors. All three received the same inputs and chronological partitions, with fixed parameters and no tuning search.

| Method | Validation MAE | Test MAE | Test RMSE | Coverage at 90% target |
|---|---:|---:|---:|---:|
| Weekly baseline | 17.44 | 21.24 | 30.66 | 71.2% |
| **LightGBM** | **13.96** | **12.73** | **17.96** | 84.0% |
| Random Forest | 14.09 | 13.58 | 19.70 | 82.2% |
| XGBoost | 14.48 | 13.91 | 20.09 | **87.2%** |

**Why LightGBM?** It achieved the lowest validation MAE and subsequently the lowest test MAE and RMSE. On 31,650 trip starts across 337 test hours, average activity was 93.92 starts per hour. LightGBM reduced MAE from 21.24 to 12.73 starts per hour, a **40.1% reduction** calculated from unrounded errors.

**What remains uncertain?** XGBoost came closest to the coverage target. Every method fell short. The Friedman comparison across five folds gave p = 0.178, so the ranking needs confirmation over more periods. We verified the saved model reproduced all test predictions after reloading it.

[Turin experiment report](feature-4-turin.md) · [Hourly features](../../ml/src/fleetsense_ml/tasks/turin/features.py) · [Training and evaluation](../../ml/src/fleetsense_ml/tasks/turin/train.py)

## 7. Integration, testing and reproducibility

The Next.js dashboard on port 3000 sends requests through its existing proxy to FastAPI on port 8000. The same service loads the resale and rental champions and reads the prepared travel index. Training stays offline. We also pinned pnpm in the frontend Docker build, ensured the public directory exists and added the OpenMP runtime needed by LightGBM.

| Screen | Main API | Data used at request time |
|---|---|---|
| `/lab/resale` | `POST /api/ai/resale/predict` | Saved resale model |
| `/lab/depreciation` | `POST /api/ai/depreciation/predict` | Resale model and ownership inputs |
| `/lab/rental-price` | `POST /api/ai/rental-price/predict` | Geography-free vehicle model and city benchmarks |
| `/lab/demand` | `GET /api/ai/demand/forecast` | Offline seasonal profile |

### Validation completed

- **55 Python tests and 18 frontend tests passed.** Ruff, mypy, ESLint and TypeScript checks passed. The final pandas compatibility edit was followed by a targeted rerun of both Turin tests and all 18 frontend tests.
- The Turin tests check that changing future observations leaves earlier inputs unchanged and that both fall-back hours survive aggregation.
- Browser checks covered all three prediction flows, three-vehicle comparisons, occupancy extremes, the five measured Moroccan cities, explicit reference selection, the demand calendar, warning states, model cards and phone-width layouts.
- The saved experimental model is separate from the live API. The browser tests do not establish real-world forecast accuracy.

### Reproduce the results

Use the [repository setup guide](../../README.md) for prerequisites. From the repository root, choose the target for the experiment being reproduced. Training creates new local runs and updates the corresponding champion. The commands below are independent of the historical run IDs.

| Command | Purpose |
|---|---|
| `make train SUBMODELS=lightgbm TRIALS=1` | Reproduce the local resale training configuration if a resale champion is needed. |
| `make rental-data` | Prepare the separate research tables for Getaround, Turo and TipCar. |
| `make turo-mad` then `make train-rental` | Prepare the converted Turo target and train the current hybrid estimator. The cached TipCar snapshot matters for identical local rates. |
| `make demand` | Cache CAA tables, validate the series, backtest and produce the 2027 profile. |
| `make train-turin` | Train the three hourly regressors with CPU-only XGBoost and export the comparison. |
| `make test` and `make lint` | Run project tests and quality checks. |
| `make up` | Start the shared Docker dashboard and API with locally prepared artifacts. |

### Local evidence and Git status

| Experiment | Saved run ID |
|---|---|
| Earlier local resale model | `20261213T234656Z-nogit` |
| Rental with US geography | `20261214T163858Z-nogit` |
| Hybrid rental model | `20261214T170653Z-nogit` |
| Moroccan travel seasonality | `20261214T172500Z-nogit` |
| Turin hourly experiment | `20261214T210343Z-nogit` |

The environment saved runs under `ml/artifacts/<task>/runs/<run_id>/`. The Turin run includes `predictions.csv` with actuals and each method's point estimate and bounds. The active model files are under `ml/artifacts/<task>/champion/`. Git excludes local datasets and model binaries. A fresh clone needs prepared artifacts for the corresponding screens.

| Local commit | Change |
|---|---|
| `bec7753` | Depreciation Explorer |
| `875fea2` | Rental training and revenue simulation |
| `2ba56ee` | Combined dashboard and API |
| `dec4b41` | Moroccan hybrid pricing |
| `1828693` | Seasonal travel index |

At report time the Turin experiment and research notes remained local and uncommitted. No push was performed.

## 8. Recommended next decisions

1. **Collect Moroccan outcomes.** Seek 24–36 consecutive months of anonymized bookings, cancellations, actual rates, daily fleet availability and downtime by city and vehicle segment. Include zero-booking days.
2. **Validate pricing and demand separately.** Compare the hybrid estimate with actual local rates. Evaluate whether adding the travel index improves rental forecasts on later months. Measure occupancy as rented vehicle-days divided by rentable vehicle-days.
3. **Improve uncertainty estimates.** Test rolling calibration across longer periods before relying on Turin ranges for operational decisions.
4. **Build profitability scenarios with explicit assumptions.** Combine depreciation, user-selected rental price and occupancy, operating expenses and financing. Keep assumptions editable until agency data supports automated forecasts.
