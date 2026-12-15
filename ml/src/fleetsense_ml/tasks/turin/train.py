"""Chronological validation, calibration and rolling one-hour-ahead evaluation."""

import numpy as np
import pandas as pd
import yaml
from sklearn.model_selection import TimeSeriesSplit

from fleetsense_ml.core import artifacts, paths
from fleetsense_ml.core.config import load_global
from fleetsense_ml.core.conformal import apply_conformal, conformal_quantile, empirical_coverage
from fleetsense_ml.core.metrics import mae, rmse
from fleetsense_ml.core.stats import friedman_test
from fleetsense_ml.tasks.turin.features import hourly, predictors, trip_starts
from fleetsense_ml.tasks.turin.submodels import REGISTRY

TASK = "turin"


def split(x: pd.DataFrame, test_days: int, calibration_days: int):
    end = x.index[-1].normalize() + pd.DateOffset(days=1)
    test = end - pd.DateOffset(days=test_days)
    cal = test - pd.DateOffset(days=calibration_days)
    return x[x.index < cal], x[(x.index >= cal) & (x.index < test)], x[x.index >= test]


def main() -> None:
    folder = paths.task_dir(TASK)
    cfg = yaml.safe_load((folder / "config.yaml").read_text())
    seed = load_global().seed
    starts = trip_starts(cfg["timezone"])
    counts = hourly(starts)
    train, cal, test = split(predictors(counts), cfg["test_days"], cfg["calibration_days"])
    y = counts.loc[train.index].to_numpy()
    folds = list(TimeSeriesSplit(n_splits=cfg["folds"], test_size=cfg["validation_hours"]).split(train))
    scores = {"weekly": [mae(y[b], train.lag_7d.iloc[b].to_numpy()) for _, b in folds]}
    fitted = {}
    for name, build in REGISTRY.items():
        params = yaml.safe_load((folder / "submodels" / name / "params.yaml").read_text())
        scores[name] = []
        for a, b in folds:
            model = build(seed, params).fit(train.iloc[a], y[a])
            pred = np.maximum(model.predict(train.iloc[b]), 0)
            scores[name].append(mae(y[b], pred))
        fitted[name] = (build(seed, params).fit(train, y), params)
    cv = {name: float(np.mean(values)) for name, values in scores.items()}
    winner = min(fitted, key=lambda name: cv[name])
    run = artifacts.new_run_id()
    actual = counts.loc[test.index].to_numpy()
    output = pd.DataFrame({"actual": actual}, index=test.index)
    results = {}
    for name in scores:
        if name == "weekly":
            calibration, pred = cal.lag_7d.to_numpy(), test.lag_7d.to_numpy()
        else:
            model, params = fitted[name]
            calibration = np.maximum(model.predict(cal), 0)
            pred = np.maximum(model.predict(test), 0)
        q = conformal_quantile(counts.loc[cal.index].to_numpy(), calibration, cfg["coverage"])
        low, high = apply_conformal(pred, q)
        output[name], output[name + "_low"], output[name + "_high"] = pred, low, high
        results[name] = {
            "cv_mae": cv[name],
            "fold_mae": scores[name],
            "mae": mae(actual, pred),
            "rmse": rmse(actual, pred),
            "coverage": empirical_coverage(actual, low, high),
            "conformal_q": float(q),
        }
        if name in fitted:
            artifacts.save_submodel_run(TASK, run, name, fitted[name][0], fitted[name][1], results[name])
    card = {
        "source": "Turin car sharing, Mendeley drtn5499j2 v1",
        "unit": "trip starts per hour",
        "features": list(train.columns),
        "rows": len(starts),
        "complete_day_trips": int(counts.sum()),
        "empty_hours": int((counts == 0).sum()),
        "hours": len(counts),
        "split_hours": [len(train), len(cal), len(test)],
        "test_start": str(test.index[0]),
        "test_end": str(test.index[-1]),
        "metrics": results[winner],
        "config": cfg,
        "seed": seed,
    }
    comparison = {"champion": winner, "submodels": results, "friedman": friedman_test(scores)}
    artifacts.save_run_metadata(TASK, run, comparison, card)
    output.to_csv(paths.runs_dir(TASK) / run / "predictions.csv", index_label="hour")
    artifacts.promote(TASK, run, winner, card)
    restored, _ = artifacts.load_champion(TASK)
    np.testing.assert_allclose(np.maximum(restored.predict(test), 0), output[winner])
    print(run, winner, card["split_hours"])
    for name, row in results.items():
        print(name, row["cv_mae"], row["mae"], row["rmse"], row["coverage"])


if __name__ == "__main__":
    main()
