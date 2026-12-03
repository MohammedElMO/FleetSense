# sources/getaround/ — Getaround rental listings (placeholder)

**Feature:** 3 (Rental Price Estimator). **Status:** not started.

To add this dataset, follow `docs/adding-a-model.md` § datasets:

1. Add `GETAROUND_DATA_URL` to `.env` / `.env.example`.
2. Copy the `mucars/` folder shape: `fetch.py` (`ensure_downloaded()` via the
   generic `data/download.py`), `load.py` (raw → canonical columns),
   `clean.py`, `schema.py` (pandera), `prepare.py`.
3. Output goes to `data/processed/getaround/`.
