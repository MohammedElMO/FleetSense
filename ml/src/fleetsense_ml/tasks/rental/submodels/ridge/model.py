from sklearn.linear_model import Ridge


def build(params: dict, seed: int, categories: list[str]):
    return Ridge(**params)
