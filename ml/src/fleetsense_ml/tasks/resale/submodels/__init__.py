"""Submodel registry for the resale task.

Adding an algorithm = one folder under submodels/ (model.py + params.yaml)
+ one line here.
"""

from fleetsense_ml.tasks.resale.submodels.baseline_median import model as baseline_median
from fleetsense_ml.tasks.resale.submodels.catboost import model as catboost
from fleetsense_ml.tasks.resale.submodels.lightgbm import model as lightgbm
from fleetsense_ml.tasks.resale.submodels.random_forest import model as random_forest
from fleetsense_ml.tasks.resale.submodels.ridge import model as ridge

REGISTRY = {
    baseline_median.NAME: baseline_median,
    ridge.NAME: ridge,
    random_forest.NAME: random_forest,
    lightgbm.NAME: lightgbm,
    catboost.NAME: catboost,
}
