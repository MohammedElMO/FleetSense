# Phase report — Feature N: <Feature Name>

**Date:** YYYY-MM-DD · **Status:** in progress | delivered · **Screen:** `/lab/<slug>` ·
**Endpoint:** `/api/ai/<slug>/*`

## 1. What was asked

One paragraph: the business question this feature answers and the constraints
(latency, interpretability, data licence, etc.).

## 2. Data

| Source | Raw rows | Clean rows | Main removal reasons |
|---|---|---|---|
| Source name (licence) | N | N | reasons |
| **merged** | N | **N** | cross-source duplicates |

Data quality gates: pandera schemas on raw and clean; per-step counts in
`data/interim/*/cleaning_report.json`.

Decisions that shaped the data: `docs/decisions/NNNN-*.md`.

## 3. Models

Describe the submodels and training protocol (copy from architecture.md if
unchanged), then fill one sub-section per training round.

### v1 — <data description> (<N> rows; train / cal / test; <N> trials)

| Submodel | Test MAE | Test MAPE | R² | CV MAE | GroupKFold MAE | Coverage |
|---|---|---|---|---|---|---|
| submodel_1 | | | | | | |
| **champion (submodel_N)** | | | | | | |

Friedman p = X.XXe-XX → …

Champion run_id: `<run_id>` — `ml/artifacts/<task>/runs/<run_id>/`

### v2 — <data description> (if applicable)

<!-- Add a new vN sub-section each time you retrain on meaningfully different data -->

## 4. What the model learned (SHAP, champion)

| Rank | Feature | Mean |SHAP| | Interpretation |
|---|---|---|---|
| 1 | feature | 0.000 | why it matters |

## 5. Serving

- Champion location and how it was promoted.
- Endpoint contract (inputs, outputs, error codes).
- End-to-end smoke test: example input → example output.
- Lab screen tabs: Try it, Model card, About.

## 6. Limits

Bullet list of known limitations, stated on the About tab.

## 7. Next

What features depend on this one, or what would improve it.
