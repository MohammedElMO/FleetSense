"""Resale-specific features, on top of the shared features/vehicle.py.

Defines the feature columns every submodel consumes and the sklearn
preprocessing blocks they are built from, so all submodels see identical data.
"""

import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder, StandardScaler

from fleetsense_ml.core.config import TaskConfig
from fleetsense_ml.features.vehicle import add_vehicle_features

CATEGORICAL_FEATURES = [
    "make",
    "model",
    "fuel",
    "gearbox",
    "condition",
    "city",
    "origin",
    "first_owner",
]
NUMERIC_FEATURES = ["age", "km", "km_per_age", "fiscal_hp", "doors"]
FEATURE_COLUMNS = CATEGORICAL_FEATURES + NUMERIC_FEATURES

MISSING_CATEGORY = "__missing__"


def build_training_table(df: pd.DataFrame, config: TaskConfig) -> tuple[pd.DataFrame, pd.Series]:
    """Processed parquet -> (X, y). Adds age / km_per_age, selects the columns.

    Age uses each row's own listing_year (sources scraped in different years);
    rows without one fall back to the task's reference_year.
    """
    if "listing_year" in df.columns:
        reference: pd.Series | int = df["listing_year"].fillna(config.reference_year)
    else:
        reference = config.reference_year
    df = add_vehicle_features(df, reference)
    X = df[FEATURE_COLUMNS].copy()
    y = df[config.target].astype(float)
    return X, y


def car_to_frame(car: dict, reference_year: int, as_of_year: int) -> pd.DataFrame:
    """One API request -> a one-row feature DataFrame (same columns as training)."""
    row = {col: car.get(col) for col in CATEGORICAL_FEATURES}
    age = max(as_of_year - float(car["year"]), 0)
    km = float(car["km"])
    row.update(
        {
            "age": age,
            "km": km,
            "km_per_age": km / max(age, 1),
            "fiscal_hp": car.get("fiscal_hp"),
            "doors": car.get("doors"),
        }
    )
    return pd.DataFrame([row], columns=FEATURE_COLUMNS)


def categorical_block(encoding: str) -> Pipeline:
    """Impute missing categories, then one-hot or ordinal-encode them."""
    if encoding == "onehot":
        encoder = OneHotEncoder(handle_unknown="ignore", min_frequency=5, sparse_output=True)
    elif encoding == "ordinal":
        encoder = OrdinalEncoder(
            handle_unknown="use_encoded_value", unknown_value=-1, encoded_missing_value=-1
        )
    else:
        raise ValueError(f"unknown encoding {encoding!r}")
    return Pipeline(
        [
            ("impute", SimpleImputer(strategy="constant", fill_value=MISSING_CATEGORY)),
            ("encode", encoder),
        ]
    )


def numeric_block(scale: bool = False, impute: bool = True) -> Pipeline:
    steps: list[tuple[str, object]] = []
    if impute:
        steps.append(("impute", SimpleImputer(strategy="median")))
    if scale:
        steps.append(("scale", StandardScaler()))
    return Pipeline(steps) if steps else Pipeline([("passthrough", "passthrough")])


def make_preprocessor(
    encoding: str, scale_numeric: bool = False, impute_numeric: bool = True
) -> ColumnTransformer:
    return ColumnTransformer(
        [
            ("cat", categorical_block(encoding), CATEGORICAL_FEATURES),
            ("num", numeric_block(scale_numeric, impute_numeric), NUMERIC_FEATURES),
        ]
    )
