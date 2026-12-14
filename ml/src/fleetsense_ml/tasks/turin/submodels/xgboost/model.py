def build(seed: int, params: dict):
    from xgboost import XGBRegressor

    return XGBRegressor(random_state=seed, **params)
