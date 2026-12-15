from lightgbm import LGBMRegressor


def build(params: dict, seed: int, categories: list[str]):
    return LGBMRegressor(random_state=seed, **params)
