# Full simulation, dashboards and investment workflow

Audit before changes: 87,542 historical listings, one missing gearbox, 11,843 unknown cities. Public API returned 126 cars including 120 seeded examples. Goal: reproducible expanded simulation, bounded inventory queries and budget-safe historical portfolios. Validate using imports, contract checks and browser journeys. No additional model training.

## Verification on the local snapshot
- The extended import created 87,421 cars (9,712 normalized exact matches, 6,179 neighboring years, 71,530 medians). Repeating it added zero rows. The original 120 seed cars and six visible agency cars yielded 87,547 public results. One historical listing lacked a transmission.
- 17,720 extension cars have mapped categories. Other categories are left unknown. There are five shared representative photos plus generic illustrations. No availability or original seller ownership is inferred from the historical records.
- Browser check: cross-page comparison, search and detail, staff extension count, agency investment flow. The 800,000 MAD Casablanca three-year scenario screened 30, selected six and left 17,000 MAD. This is a feasibility check, not a validation of forecast profit.
- Public dated search and ID lookup succeeded without plate or purchase fields. Negative page and price and incomplete dates returned HTTP 400. A PostgreSQL transaction exercised overlap exclusion and was rolled back.
- Web tests (26), lint/type checking, backend build with Maven tests and focused Python optimizer tests (5) passed. No full-load benchmark or real-money operation was performed.
