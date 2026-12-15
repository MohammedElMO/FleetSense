# Phase report — Feature 3 Rental Price Estimator

## 1. What was asked
Assess Getaround and Moroccan daily rental prices before model training.

## 2. Data
[Turo Rental Car Pricing Info](https://www.kaggle.com/datasets/theriley106/turo-rental-car-pricing-info)
by theriley106 (Kaggle lists CC0) contains 36,279 US search results with
30,784 unique vehicle IDs. All amounts are USD. Repeated listings have identical
rate objects. Retain one observation per listing for a separate US experiment.
Use the quoted average daily amount, not realised revenue. A listing creation
timestamp does not establish the quote date. Exclude IDs from model inputs.
The export has no missing values in its nine columns. Daily USD amounts
range from 10 to 1,999 with a median of 64. Model years range from 1927
to 2019. Evaluate classic and high-price vehicles separately. This source
cannot establish current Moroccan prices or rates for newer model years.

[Getaround mirror](https://huggingface.co/datasets/pradelf/getaround-dataset) lists MIT.
Confirm original data rights and currency before deployment. The pricing CSV lacks
location, dates and duration. Exclude identifiers from models.

[Source: TipCar](https://tipcar.ma/presse) publishes dated city summaries for
attribution. Keep for benchmarking only. No rights to bulk individual listings assumed.

On 14 December 2026, Getaround yielded 4,841 of 4,843 rows. One mileage
was negative and one engine power was zero. No duplicate rows after dropping ID.
TipCar supplied five city summaries covering 142 advertised vehicles.

The raw inputs are cached under `data/raw/turo/turo.zip`, `data/raw/getaround/pricing.csv` and
`data/raw/tipcar/press.html`. Archive the latter before refreshing the press page.
See `data/interim/rental/cleaning_report.json` for source hashes and counts.
Outputs live under `data/processed/rental/`. Keep data out of Git.
Use `turo_usd.csv` independently of `getaround_research.csv` and the TipCar table.
The Getaround GitHub project and Hugging Face mirror appear to use the same
pricing file. Only the pinned mirror is included. No additional public Moroccan
vehicle-level dataset with verified licensing was identified in this search.

## 3. Models
### Hybrid experiment
Remove state and city from vehicle training. Divide each predicted daily rate
by the median model prediction on the training partition. Multiply the ratio
by a Moroccan city median from the dated TipCar snapshot. Transfer of these
relative prices to Morocco remains an unvalidated assumption.

Run `20261214T170653Z-nogit` used the original split and five matched folds.
CV MAE in MAD per day was 378.93 for CatBoost, 383.85 for ridge, 391.77 for
LightGBM, 392.38 for random forest and 594.81 for the median baseline
(Friedman p ≈ 0.00077). CatBoost won. Its training prediction median was
671.411 MAD. Its US test MAE was 355.62 MAD, MAPE 32.95%, RMSE 763.13 MAD
and R² 0.520. The US interval covered 90.17% of US test observations.
Scaling its bounds gives an illustrative range only. It excludes benchmark
uncertainty, cross-market differences and local vehicle mix effects.

### Original US experiment
Run `make turo-mad` then `make train-rental`. Run `20261214T163858Z-nogit`
used 21,548 training listings, 4,618 calibration listings and 4,618 test listings.
All five models used fixed parameters, seed 42, the same five shuffled training
folds and a log1p target. CatBoost had the lowest mean validation MAE.
Friedman statistic 20, p ≈ 0.0005 across all models (exploratory, five folds).

| Model | CV MAE | Test MAE | Test MAPE | RMSE | R² |
|---|---:|---:|---:|---:|---:|
| CatBoost | 363.93 | 343.65 | 31.11% | 747.10 | 0.540 |
| Ridge | 372.27 | 357.03 | 32.73% | 782.31 | 0.496 |
| LightGBM | 377.65 | 346.28 | 31.74% | 745.53 | 0.542 |
| Random forest | 385.16 | 368.43 | 36.06% | 751.45 | 0.535 |
| Median | 594.81 | 574.18 | 56.90% | 1152.53 | -0.094 |

Errors in MAD per day. LightGBM had slightly lower RMSE. Split-conformal
90% ranges covered 90.13% of test quotes with median width 935.49 MAD.
These random listing splits do not measure future, unseen-market or Moroccan accuracy.
The reloaded champion reproduced test predictions.

## 4. What the original US model learned
Across 56 makes and 816 make/model pairs the middle half of rates ran from
398.09 to 1,122.83 MAD per day. The 99th percentile reached 6,512.39 MAD.
Keep expensive listings to preserve the tail. Combine make with model and
state with city to disambiguate names. On 1,000 training rows sampled with
seed 42, mean absolute CatBoost SHAP in log1p units ranked make/model (0.2710),
make (0.1604), year (0.1245), state (0.0616), category (0.0544), state/city
(0.0417) and automatic transmission (0.0073). These are associations.

## 5. Serving
Run `make turo-mad` for Turo alone. The catalog pins the 11 December 2026
USD/MAD close of 10.2075. The file `data/processed/rental/turo_mad.csv` retains
USD and rounds converted MAD half up to centimes. Use daily_mad as target and
exclude daily_usd, listing_id, mad_per_usd and fx_date from predictors.
This is a single-date conversion of US prices without inflation or market adjustment.

The model and card live in `ml/artifacts/rental/champion/`. Training embeds
vehicle choices and TipCar medians. Run `make train-rental` to replace a US-only
champion. For an existing hybrid champion, `make rental-options` refreshes choices
from the cached press snapshot after checking the Turo checksum. Restart the API.

Open `/lab/rental-price`. The Next.js proxy forwards GET requests for
`/api/ai/rental-price/options` and `/api/ai/rental-price/model-card` and POST
requests to `/api/ai/rental-price/predict`. The API checks observed vehicle
configurations and Moroccan city names. Send `city` alone for a measured city.
For cities without medians, also send an explicit `reference_city` with an
observed median. This estimates prices in the reference market. The interface
flags samples with fewer than three agencies. Unsupported selections return
422. Missing champions return 503.

The UI defaults to a 2017 Toyota Corolla in Casablanca and 70% illustrative
occupancy. Gross revenue scales each daily estimate and range endpoint by
occupancy times 7 or 30 days. This excludes costs, discounts and demand risk.

## 6. Limits
Do not pool the two sources, convert unspecified currency to MAD or treat
city medians as individual quotes. Small samples can skew comparisons.

## 7. Next
Collect permitted Moroccan quotes with pickup city, dates, duration, vehicle,
insurance, fees and actual daily MAD price. Hold out later dates for evaluation.
Use the [quote template](../rental-quote-template.csv) with one row per offer.
Use ISO dates, an anonymous agency code, and a total including mandatory fees.
Exclude deposits and customer identifiers. Keep quoted and booked prices separate.
