"""Manual champion choice: promote one submodel of one run.

uv run python -m fleetsense_ml.tasks.resale.promote --run <id> --submodel <name>
(or: make promote RUN=<id> SUBMODEL=<name>)
"""

import argparse
import json
from datetime import UTC, datetime
from typing import Any

from fleetsense_ml.core import artifacts, paths
from fleetsense_ml.core.config import load_global, load_task
from fleetsense_ml.core.logging import get_logger
from fleetsense_ml.tasks.resale.dataset import load_clean_df
from fleetsense_ml.tasks.resale.train import TASK, build_options, data_stats

logger = get_logger(__name__)


def rebuild_model_card(run_id: str, submodel: str) -> dict[str, Any]:
    """Model card for a manual promotion: metrics from the run, options fresh."""
    config = load_task(TASK)
    gconfig = load_global()
    run_dir = paths.runs_dir(TASK) / run_id
    metrics = json.loads((run_dir / submodel / "metrics.json").read_text())
    comparison = artifacts.load_run_comparison(TASK, run_id)
    df = load_clean_df()
    return {
        "trained_at": datetime.now(UTC).isoformat(timespec="seconds"),
        "promoted_manually": True,
        "currency": gconfig.currency,
        "target": config.target,
        "log_target": config.log_target,
        "reference_year": config.reference_year,
        "default_km_per_year": config.default_km_per_year,
        "years_ahead_max": config.years_ahead_max,
        "conformal_coverage_target": config.conformal_coverage,
        "metrics": metrics["test"],
        "conformal_q": metrics["conformal_q"],
        "conformal_coverage_test": metrics["conformal_coverage_test"],
        "groupkfold_mae": metrics["groupkfold_mae"],
        "cv_mae_mean": comparison["submodels"][submodel]["cv_mae_mean"],
        "comparison": comparison,
        "shap_top10": None,  # run `python -m fleetsense_ml.tasks.resale.explain` if needed
        "options": build_options(df, config),
        "data_stats": data_stats(df, 0, 0, 0),
    }


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description="Promote a run/submodel to champion.")
    parser.add_argument("--run", required=True, help="run id (see ml/artifacts/resale/runs/)")
    parser.add_argument("--submodel", required=True, help="submodel name")
    args = parser.parse_args(argv)

    card = rebuild_model_card(args.run, args.submodel)
    artifacts.promote(TASK, args.run, args.submodel, card)
    logger.info("champion is now %s/%s", args.run, args.submodel)


if __name__ == "__main__":
    main()
