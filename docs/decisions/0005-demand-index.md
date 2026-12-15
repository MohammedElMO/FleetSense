# 0005 — Use an airport traffic index until rental outcomes are available

## Context
FleetSense lacks monthly rental transactions and vehicle availability histories.

## Decision
Publish an independent seasonal index for UK air routes with complete data.
Use precomputed JSON, since this statistic needs no fitted estimator.
Display the historical spread and error against simple baselines.

## Consequences
No occupancy, rental revenue or vehicle-category forecast is inferred from flights.
Keep the rental simulator’s occupancy input under user control. Validate the
relationship against bookings and fleet availability before linking the two.
