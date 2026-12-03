"""Entry point: avito2025 (CarPriceMA) -> Parquet."""

from fleetsense_ml.data.prepare import prepare_source
from fleetsense_ml.data.sources.avito2025.load import load_raw


def prepare():
    return prepare_source("avito2025", load_raw)


def main() -> None:
    prepare()


if __name__ == "__main__":
    main()
