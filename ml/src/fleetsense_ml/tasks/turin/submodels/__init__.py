from fleetsense_ml.tasks.turin.submodels.lightgbm import model as lightgbm
from fleetsense_ml.tasks.turin.submodels.random_forest import model as random_forest
from fleetsense_ml.tasks.turin.submodels.xgboost import model as xgboost

REGISTRY = {
    "lightgbm": lightgbm.build,
    "random_forest": random_forest.build,
    "xgboost": xgboost.build,
}
