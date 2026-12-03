"""Entry point: avito2026 (Piktoss) -> Parquet."""

from fleetsense_ml.data.prepare import prepare_source
from fleetsense_ml.data.sources.avito2026.load import load_raw


def prepare():
    return prepare_source("avito2026", load_raw)


def main() -> None:
    prepare()


if __name__ == "__main__":
    main()
