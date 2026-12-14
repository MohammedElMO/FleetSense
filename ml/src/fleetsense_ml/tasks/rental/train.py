"""Train Turo-only research models. Select by training-fold MAE in MAD."""

import hashlib
import json

import numpy as np
import pandas as pd
import yaml
from sklearn.compose import ColumnTransformer, TransformedTargetRegressor
from sklearn.model_selection import KFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from fleetsense_ml.core import artifacts, paths
from fleetsense_ml.core.config import load_global
from fleetsense_ml.core.conformal import apply_conformal, conformal_quantile, empirical_coverage
from fleetsense_ml.core.metrics import mae, regression_metrics
from fleetsense_ml.core.splits import train_cal_test_split
from fleetsense_ml.core.stats import friedman_test
from fleetsense_ml.tasks.rental.features import CATEGORIES, features
from fleetsense_ml.tasks.rental.options import hybrid_options
from fleetsense_ml.tasks.rental.submodels import REGISTRY

TASK = "rental"
TARGET = "daily_mad"


def estimator(name: str, params: dict, seed: int):
    model = REGISTRY[name](params, seed, CATEGORIES)
    if name != "catboost":
        encoder = ColumnTransformer(
            [
                ("labels", OneHotEncoder(handle_unknown="ignore"), CATEGORIES),
                ("numeric", StandardScaler(), ["year"]),
            ]
        )
        model = make_pipeline(encoder, model)
    return TransformedTargetRegressor(regressor=model, func=np.log1p, inverse_func=np.expm1)


def main() -> None:
    folder = paths.task_dir(TASK)
    config = yaml.safe_load((folder / "config.yaml").read_text(encoding="utf-8"))
    seed = load_global().seed
    source = paths.processed_dir(TASK) / "turo_mad.csv"
    data = pd.read_csv(source, keep_default_na=False)
    options = hybrid_options(data)
    if not data.listing_id.is_unique or not data[TARGET].gt(0).all():
        raise ValueError("Expected unique listings and positive prices")
    train, cal, test = train_cal_test_split(data, **config["split"], seed=seed)
    x, y = features(train), train[TARGET].to_numpy()
    folds = list(KFold(config["folds"], shuffle=True, random_state=seed).split(x))
    run = artifacts.new_run_id()
    scores: dict[str, list[float]] = {}
    results = {}
    models = {}
    for name in REGISTRY:
        params = yaml.safe_load((folder / "submodels" / name / "params.yaml").read_text())
        model = estimator(name, params, seed)
        scores[name] = []
        for fit, valid in folds:
            model.fit(x.iloc[fit], y[fit])
            scores[name].append(mae(y[valid], model.predict(x.iloc[valid])))
        results[name] = {"cv_mae": float(np.mean(scores[name])), "fold_mae": scores[name]}
        print(name, results[name], flush=True)
        models[name] = (model.fit(x, y), params)
    winner = min(scores, key=lambda key: float(np.mean(scores[key])))
    for name, (model, params) in models.items():
        predictions = model.predict(features(test))
        results[name]["test"] = regression_metrics(test[TARGET].to_numpy(), predictions)
        artifacts.save_submodel_run(TASK, run, name, model, params, results[name])
    champion = models[winner][0]
    q = conformal_quantile(cal[TARGET].to_numpy(), champion.predict(features(cal)), config["coverage"])
    estimates = champion.predict(features(test))
    low, high = apply_conformal(estimates, q)
    profile = {
        "quantiles": data[TARGET].quantile([0, 0.25, 0.5, 0.75, 0.95, 0.99, 1]).to_dict(),
        "categories": data.groupby("category")[TARGET].agg(["count", "median"]).to_dict("index"),
        "unique": features(data).nunique().to_dict(),
        "year_range": [int(data.year.min()), int(data.year.max())],
    }
    card = {
        "source": "Turo vehicle factors applied to TipCar city medians. Metrics cover US listings only.",
        "reference_mad": float(np.median(champion.predict(x))),
        "fx_date": str(data.fx_date.iloc[0]),
        "mad_per_usd": float(data.mad_per_usd.iloc[0]),
        "currency": "MAD",
        "features": list(x.columns),
        "metrics": results[winner]["test"],
        "conformal_q": float(q),
        "coverage_target": config["coverage"],
        "coverage_test": empirical_coverage(test[TARGET].to_numpy(), low, high),
        "median_interval_width": float(np.median(high - low)),
        "profile": profile,
        "split_sizes": [len(d) for d in (train, cal, test)],
        "dataset_sha256": hashlib.sha256(source.read_bytes()).hexdigest(),
    }
    comparison = {"champion": winner, "submodels": results, "friedman": friedman_test(scores)}
    artifacts.save_run_metadata(TASK, run, comparison, {"seed": seed, "config": config, **card})
    artifacts.promote(TASK, run, winner, {**card, "options": options})
    restored, _ = artifacts.load_champion(TASK)
    np.testing.assert_allclose(restored.predict(features(test)), estimates)
    print(json.dumps({"winner": winner, "run": run, "metrics": card["metrics"]}))


if __name__ == "__main__":
    main()
