"""MUCars cleaning — thin wrapper over the shared data/cleaning.py.

Kept as the source's public cleaning API (rules live in one place for all sources).
"""

from fleetsense_ml.data.cleaning import (  # noqa: F401
    FUZZY_THRESHOLD,
    NEAR_DUP_COLUMNS,
    clean,
    unify_spellings,
    write_report,
)
