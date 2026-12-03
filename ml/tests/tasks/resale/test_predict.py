"""The predictor's business rules: ranges, monotonic curve, honest warnings."""

import numpy as np

from fleetsense_ml.tasks.resale.predict import ResalePredictor
from fleetsense_ml.tasks.resale.schemas import ResaleRequest


class IncreasingModel:
    """A deliberately broken model whose value goes UP with age."""

    def predict(self, frame):
        return np.array([100_000 + 10_000 * float(frame["age"].iloc[0])])


class FlatModel:
    def predict(self, frame):
        return np.array([100_000.0])


def _card(**over):
    card = {
        "run_id": "testrun",
        "submodel": "stub",
        "conformal_q": 0.2,
        "currency": "MAD",
        "options": {
            "makes": ["Dacia"],
            "models_by_make": {"Dacia": ["Sandero"]},
            "defaults": {
                "condition": "Good",
                "origin": "WW in Morocco",
                "first_owner": "No",
                "doors": 5,
                "km_per_year": 30000,
            },
        },
    }
    card.update(over)
    return card


def _car(**over):
    base = dict(
        make="Dacia",
        model="Sandero",
        year=2019,
        km=80_000,
        fuel="Diesel",
        gearbox="Manual",
        fiscal_hp=6,
        city="Casablanca",
    )
    base.update(over)
    return ResaleRequest(**base)


def test_curve_never_goes_up_and_warns(task_config):
    predictor = ResalePredictor(IncreasingModel(), _card(), task_config)
    resp = predictor.predict(_car(years_ahead=5), as_of_year=2024)
    values = [p.value for p in resp.curve]
    assert values == sorted(values, reverse=True)
    assert any("capped" in w for w in resp.warnings)


def test_range_brackets_value(task_config):
    predictor = ResalePredictor(FlatModel(), _card(), task_config)
    resp = predictor.predict(_car(years_ahead=2), as_of_year=2024)
    for point in [resp.current, *resp.curve]:
        assert point.low <= point.value <= point.high
    assert len(resp.curve) == 3  # years_ahead=2 -> 0,1,2
    assert resp.currency == "MAD"
    assert resp.model_version == "testrun/stub"


def test_unseen_make_and_model_warn(task_config):
    predictor = ResalePredictor(FlatModel(), _card(), task_config)
    resp = predictor.predict(_car(make="Tesla", model="Model 3"), as_of_year=2024)
    assert any("Tesla" in w for w in resp.warnings)

    resp2 = predictor.predict(_car(model="Duster"), as_of_year=2024)
    assert any("Duster" in w for w in resp2.warnings)
    assert not resp2.warnings[0].startswith("make")


def test_km_grows_along_the_curve(task_config):
    predictor = ResalePredictor(FlatModel(), _card(), task_config)
    resp = predictor.predict(_car(years_ahead=3, km_per_year=20_000), as_of_year=2024)
    kms = [p.km for p in resp.curve]
    assert kms == [80_000, 100_000, 120_000, 140_000]
