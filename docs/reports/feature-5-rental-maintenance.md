# Feature 5 — Rental maintenance data audit

15 December 2026

**Decision.** Retain this source for research into routine service costs. Keep annual maintenance editable in MAD. Country, odometer units and local prices remain unverified.

## Source

Sadi Evren SEKER, [Maintenance Data Set for Car Rental Company](https://doi.org/10.5281/zenodo.7937227), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The author describes company records. The audit aggregates and filters the published spreadsheet without independently verifying its origin. File car_maintenance_clean.xlsx matched published MD5 c3d8769682c3c383b752fa05d16f98b8.

## Results

| Stage | Calls | Vehicle IDs |
| --- | ---: | ---: |
| 242,269 rows dated 2018-05-17 through 2023-02-19 | 94,708 | 29,995 |
| Routine service screen | 93,614 | 29,851 |
| Conservative mileage and chronology screen | 77,554 | 27,137 |

Each CallID maps to one CARID. The source describes GrandTotal as an invoice total. In this file every populated amount equals SubTotal plus Tax within 0.01 and amounts vary within invoices. The audit provisionally sums line amounts per CallID. Confirm this interpretation before modeling. There are 124 missing amounts, 111 extra exact duplicate rows and 234 calls spanning multiple invoice dates.

1. Exclude entire calls containing exact duplicate lines, missing brand, model or amounts, inconsistent arithmetic or multiple dates. Require positive summed cost, positive MaintenanceMilage, model year from 1990 through invoice year plus one and MaintenanceType 0 using the first row per call.
2. Exclude readings above 500,000 in recorded units. Remove vehicles with multiple remaining calls on one date, then vehicles with decreasing readings across invoice dates. These conservative audit choices can exclude legitimate visits.
3. The remaining calls include Renault (13,689), Peugeot (3,157) and Dacia (1,678). Only 10,630 vehicles span at least 365 days between retained visits. Rental exposure and months without service are unknown.

## Before training

The source describes USD amounts. The retained median is 472.75 and the maximum is 193,134.48. Investigate currency, scaling, extremes and mileage units with the publisher. Verify applicable passenger models and obtain Moroccan service invoices for calibration. Evaluate future service costs on separate vehicles and later dates without invoice-derived predictors. Keep annual frequency, unscheduled repairs and downtime separate. No model was trained or deployed.
