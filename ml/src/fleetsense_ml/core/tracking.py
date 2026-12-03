"""MLflow wrapper. Tracking must never break training: any failure is a warning."""

from typing import Any

from fleetsense_ml.core import paths
from fleetsense_ml.core.logging import get_logger

logger = get_logger(__name__)


class Tracker:
    """Thin MLflow run wrapper; no-ops gracefully if MLflow is unavailable."""

    def __init__(self, experiment: str, enabled: bool = True):
        self._mlflow = None
        if not enabled:
            return
        try:
            import mlflow

            mlflow.set_tracking_uri(paths.mlruns_dir().as_uri())
            mlflow.set_experiment(experiment)
            self._mlflow = mlflow
        except Exception as exc:  # pragma: no cover - depends on environment
            logger.warning("MLflow disabled: %s", exc)

    def log_submodel(
        self,
        run_id: str,
        submodel: str,
        params: dict[str, Any],
        metrics: dict[str, float],
        extra: dict[str, Any] | None = None,
    ) -> None:
        if self._mlflow is None:
            return
        try:
            with self._mlflow.start_run(run_name=f"{run_id}/{submodel}"):
                self._mlflow.log_params({f"params.{k}": v for k, v in params.items()})
                self._mlflow.log_params({"run_id": run_id, "submodel": submodel})
                self._mlflow.log_metrics(metrics)
                for key, value in (extra or {}).items():
                    self._mlflow.set_tag(key, str(value))
        except Exception as exc:  # pragma: no cover
            logger.warning("MLflow logging failed for %s: %s", submodel, exc)
