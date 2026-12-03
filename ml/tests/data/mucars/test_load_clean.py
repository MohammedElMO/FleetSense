import numpy as np
import pandas as pd
import pandera.errors
import pytest

from fleetsense_ml.data.sources.mucars import clean as clean_mod
from fleetsense_ml.data.sources.mucars import load as load_mod
from fleetsense_ml.data.sources.mucars.schema import CLEAN_SCHEMA, RAW_SCHEMA


def test_parsers():
    assert load_mod.parse_km("100 000 - 109 999") == 104_999.5  # bin midpoint
    assert load_mod.parse_km("Plus de 500 000") == 525_000
    assert np.isnan(load_mod.parse_km("garbage"))
    assert load_mod.parse_fiscal_hp("8 CV") == 8
    assert load_mod.parse_fiscal_hp("Plus de 41 CV") == 42
    assert load_mod.parse_year("1980 ou plus ancien") == 1980
    assert load_mod.parse_year("2015") == 2015


def test_load_raw_maps_canonical_columns(raw_like_df, tmp_path):
    raw_like_df.to_csv(tmp_path / "cars_dataframe.csv", index=False)
    df = load_mod.load_raw(tmp_path)
    assert list(df.columns) == load_mod.CANONICAL_COLUMNS
    assert df.loc[0, "km"] == 104_999.5
    assert df.loc[3, "year"] == 1980
    assert pd.isna(df.loc[5, "fuel"])  # value outside the known set -> null
    RAW_SCHEMA.validate(df, lazy=True)


def test_clean_rules(raw_like_df, tmp_path, task_config):
    raw_like_df.to_csv(tmp_path / "cars_dataframe.csv", index=False)
    df = load_mod.load_raw(tmp_path)
    cleaned, report = clean_mod.clean(df, task_config)

    # row without price is dropped; row without make is dropped
    # rows 0/1 become identical after spelling unification -> exact duplicate
    assert len(cleaned) == 3
    # "Dacia" and "DACIA" are unified
    assert set(cleaned["make"]) == {"Dacia", "Renault", "Peugeot"}
    assert report["drop_exact_duplicates"]["dropped"] == 1
    # every step reports rows before/after
    for step in report.values():
        assert step["rows_after"] <= step["rows_before"]
    CLEAN_SCHEMA.validate(cleaned, lazy=True)


def test_clean_drops_out_of_bounds(raw_like_df, tmp_path, task_config):
    raw_like_df.loc[0, "Price"] = "99999999"  # above the price bound
    raw_like_df.to_csv(tmp_path / "cars_dataframe.csv", index=False)
    df = load_mod.load_raw(tmp_path)
    cleaned, report = clean_mod.clean(df, task_config)
    assert report["drop_out_of_bounds"]["dropped"] >= 1
    assert cleaned["price_mad"].max() <= task_config.bounds.price_mad[1]


def test_schema_fails_on_broken_data(clean_df):
    broken = clean_df.drop(columns=["price_mad"])
    with pytest.raises((pandera.errors.SchemaError, pandera.errors.SchemaErrors)):
        CLEAN_SCHEMA.validate(broken, lazy=True)
