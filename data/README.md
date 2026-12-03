# data/ — shared datasets (ml/ and bigdata/)

```
raw/<dataset>/        downloads, never edited            (git-ignored)
interim/<dataset>/    cleaning_report.json / merge_report.json (git-ignored)
processed/<dataset>/  <dataset>_clean.parquet            (git-ignored)
catalog.yaml          every dataset: url, licence, files, checksums, rows, download date
```

Data is fetched dynamically by `ml/src/fleetsense_ml/data/download.py` (never
committed, never downloaded by hand in normal use). URLs live in `.env`
(`<NAME>_DATA_URL`, comma-separate several files); see `.env.example`.
`make data` prepares every source and writes `processed/merged/merged_clean.parquet`,
the table the tasks train on.

## Sources

| Dataset | Rows (raw) | Scraped | Origin | Licence |
|---|---|---|---|---|
| `mucars` | 101,896 | 2024 | [Mendeley Data](https://data.mendeley.com/datasets/vjrbcb2rrt/2) | CC BY 4.0 |
| `avito2025` | 22,842 (2 files) | Jul 2025 | [CarPriceMA](https://github.com/Rhaoufalkhadija/CarPriceMA), avito.ma | none stated — research use, attribution |
| `avito2026` | 12,862 | 2026 | [Piktoss](https://github.com/Piktoss/UsedCarsPricePredection-morocco), avito.ma | none stated — research use, attribution |

Every row keeps `source` and `listing_year`; **age = listing_year − year**
(per row, because sources were scraped in different years).

## Canonical schema (all sources map to it)

`make, model, year, km, fuel, gearbox, fiscal_hp, city, condition, price_mad,
sector, origin, first_owner, doors, equipment, listing_year, source`

### mucars (raw → canonical)

| Raw | Canonical | Transformation |
|---|---|---|
| `Brand` / `Model` | `make` / `model` | trimmed; spellings unified |
| `Year` | `year` | int; `"1980 ou plus ancien"` → 1980 |
| `Mileage` | `km` | bin midpoint; `"Plus de 500 000"` → 525,000 |
| `Fuel`, `Gearbox`, `Condition`, `Origin`, `First Owner` | same | restricted to the known vocabulary, else null |
| `Fiscal Power` | `fiscal_hp` | `"8 CV"` → 8; `"Plus de 41 CV"` → 42 |
| `Location` | `city` | accents kept (Tétouan) |
| `Price` | `price_mad` | int MAD; rows without price dropped |
| `Sector`, `Number of Doors`, `Equipment` | `sector`, `doors`, `equipment` | kept; equipment unused for now |
| — | `listing_date`, `description` | **absent from the v2 CSV** |

### avito2025 (French → canonical)

`Marque→make, Model→model, Année→year, kilometrage→km (same bins as MUCars),
Carburant→fuel, BoiteàV→gearbox, Puissance fiscale→fiscal_hp, Etat→condition,
Prix→price_mad ("155 000 DH"), Origine→origin, Première main→first_owner,
NBporte→doors, équipements→equipment`. **No city in this source** (null →
`__missing__` at feature time). French values mapped in
`data/cleaning.py:FRENCH_MAPS` (Manuelle→Manual, Essence→Petrol, Très bon→Very
Good, WW au Maroc→WW in Morocco, Oui/Non→Yes/No, …).

### avito2026 (already partly normalized)

`brand→make, model→model, year, mileage_km→km (exact), fuel_type→fuel,
transmission→gearbox, fiscal_power_cv→fiscal_hp, city, condition, price_dh→price_mad,
neighborhood→sector, origin, first_owner, doors`. French categorical values
mapped like avito2025.

## Cleaning (shared, `data/cleaning.py`)

1. drop rows without make/model/price; 2. unify make/model spellings (exact +
rapidfuzz, per make); 3. drop rows outside the bounds from
`tasks/resale/config.yaml`; 4. drop exact duplicates; 5. drop near-duplicates
(same normalized car). Row counts per step: `interim/<source>/cleaning_report.json`.
The merge then unifies spellings **across** sources (make, model, city) and
drops cross-source near-duplicates: `interim/merged/merge_report.json`.

Current merge (see the report for live numbers): **87,542 rows** —
mucars 63,521 + avito2026 12,178 + avito2025 11,843.
