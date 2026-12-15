# Phase report — Feature 4 Demand Forecaster

## 1. What was asked
Compare monthly travel seasonality in Moroccan markets without inventing rental bookings.

## 2. Data
Source — [UK CAA airport data](https://www.caa.co.uk/data-and-analysis/uk-aviation-market/airports/uk-airport-data/).
The 48 monthly CSVs cover October 2022 to September 2026. The cache is under
`data/raw/uk_caa`. Each report's URL and SHA-256 appear in the run manifest.
Each city must have positive traffic for every month. Missing reports fail
preparation. Do not fill gaps with zero. The processed counts include only
the current-period field to avoid double-counting year-ago figures.

UK Civil Aviation Authority, UK airport data, Table 12.1 international passenger
traffic by route. Aggregate passenger journeys in both directions for Morocco.
The ONDA workbook download returned 403. The Tourism Observatory and Eurostat
series inspected were less recent.

## 3. Models
Within each October–September block normalize monthly daily passenger counts
so their mean is 100. Average like months across the previous three blocks.
The 2027 profile uses October 2023 through September 2026. Ranges are
four-year historical extrema. No probability is assigned to the ranges.

Mean absolute errors in index points, October 2025 through September 2026

| City | Three-year mean | Prior year | Flat 100 |
|---|---:|---:|---:|
| Agadir | 8.52 | 10.09 | 5.59 |
| Casablanca | 9.18 | 8.71 | 18.28 |
| Marrakech | 6.23 | 5.80 | 8.54 |
| Tanger | 6.76 | 7.36 | 20.26 |
| Fès | 19.34 | 25.78 | 19.27 |
| Rabat | 8.46 | 23.44 | 8.54 |

## 4. What the model learned
The seasonal average improves on both baselines for Tanger and Rabat.
Agadir and Fès carry warnings because the flat baseline performed better.
One held-out cycle cannot establish stability.

## 5. Serving
Run `make demand` before opening `/lab/demand`. The API serves
`GET /api/ai/demand/forecast` from `ml/artifacts/demand/champion/forecast.json`.
A missing or corrupt report returns 503. The API never downloads reports.

## 6. Limits
Only UK air links are measured. Traffic counts include return trips and residents.
They cannot establish bookings, occupancy, citywide tourism or vehicle demand.

## 7. Next
The [Turin hourly experiment](feature-4-turin.md) is available in the Hourly
Demand Lab on this page. Its output is excluded from the Moroccan index.

Validate against agency bookings and available vehicle-days by city and segment.
