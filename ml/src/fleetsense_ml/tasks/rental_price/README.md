# tasks/rental_price/ — Feature 3: Rental Price Estimator (placeholder)

**Status:** planned. **Kind:** ML model, active.

Will predict the daily/weekly rental price of a car from Getaround + Turo data
(`data/sources/getaround`, `data/sources/turo`). Reuse `features/vehicle.py`
for shared car features.

To build it, copy the `resale/` skeleton and follow `docs/adding-a-model.md`:
`config.yaml`, `dataset.py`, `features.py`, `submodels/` (one folder per
algorithm + `REGISTRY`), `train.py`, `promote.py`, `evaluate.py`,
`predict.py`, `schemas.py`. API router: `fleetsense_api/routers/rental_price.py`
under `/api/ai/rental-price/`. Screen: `frontend/src/features/rental-price/`.
