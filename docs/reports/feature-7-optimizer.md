# Feature 7 — Fleet Optimizer

## Goal and inputs

[Open the optimizer](http://localhost:3000/lab/optimizer) for a one-year vehicle purchase plan. Choose a city, budget, fleet cap, minimum expected ROI and downside preference. Optional brand and vehicle category filters restrict the shortlist. Review prices, daily rates, annual depreciation and unit limits before interpreting results. Setting units to zero excludes a car. Examples assume up to three of each vehicle. This is a planning exercise with no dealer inventory feed.

## Existing data and coverage

No new external data or model training is required. The bundled catalog was generated offline from the local merged panel of 87,542 Moroccan advertisements. Starting from that panel, use 2016–2024 cars with 0–200,000 km, fiscal power 1–60 and complete grouping and price fields. Keep make, model, year, transmission and fuel groups with at least eight listings. Prioritize the twelve largest rental-compatible groups then fill from all groups by frequency, keeping one configuration per make and model up to 30. Broad categories are assigned by name for filtering.

For each group use the national median asking price and representative median mileage and fiscal power. Features 1–2 supply the projected value loss for 30,000 additional km from 2026 over one year, capped at the purchase price. This can be zero if projected prices are flat. Do not infer that the car will retain its value. Feature 3 supplies matched estimates for six configurations and the TipCar city median for 24. Enable the matched-only control to exclude all proxies. Exact matching here means make, model, year and automatic flag. It does not imply identical trims. The five markets are Casablanca, Marrakech, Agadir, Kénitra and Tétouan. Review local quotes especially for markets with few agencies.

The API serves the checked-in catalog at `GET /api/ai/optimizer/catalog`. To regenerate, prepare the merged data, install the resale and rental champions under ml/artifacts and run `uv run --directory ml python -m fleetsense_ml.tasks.optimizer.catalog` from the repository root. Rebuild the API after regeneration.

## Calculation and selection

`POST /api/ai/optimizer/solve` uses Feature 6 to simulate 10,000 annual profit outcomes per candidate following Feature 5's pre-tax convention. Maintenance uses HCP price shocks and the first annual forecast factor. Enter other expenses as fixed annual amounts or per booked day. The unexpected expense limit defines the high end of a triangular distribution with a zero mode. Rates vary within 25% of the likely rate. Bookings range from 90 days below to 60 above the likely value, clipped to 0–365. Zero planned days disables bookings.

For each candidate, combine mean profit with the average profit of its lowest 500 outcomes, weighted by the protection slider. Exclude nonpositive scores. SciPy MILP with HiGHS maximizes the sum of unit scores times integer quantities, subject to budget, total vehicles, availability, and expected fleet profit at least equal to minimum ROI times invested capital. Zero purchases are feasible. Verify constraints after rounding. Reject nonoptimal runs after the three-second solver budget. No individual vehicle can be purchased fractionally.

Aggregate selected quantities across aligned scenario draws for revenue, mean profit, ROI, loss frequency, P5, P95 and worst-tail mean. The objective penalizes each vehicle's downside separately. It is not portfolio CVaR optimization. Units share business shocks, so adding copies provides no assumed diversification benefit. No customer demand cap, financing, income tax or fleet cannibalization is modeled. The travel index cannot establish city rental occupancy. Recheck assumptions with real offers and agency records.

## Verification

The optimizer tests compare a small case to exhaustive enumeration and cover budget, fleet cap, zero demand, excessive ROI targets, catalog integrity and invalid input. The existing risk tests exercise the shared scenario calculation. No external solver account or extra service is required.
