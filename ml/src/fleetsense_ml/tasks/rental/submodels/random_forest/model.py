from sklearn.ensemble import RandomForestRegressor


def build(params: dict, seed: int, categories: list[str]):
    return RandomForestRegressor(random_state=seed, **params)
