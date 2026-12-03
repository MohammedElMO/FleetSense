"""avito2026 — 12,862 avito.ma listings scraped in 2026 (Piktoss repo).

Files:
  load.py    — maps raw CSV columns to canonical schema (the only source-specific code)
  prepare.py — entry point: download → load → clean (shared) → Parquet

Shared cleaning lives in data/cleaning.py; schemas in data/schemas.py.
"""
