def build(seed: int, params: dict):
    from lightgbm import LGBMRegressor

    return LGBMRegressor(random_state=seed, **params)
