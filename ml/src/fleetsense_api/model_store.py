"""Loads and caches the champion of each registered task. The API never trains."""

from typing import Any

from fleetsense_ml.core import artifacts
from fleetsense_ml.core.logging import get_logger
from fleetsense_ml.tasks.rental.predict import RentalPredictor
from fleetsense_ml.tasks.resale.predict import ResalePredictor

logger = get_logger(__name__)

# task name -> predictor factory (model, card) -> predictor object
PREDICTORS = {
    "rental": RentalPredictor,
    "resale": ResalePredictor.from_champion,
}


class ModelStore:
    """Loaded once at startup (lifespan). Missing champions are recorded, not fatal."""

    def __init__(self) -> None:
        self.predictors: dict[str, Any] = {}
        self.errors: dict[str, str] = {}

    def load_all(self) -> None:
        for task, factory in PREDICTORS.items():
            try:
                model, card = artifacts.load_champion(task)
                self.predictors[task] = factory(model, card)
                logger.info("loaded champion for %r: %s", task, self.predictors[task].model_version)
            except FileNotFoundError as exc:
                self.errors[task] = str(exc)
                logger.warning("no champion for %r: %s", task, exc)

    def get(self, task: str) -> Any:
        """The predictor for a task, or None if its champion is missing."""
        return self.predictors.get(task)

    def loaded_models(self) -> dict[str, str]:
        return {task: p.model_version for task, p in self.predictors.items()}
