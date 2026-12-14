from fleetsense_ml.tasks.rental.submodels.baseline_median import model as baseline_median
from fleetsense_ml.tasks.rental.submodels.catboost import model as catboost
from fleetsense_ml.tasks.rental.submodels.lightgbm import model as lightgbm
from fleetsense_ml.tasks.rental.submodels.random_forest import model as random_forest
from fleetsense_ml.tasks.rental.submodels.ridge import model as ridge

REGISTRY = {
    "baseline_median": baseline_median.build,
    "catboost": catboost.build,
    "lightgbm": lightgbm.build,
    "random_forest": random_forest.build,
    "ridge": ridge.build,
}
