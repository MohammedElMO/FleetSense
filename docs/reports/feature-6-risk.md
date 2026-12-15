# Feature 6 — Vehicle investment risk

## Scope

The [Risk Simulator](http://localhost:3000/lab/risk) estimates cumulative profit before financing and income tax for a single vehicle over one to five years. The dashboard reports simulated losses under user assumptions. No Moroccan rental loss frequency has been measured.

From Feature 5, select the city and period, then use **Test this plan in Risk Simulator**. The link includes the plan amounts in its URL. Avoid sharing it if the budget is confidential. Each visit starts a fresh simulation. Set low and high to the likely value to hold bookings or rates constant. Set the unexpected cost maximum to zero to disable that expense.

## Moroccan inputs

The simulator reuses the [Feature 5 HCP panel](feature-5-profitability.md), January 2017 through August 2026. Run `make train-inflation` if the panel is missing. No extra dataset or ML training is required. All 18 cities and the national aggregate have 116 monthly levels per cost category. This gives 104 overlapping year-over-year ratios per series. The following are descriptive annual changes, with population standard deviations in percentage points.

| Category | National mean | National SD | Casablanca mean | Casablanca SD |
| --- | ---: | ---: | ---: | ---: |
| Maintenance | 2.07% | 1.48 | 2.77% | 2.23 |
| Parts | 0.96% | 1.66 | 1.61% | 2.28 |
| Fuel | 4.63% | 18.91 | 4.72% | 19.69 |
| Services | 0.25% | 0.24 | 0.50% | 0.76 |

National annual changes for maintenance and parts have correlation 0.82. For Casablanca the correlation is 0.55. Resampling a shared month for all categories retains their historical joint variation. Fuel is particularly uncertain.

## Method

1. Generate 10,000 paths with NumPy seed 2026. Draw annual rate and days independently from triangular distributions using the low, most likely and high values. Round bookings to days. Unexpected annual expenses have mode and minimum zero and a user-supplied maximum. The default scenario and bounds are examples.
2. Divide each historical price ratio by its category mean. Sample one joint vector for each path-year independently. Compound these relative shocks and multiply by the corresponding cumulative HCP forecast factors and base budgets. This avoids adding historical growth twice.
3. Calculate annual profit using the Feature 5 cash-flow convention. Subtract costs per booked day, four indexed cost categories, fixed insurance, tax, other expenses, unexpected costs and depreciation from rental revenue. Stop depreciation at starting value. Keep full precision through each path and round cumulative outcomes to cents.
4. Use identical draws to compare stress settings against the unshocked business assumptions. Demand falls 30% before subtracting 30 additional booked days, floored at zero. Other switches cut rates 15%, increase maintenance 25% or increase fuel 20% each year.
5. Report the mean, cumulative ROI on starting value, positive, negative and zero shares, and the 5th, 50th and 95th percentiles. Loss VaR at 95% is negative P5 of profit. CVaR is the negative mean of the lowest 500 profits. The UI translates both back into profit or loss outcomes. The histogram covers final cumulative outcomes.
6. Rank varying inputs by absolute Spearman correlation of their path totals with cumulative profit. Direction describes association, not causal impact. Fixed inputs are omitted.

## Serving and checks

FastAPI exposes `POST /api/ai/risk/simulate` through the Next.js proxy. The existing profitability endpoint supplies available locations. A missing panel returns 503. Invalid ranges, unknown cities and impossible horizons return 422. The application shows no algorithm selector or training metrics.

Tests cover fixed-cost parity with Feature 5, the depreciation cap, exact break-even, stress combinations, validation, inflation changes, reproducibility, sensitivity direction, tail ordering and histogram counts. Run the Python suite including `ml/tests/test_risk.py`.

## Limitations

The trials do not add historical observations. Independent annual draws omit persistent shocks and dependence between rental rates and occupancy. The HCP series measure price changes, not invoice amounts, repair frequency or vehicle wear. Rates and occupancy are assumptions. The five-year horizon is a scenario and has no five-year holdout validation. Results exclude insurance recoveries, sale proceeds, borrowing and discounting.
