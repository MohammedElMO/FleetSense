# Phase report — Feature 1: Resale Value Predictor

**Date:** 2026-12-03 · **Status:** delivered · **Screen:** `/lab/resale` ·
**Endpoint:** `/api/ai/resale/*`

## 1. What was asked

Predict what a car sells for today and after 1 to 5 years, always with a
range; set up the monorepo so every later feature fits the same slots.

## 2. Data

Three Moroccan sources, downloaded dynamically (`make data`), cleaned with
shared rules, merged with cross-source dedup (details: `data/README.md`,
decisions 0002-0003):

| Source | Raw rows | Clean rows | Main removal reasons |
|---|---|---|---|
| MUCars 2024 (Mendeley, CC BY 4.0) | 101,896 | 63,521 | 25,484 no price/make/model · 714 out of bounds · 12,177 duplicates |
| avito2025 (CarPriceMA, avito.ma 07/2025) | 22,842 | 11,843 | 144 no price · 40 out of bounds · 10,855 duplicates (two overlapping scrape batches) |
| avito2026 (Piktoss, avito.ma 2026) | 12,862 | 12,178 | 15 no price · 212 out of bounds · 457 duplicates |
| **merged** | 137,600 | **87,542** | 0 cross-source duplicates |

Data quality gates: pandera schemas on raw and clean data; per-step row counts
in `data/interim/*/cleaning_report.json`.

## 3. Models

Five submodels, one folder each, same interface, same tuning budget (Optuna,
5-fold CV on train): hierarchical median baseline, Ridge (one-hot), Random
Forest, LightGBM, CatBoost (native categoricals). All fit `log1p(price)`;
metrics in MAD on a held-out test set; split-conformal 90% intervals;
GroupKFold-by-model for unseen cars; Friedman test across CV folds.

### v1 — MUCars only (63,521 rows; train 44,464 / cal 9,528 / test 9,529; 10 trials)

| Submodel | Test MAE | Test MAPE | Test RMSE | R² | CV MAE | GroupKFold MAE | Coverage |
|---|---|---|---|---|---|---|---|
| baseline_median | 24,080 | 21.9% | 84,357 | 0.571 | 26,511 | 71,272 | 0.907 |
| ridge | 25,909 | 20.9% | 86,609 | 0.547 | 27,039 | 36,762 | 0.904 |
| random_forest | 23,227 | 19.5% | 83,674 | 0.578 | 24,433 | 37,528 | 0.909 |
| lightgbm | 22,689 | 19.2% | 82,565 | 0.589 | 23,915 | 47,855 | 0.912 |
| **catboost (champion)** | **22,497** | **18.7%** | **81,993** | **0.594** | **23,575** | **32,086** | 0.905 |

Friedman p = 4.99e-04 → the differences between submodels are statistically
significant. CatBoost also degrades the least on never-seen car models.

### v2 — merged data (87,542 rows; train 61,279 / cal 13,131 / test 13,132; 10 trials)

Champion changed: **LightGBM** (CatBoost was champion in v1). On the larger,
more heterogeneous dataset LightGBM achieved lower test MAE; CatBoost still
has the best GroupKFold MAE (best generalisation to never-seen car models).
Higher absolute MAE vs v1 is expected: the merged dataset is harder — avito2025
has no city, sources span different scrape years.

| Submodel | Test MAE | Test MAPE | R² | CV MAE | GroupKFold MAE | Coverage |
|---|---|---|---|---|---|---|
| baseline_median | 28,322 | 23.7% | 0.575 | 29,849 | 79,367 | 90.2% |
| ridge | 30,214 | 23.7% | 0.567 | 30,841 | 44,770 | 89.5% |
| random_forest | 26,679 | 21.5% | 0.594 | 27,866 | 43,990 | 89.9% |
| **lightgbm (champion)** | **25,815** | **20.8%** | **0.612** | **26,739** | **46,072** | 89.5% |
| catboost | 26,049 | 20.5% | 0.607 | 27,131 | 36,531 | 90.1% |

Friedman p = 6.68e-04 → statistically significant differences between submodels.

## 4. What the model learned (SHAP, champion)

LightGBM champion, mean |SHAP| on 2,000 training samples (run
`20261203T161926Z-e7a2ae2`):

| Rank | Feature | Mean |SHAP| | Interpretation |
|---|---|---|---|
| 1 | age | 0.419 | Dominant driver — car depreciation is mostly time-driven |
| 2 | gearbox | 0.141 | Automatic vs manual premium is large in the Moroccan market |
| 3 | make | 0.113 | Brand residual value varies widely (Dacia vs Mercedes) |
| 4 | fuel | 0.071 | Diesel vs petrol pricing difference |
| 5 | model | 0.058 | Specific model refines make-level value |
| 6 | fiscal_hp | 0.051 | Engine displacement as proxy for segment |
| 7 | origin | 0.030 | Imported vs local market origin affects resale |
| 8 | km | 0.027 | Mileage matters less than age after age is accounted for |
| 9 | condition | 0.025 | Listing condition (excellent/good/acceptable) |
| 10 | city | 0.021 | Casablanca vs secondary markets |

## 5. Serving

- Champion promoted automatically to `ml/artifacts/resale/champion/`; every
  run kept under `runs/<run_id>/` with params, metrics, comparison, data hash.
- `POST /api/ai/resale/predict` returns today's value + 90% range + 0-5y curve
  (monotonic, capped with a warning if the raw model misbehaves) + honesty
  warnings for unseen makes/models. Verified end-to-end through the Next.js
  proxy: a 2019 Dacia Sandero (85,000 km) → ~86k MAD (62k-118k), declining
  curve; unseen make (Lada) → extrapolation warning.
- Model Lab screen `/lab/resale`: Try it / Model card / About tabs, all real
  data, loading/empty/error states.

## 6. Limits

- Asking prices, not transaction prices; buyers negotiate.
- Mileage binned (midpoints) in two of three sources.
- avito2025 has no city (own `__missing__` level); its rows are one year older
  than avito2026's — handled by per-row `listing_year`.
- The two avito scrapes have no stated licence (research use, attribution —
  decision 0003).
- Coverage target 90% is met on test, but intervals are wide for rare/luxury
  cars (few comparables).

## 7. Next

Feature 2 (Depreciation Explorer) is a calculation on this champion — no new
model needed. Feature 3 (Rental Price Estimator) needs the Getaround/Turo
datasets (placeholders ready).
