from catboost import CatBoostRegressor


def build(params: dict, seed: int, categories: list[str]):
    # CatBoost copies mutable lists, which breaks sklearn's estimator cloning.
    return CatBoostRegressor(random_seed=seed, cat_features=tuple(categories), **params)
