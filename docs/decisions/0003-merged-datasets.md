# 0003 — Training on merged sources (MUCars + two avito.ma scrapes)

**Status:** accepted (2026-12-03)

## Context
MUCars alone cleans down to 63,521 rows. The user asked for bigger data; the
research (see `docs/reports/feature-1-resale.md`) found exactly two additional
**Moroccan, MAD-denominated** datasets that map to our canonical schema:

- **avito2025** — 22,842 listings scraped from avito.ma in July 2025
  (github.com/Rhaoufalkhadija/CarPriceMA). French columns, same mileage-bin
  format as MUCars. **No city column.**
- **avito2026** — 12,862 listings scraped from avito.ma in 2026
  (github.com/Piktoss/UsedCarsPricePredection-morocco). Numeric price/km, has
  city + neighborhood.

Foreign-market datasets (US Craigslist ~426k, UK ~100k, Turkey, India) were
rejected: different currencies and market structures would pollute a
Moroccan-MAD price model.

## Decision
Train on the merged dataset (`data/sources/merged`), not on MUCars alone.

1. **Provenance**: every row keeps `source` and `listing_year`; age is computed
   per row (`age = listing_year − year`), so a 2019 car listed in 2024 and one
   listed in 2026 are 5 and 7 years old respectively. At prediction time, age
   uses the current year.
2. **French → English** value mapping (gearbox, fuel, condition, origin,
   first_owner) is shared in `data/cleaning.py:FRENCH_MAPS`.
3. **Missing city in avito2025** becomes the `__missing__` category at
   feature time — the model learns it as its own level.
4. **Cross-source duplicates** (same car on two platforms) are dropped on the
   normalized key (make, model, year, km, price, city, condition, gearbox,
   fuel, fiscal_hp). Limitation: a car listed in both avito scrapes with city
   null in one and set in the other is not detected (different key); scrape
   dates one year apart make true overlap small.
5. **Licences**: MUCars is CC BY 4.0. The two GitHub scrapes state **no
   licence**; they are public research scrapes of public listings, used here
   for a non-commercial Master's project with attribution (data/README.md).
   If a licence issue is raised, drop the source from
   `sources/merged/prepare.py:SOURCES` and retrain — nothing else changes.
