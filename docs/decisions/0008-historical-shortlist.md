# 0008 — Historical recommendations

Use parameterized PostgreSQL queries for numeric and categorical constraints. Restrict access to agency and admin roles. Keep national references separate from the agency's rental city. Compute medians before applying the budget or mileage limit, with at least five listings per make, model, year, gearbox and fuel group, including the candidate. Use the last ten complete model years and positive prices and mileage.

The initial screening heuristic accepts 80–100% of the price median and 50–100% of the mileage median. It scores 0.5 times the price discount plus 0.25 times the mileage discount plus 0.025 for each year newer than the oldest eligible year in the ten-year window. Break ties by listing ID. Take one listing per make and model and up to three alternatives. The existing simulator then orders these by expected cumulative profit. Missing simulations cannot win.

For each retrieved car send only ratios and group size to the configured model. It selects one evidence field from a fixed vocabulary. The UI renders the actual figures and sources, even without generation. This avoids free-form financial claims. The separate preferences endpoint receives the user's typed text. No model training, persistent chat or embedding database is involved.

Thresholds are design assumptions. Archived ads include asking prices, uncertain mileage midpoints and different collection dates. Similar names may represent the same vehicle variant. These heuristics need independent evaluation before use in purchase decisions.
