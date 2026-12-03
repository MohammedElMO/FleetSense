# Feature 1 — Resale Value Predictor (model card)

Predict what a used car sells for **today** in Morocco, and **after 1 to 5
years**, always with a 90% range. Champion metric: **test MAE in MAD**.

## Data

Merged Moroccan listings (see `data/README.md` and
`docs/decisions/0003-merged-datasets.md`):

| Source | Scraped | Clean rows |
|---|---|---|
| MUCars 2024 (Mendeley, CC BY 4.0) | 2024 | 63,521 |
| Avito-2026 (Piktoss repo) | 2026 | 12,178 |
| Avito-2025 (CarPriceMA repo) | 2025 | 11,843 |
| **merged** (cross-source dedup) | | **87,542** |

Target: `price_mad` (asking price; models fit `log1p(price)`, every reported
number is back in MAD).

## Features (13)

- **Identity**: `make`, `model` (spellings unified, fuzzy-matched).
- **Age & usage**: `age` (= `listing_year − year`, per row), `km`
  (bin midpoints in two sources, exact in avito2026), `km_per_age`.
- **Technical**: `fuel`, `gearbox`, `fiscal_hp`, `doors`.
- **Market**: `condition`, `city`, `origin`, `first_owner`.

Choices: `sector` (837 noisy values) and `equipment` (unparsed list) are kept
in the parquet but not used; `source` is provenance only — not a feature, so
predictions do not depend on a platform the user never picks.

## Submodels (one folder each, same interface, same tuning budget)

| Submodel | What | Tuned |
|---|---|---|
| `baseline_median` | median per (make, model, age) → (make, model) → make → global | no |
| `ridge` | one-hot + scaling + Ridge, log target | yes |
| `random_forest` | RandomForestRegressor, ordinal cats, log target | yes |
| `lightgbm` | LGBMRegressor, ordinal cats, log target | yes |
| `catboost` | CatBoostRegressor, **native categoricals**, log target | yes |

## Protocol

Dedup before split → 70/15/15 train/calibration/test (seed 42) → Optuna
(same trials for every tuned submodel, 5-fold CV on train) → fit → test
metrics in MAD → GroupKFold-by-model (unseen cars) → split-conformal 90%
intervals (log space) → Friedman on CV folds → MLflow → promote best test MAE.

## Results

See `ml/artifacts/resale/runs/<run_id>/comparison.json` for the live numbers
and the Model card tab of `/lab/resale`. Headline (v2, merged data, 10 trials):
filled in `docs/reports/feature-1-resale.md` after each training.

## Prediction rules (`predict.py`)

- Every prediction returns `{value, low, high}` (split-conformal, 90%).
- The curve re-ages the car (`as_of_year + t`) and adds `km_per_year × t`
  (default 30,000 km/yr — rental cars drive more than the ~17.5k private median).
- The curve **never goes up**: raw increases are capped and flagged in `warnings`.
- Unseen make/model → still predicts, with an extrapolation warning.
- Missing optional fields default to: condition=Good, origin=WW in Morocco,
  first_owner=No, doors=5 (served in `/options.defaults`).

## How to train

```bash
make train                                  # everything (default 30 trials)
make train SUBMODELS=catboost,lightgbm TRIALS=10
make promote RUN=<id> SUBMODEL=<name>       # manual champion
```
