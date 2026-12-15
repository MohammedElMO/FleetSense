"""Backtest seasonal travel intensity on UK routes to Moroccan airports."""

import hashlib
import json

import numpy as np
import pandas as pd
import yaml

from fleetsense_ml.core import artifacts, paths
from fleetsense_ml.tasks.demand.download import TASK, periods


def monthly_totals(period: str) -> dict[str, int]:
    source = paths.raw_dir("uk_caa") / f"{period}.csv"
    table = pd.read_csv(source, encoding="latin1", dtype={"this_period": str})
    if set(table.this_period) != {period}:
        raise ValueError(f"Mismatched CAA month {period}")
    routes = table.loc[table.foreign_country == "MOROCCO"]
    if routes.empty or routes.duplicated(["UK_airport", "foreign_airport"]).any():
        raise ValueError(f"Missing or duplicated routes in {period}")
    passengers = routes.total_pax_this_period
    if passengers.isna().any() or (passengers < 0).any():
        raise ValueError(f"Invalid counts in {period}")
    return routes.groupby("foreign_airport").total_pax_this_period.sum().to_dict()


def profile(counts: np.ndarray, days: np.ndarray) -> dict:
    """Normalize each 12-month block separately to remove year-on-year growth."""
    if len(counts) != 48 or np.any(counts <= 0) or not np.isfinite(counts).all():
        raise ValueError("Four complete years of positive traffic required")
    daily = (counts / days).reshape(4, 12)
    index = daily / daily.mean(axis=1, keepdims=True) * 100
    actual = index[-1]
    # Fixed 3-year seasonal mean, evaluated once on the fourth year.
    errors = np.abs(index[:3].mean(axis=0) - actual)
    prediction = index[-3:].mean(axis=0)
    # Descriptive spread only. These four years do not support a coverage claim.
    return {
        "mae": float(errors.mean()),
        "flat_mae": float(np.abs(actual - 100).mean()),
        "seasonal_naive_mae": float(np.abs(actual - index[-2]).mean()),
        "points": [
            {
                "index": round(float(prediction[i]), 1),
                "low": round(float(index[:, i].min()), 1),
                "high": round(float(index[:, i].max()), 1),
                "passengers": int(counts[-12 + i]),
                "observed": round(float(actual[i]), 1),
            }
            for i in range(12)
        ],
    }


def main() -> None:
    months = periods()
    dates = pd.to_datetime(months, format="%Y%m")
    cfg = yaml.safe_load((paths.task_dir(TASK) / "config.yaml").read_text(encoding="utf-8"))
    traffic = pd.DataFrame([monthly_totals(m) for m in months], index=months)
    output = paths.processed_dir(TASK)
    output.mkdir(parents=True, exist_ok=True)
    traffic.to_csv(output / "traffic.csv", index_label="month")
    cities = []
    for airport, city in cfg["airports"].items():
        if airport not in traffic or not traffic[airport].gt(0).all():
            continue
        summary = profile(traffic[airport].to_numpy(), dates.days_in_month.to_numpy())
        for point, month in zip(summary["points"], dates[-12:], strict=True):
            point["month"] = month.month
            point["observed_month"] = month.strftime("%Y-%m")
        summary["points"].sort(key=lambda p: p["month"])
        cities.append({"city": city, "airport": airport, **summary})
    if not cities:
        raise ValueError("No complete CAA series")
    run = artifacts.new_run_id()
    report = {
        "run_id": run,
        "first": dates[0].strftime("%Y-%m"),
        "last": dates[-1].strftime("%Y-%m"),
        "year": dates[-1].year + 1,
        "cities": cities,
    }
    sources = []
    for month in months:
        file = paths.raw_dir("uk_caa") / f"{month}.csv"
        sources.append(
            {
                "month": month,
                "url": file.with_suffix(".url.txt").read_text(encoding="utf-8"),
                "sha256": hashlib.sha256(file.read_bytes()).hexdigest(),
            }
        )
    artifacts.save_run_metadata(TASK, run, report, {"sources": sources, "config": cfg})
    dest = paths.champion_dir(TASK)
    dest.mkdir(parents=True, exist_ok=True)
    temporary = dest / "forecast.tmp"
    temporary.write_text(json.dumps(report, indent=2), encoding="utf-8")
    temporary.replace(dest / "forecast.json")
    print(f"Prepared {len(cities)} markets for {report['year']}")


if __name__ == "__main__":
    main()
