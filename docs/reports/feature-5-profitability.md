# Feature 5 — Car profitability

## Scope

At /lab/profitability, compare one vehicle's annual operating scenarios before financing and income tax. All starting amounts are illustrative unless carried over from another screen. No estimates are saved. No training or additional data ingestion is required.

## Data and assumptions

Rental Price supplies a rounded daily rate and the user's occupancy converted to booked days on a 365-day basis. Depreciation supplies the purchase price or current market estimate and average projected annual value loss, floored at zero. Each link starts a separate scenario. Enter the remaining values manually. Demand measures travel patterns and does not determine bookings.

Use agency records for the annual vignette, insurance, maintenance and other fixed costs. Enter incremental cleaning and similar costs per booked day. Do not include depreciation twice. The [rental maintenance review](feature-5-rental-maintenance.md) explains why foreign service records remain research data. The [Cincinnati audit](feature-5-maintenance-review.md) documents the limited vehicle matches.

## Calculations

- Annual revenue equals daily rate times booked days.
- Operating cash equals revenue less fixed annual expenses and costs per booked day.
- Profit equals operating cash less depreciation. Monthly profit averages this over twelve months.
- Annual ROI divides profit by starting vehicle value. Simple cash payback divides starting value by positive annual operating cash. This assumes constant cash flow and ignores disposal proceeds and time value.
- Break-even days divide annual costs including depreciation by positive daily contribution. Minimum daily rate divides those costs by planned days and adds the variable cost. Both round up.
- Scenarios shift bookings by 60 days within 0–365 while holding other inputs constant.

## Verification

The 150,000 MAD example with 240 booked days at 300 MAD yields 72,000 MAD revenue, 57,000 MAD operating cash and 42,000 MAD profit after depreciation. ROI is 28%. Break-even occurs at 100 days. Automated tests also cover idle vehicles, negative margins, rounding and invalid input.

## HCP cost outlook

The [HCP Morocco monthly CPI workbook](https://data.gov.ma/data/fr/dataset/data_i4166) is published under ODbL. Run `make train-inflation` with Docker. Training reads the pinned workbook from `data/raw/hcp/i_i4166_data.xlsx` or downloads it. A changed file requires a new release review. The API serves the latest published series from `/api/ai/profitability/inflation`. Without this artifact the annual calculator remains usable.

The January 2017 to August 2026 panel contains 2,744 series with 116 monthly values each. All 318,304 index values enter the full-history transformation. Ridge pools 252,448 overlapping pairs of consecutive annual log changes (2,744 × 92) at refit. The five vehicle categories contain 10,904 index values. These are correlated measurements, including national aggregates, across 18 cities and Morocco. Vehicle prices have 18 series and the other categories have 19 each.

### Selection

We used 15 expanding windows with 36 to 92 months of history in four-month increments. Each forecast covers all available anniversaries up to five years ending by August 2025. The score averages absolute cumulative percentage-change errors in percentage points over origin/horizon pairs and locations. Short horizons occur more often. Lower scores win per category.

| Validation MAE | Vehicle | Parts | Fuel | Maintenance | Services |
| --- | ---: | ---: | ---: | ---: | ---: |
| Flat prices | 7.22 | 4.60 | 29.83 | 7.02 | **0.65** |
| Log-linear trend | 6.35 | 5.69 | 33.67 | 6.49 | 1.19 |
| Trend damped by 0.97 monthly | 6.53 | 5.18 | 32.47 | 6.40 | 0.88 |
| Pooled ridge, alpha 1 | **5.82** | **4.18** | **28.80** | **6.09** | 1.87 |

### Held-out anniversary

We reserved September 2025 through August 2026 and evaluated the August 2026 change from August 2025. Selection stayed frozen.

| MAE in percentage points | Vehicle | Parts | Fuel | Maintenance | Services |
| --- | ---: | ---: | ---: | ---: | ---: |
| Selected | 2.06 | 2.18 | 21.77 | 1.75 | 0.10 |
| Flat prices | 1.24 | 1.44 | 23.40 | 1.35 | 0.10 |

The selected forecasts beat flat prices only for fuel on this holdout, and fuel errors were large. The separate one-year check cannot establish five-year reliability. The dashboard keeps the fixed scenario visible. Use the projections for sensitivity analysis.

### Application

For each anniversary, multiply the starting budgets for maintenance, parts, agency fuel and vehicle services by the projected index relative to August 2026. Round each to whole MAD. The annual plan stays unchanged. Both scenarios cap lifetime depreciation at starting value. Rates, bookings, insurance, tax and other costs remain constant. Vehicle CPI is evaluated separately and never added to depreciation. No technical scores are served to the browser.

## Limits and next steps

Validate agency expenses and actual bookings before relying on a scenario. Compare forecasts with realized vehicle-year results once agencies record costs and rental activity. This version has no automated tax determination, financing schedule or account storage.
