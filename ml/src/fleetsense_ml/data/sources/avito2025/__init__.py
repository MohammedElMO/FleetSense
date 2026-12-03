"""avito2025 — 22,842 avito.ma listings scraped in July 2025 (CarPriceMA repo).

Files:
  load.py    — maps raw CSV columns to canonical schema (the only source-specific code)
  prepare.py — entry point: download → load → clean (shared) → Parquet

Shared cleaning lives in data/cleaning.py; schemas in data/schemas.py.
"""
