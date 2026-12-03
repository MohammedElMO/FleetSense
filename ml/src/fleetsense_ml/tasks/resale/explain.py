"""SHAP global importance (top 10) for the champion, when it is a tree model.

uv run python -m fleetsense_ml.tasks.resale.explain [run_id] [submodel]
"""

import sys
from typing import Any

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator
from sklearn.compose import TransformedTargetRegressor
from sklearn.pipeline import Pipeline

from fleetsense_ml.core.logging import get_logger
from fleetsense_ml.tasks.resale.submodels.catboost.model import CatBoostNative

logger = get_logger(__name__)

SAMPLE_SIZE = 2000


def _unwrap_tree(model: BaseEstimator) -> tuple[Any, Any] | None:
    """Return (tree_estimator, transform_fn) or None if not a tree model."""
    if isinstance(model, CatBoostNative):
        return model.model_, model._prepare
    if isinstance(model, Pipeline):
        prep = model.named_steps.get("prep")
        ttr = model.named_steps.get("model")
        if prep is not None and isinstance(ttr, TransformedTargetRegressor):
            est = ttr.regressor_
            if hasattr(est, "feature_importances_"):
                return est, prep.transform
    return None


def shap_top10(model: BaseEstimator, X: pd.DataFrame, top: int = 10) -> list[dict[str, Any]] | None:
    """Mean |SHAP| per feature on a sample; None when the champion is not a tree."""
    unwrapped = _unwrap_tree(model)
    if unwrapped is None:
        logger.info("champion is not a tree model; skipping SHAP")
        return None
    est, transform = unwrapped
    try:
        import shap

        sample = X.sample(n=min(SAMPLE_SIZE, len(X)), random_state=0)
        Xt = transform(sample)
        if isinstance(Xt, np.ndarray):
            # transform is a bound method; feature names live on the estimator itself
            prep_obj = getattr(transform, "__self__", None)
            names_fn = getattr(prep_obj, "get_feature_names_out", None)
            if names_fn:
                try:
                    # strip transformer prefix: "cat__make" → "make"
                    columns = [n.split("__", 1)[-1] for n in names_fn()]
                except Exception:
                    columns = [f"f{i}" for i in range(Xt.shape[1])]
            else:
                columns = [f"f{i}" for i in range(Xt.shape[1])]
            Xt = pd.DataFrame(Xt, columns=columns)
        explainer = shap.TreeExplainer(est)
        values = explainer.shap_values(Xt)
        importance = np.abs(values).mean(axis=0)
        order = np.argsort(importance)[::-1][:top]
        return [{"feature": str(Xt.columns[i]), "mean_abs_shap": float(importance[i])} for i in order]
    except Exception as exc:
        logger.warning("SHAP failed: %s", exc)
        return None


def main() -> None:
    from fleetsense_ml.core import artifacts

    run_id = sys.argv[1] if len(sys.argv) > 1 else artifacts.list_runs("resale")[-1]
    submodel = sys.argv[2] if len(sys.argv) > 2 else None
    import joblib

    from fleetsense_ml.core import paths

    if submodel is None:
        card = artifacts.load_run_comparison("resale", run_id)
        submodel = card["champion"]
    model = joblib.load(paths.runs_dir("resale") / run_id / submodel / "model.joblib")

    from fleetsense_ml.core.config import load_task
    from fleetsense_ml.tasks.resale.dataset import load_training_table

    X, _ = load_training_table(load_task("resale"))
    print(shap_top10(model, X))


if __name__ == "__main__":
    main()
