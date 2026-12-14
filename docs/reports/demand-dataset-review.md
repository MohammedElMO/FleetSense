# Rental demand data review — 14 December 2026

## Decision

Keep the UK route index separate. The search did not verify 10,000 genuine Moroccan self-drive bookings with dates, location, vehicle segment and fleet availability. A booking count measures fulfilled activity, which can be limited by supply. Measuring unmet demand also requires requests that could not be filled.

## Downloaded and inspected

Public archives are local under `data/raw/demand_research/` and excluded from Git. No raw coordinates or user IDs belong in the application.

| Source | Archive findings | Decision |
| --- | --- | --- |
| [Turin car sharing, Mendeley Data, CC BY 4.0](https://doi.org/10.17632/drtn5499j2.1) | 122,016 trips, 5 September–2 November 2017 in Turin time. 59 dates including partial days. Median duration 19.85 minutes. No missing fields, duplicate trips after removing the row index, or nonpositive durations. | Suitable for a separate short-term trip forecasting exercise. No annual cycle, Moroccan cities or vehicle classes. |
| [SAR Rental, Kaggle, listed MIT](https://www.kaggle.com/datasets/erigor/sar-rental-car-rental-service) | 10,000 records across 20 vehicle model IDs. 743 cancellation flags, 4,178 missing end dates. Driver-based service with uncertain provenance. | Exclude from self-drive occupancy calculations. |
| [Cornell Car Rental, Kaggle, listed CC BY 4.0](https://www.kaggle.com/datasets/kushleshkumar/cornell-car-rental-dataset) | Two listing files with 5,851 rows each. Daily asking prices and trip counts without dated bookings. | Do not count as rental transactions. |
| [Online car booking, Kaggle](https://www.kaggle.com/datasets/shibabako/online-car-booking-service-dataset) | Publisher describes synthetic ride-hailing data. | Excluded before row analysis. |

## Moroccan sources

- [Lease.ma](https://lease.ma/page/lease-car-rental-api) documents availability, prices and booking creation. No public historical booking export verified. Explore a permissioned partnership.
- [Tourism Ministry](https://mtaess.gov.ma/fr/chiffres-cles/) publishes overnight stays by destination. [HCP](https://www.hcp.ma/file/249693/) reports monthly indicators. Check matching geographic and time coverage before joining.
- [Agadir rainfall](https://data.gov.ma/data/fr/dataset/pluie-journaliere-de-la-station-abhsmd-ex-drh-agadir-1986-2024) is a candidate external signal. Historical observations are not forecasts. Use only data available at prediction time.

## Minimum useful partner export

Request 24–36 consecutive months by city and vehicle category, including zero-booking days. Use anonymous booking IDs, booking date, pickup and return dates, city, segment, status, billed days and final MAD rate. Request daily rentable fleet counts excluding downtime separately. Omit names, contact details, plates and payment data.

Calculate occupancy as rented vehicle-days divided by rentable vehicle-days, flag zero denominators and hold out the latest months. Compare seasonal baselines before testing whether the travel index and weather add predictive value.
