# 0002 — MUCars column interpretations (assumptions made explicit)

**Status:** accepted (2026-12-03)

The MUCars CSV does not document every value format. What we assumed, and where
it is implemented (`data/sources/mucars/load.py`):

1. **Mileage is a bin, not a number** (`"100 000 - 109 999"`). We use the **bin
   midpoint** (104,999.5). The open bin `"Plus de 500 000"` becomes **525,000**
   (lower bound + half the width of the top closed bins, 50k). Consequence: km
   is approximate for every row; documented on the feature's About tab.
2. **`"1980 ou plus ancien"`** (year) → **1980**.
3. **Fiscal power** `"8 CV"` → 8; `"Plus de 41 CV"` → **42** (smallest integer
   above the bound).
4. **Price is the listing (asking) price in MAD**, not a transaction price.
   Rows without a price (25,483 of 101,896) are dropped from training.
5. **`reference_year: 2024`** — listings were scraped in 2024, so
   `age = 2024 − year` at training time. At prediction time age uses the
   current year (the car really is older). Superseded per-row by
   `listing_year` when several sources are merged (see 0003).
6. **No `listing_date` / `description` columns** exist in the v2 CSV although
   the dataset page mentions text; we keep `equipment` unused for later.
7. Rows whose categorical values fall outside the observed vocabulary (e.g. a
   mileage bin in the `Fuel` column — column-shifted rows) get null for that
   field; rows missing make/model/price are dropped.
