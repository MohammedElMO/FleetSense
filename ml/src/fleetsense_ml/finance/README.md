# finance/ — Features 5 & 6 (placeholder)

**Status:** planned. **Kind:** finance calculation (no training).

- Feature 5 — Car Profitability Card: purchase price (feature 1), rental
  income (features 3-4), costs, resale after N years → profit per car.
- Feature 6 — Risk Simulator: Monte Carlo over the profitability inputs.

Pure calculation modules; expose results through `fleetsense_api` routers.
Anything reusable by Spark goes in pure functions here (DataFrame in/out).
