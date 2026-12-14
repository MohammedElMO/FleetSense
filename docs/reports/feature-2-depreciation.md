# Phase report — Feature 2: Depreciation Explorer

## 1. What was asked
Compare ownership periods, annual mileage scenarios and up to three vehicles.

## 2. Data
Uses Feature 1's cleaned Moroccan listings. See [resale report](feature-1-resale.md).

## 3. Models
Reuses the deployed resale champion without retraining.

## 4. What the model learned (SHAP, champion)
See the resale model card. The financial calculations have no fitted parameters.

## 5. Serving
Open `/lab/depreciation`. The screen calls `POST /api/ai/depreciation/predict`
with a resale request, required annual mileage and horizon (1–10 years), and
optional positive purchase price in MAD. The response lists the requested
scenario first, then 15,000, 30,000 and 50,000 km/year without duplicates.
Each includes the champion version, ranges, warnings and full annual curve.
The comparison holds up to three vehicles in page memory at one horizon.

Project each vehicle from today. Divide the change from today's estimate by elapsed months
or distance for average costs. Show purchase cost separately to avoid counting historical loss twice.

Live check with a 2019 Dacia Sandero at 85,000 km, 24,000 km/year for ten years,
using local run `20261213T234656Z-nogit/lightgbm` returned four 11-point curves
and projected loss of 38,518 MAD for the requested mileage.

## 6. Limits
Asking prices, not completed sales. Ranges reflect resale uncertainty, not calibrated future
market forecasts. Flat market conditions assumed.

## 7. Next
Validate projections against longitudinal transaction records when available.
