import pandas as pd

CATEGORIES = ["make", "model", "category", "automatic"]


def features(data: pd.DataFrame) -> pd.DataFrame:
    x = data[[*CATEGORIES, "year"]].copy()
    if x.isna().any().any():
        raise ValueError("Missing vehicle features")
    for col in CATEGORIES:
        x[col] = x[col].astype(str).str.strip().str.casefold()
    x["model"] = x.make + "/" + x.model
    return x
