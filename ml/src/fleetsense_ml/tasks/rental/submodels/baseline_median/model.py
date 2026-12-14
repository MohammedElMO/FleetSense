from sklearn.dummy import DummyRegressor


def build(params: dict, seed: int, categories: list[str]):
    return DummyRegressor(**params)
