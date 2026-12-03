"""Entry point: download MUCars if missing -> load -> clean -> validate -> Parquet.

uv run python -m fleetsense_ml.data.sources.mucars.prepare     (or `make data`)
"""

from fleetsense_ml.core.logging import get_logger
from fleetsense_ml.data.prepare import prepare_source
from fleetsense_ml.data.sources.mucars.load import load_raw

logger = get_logger(__name__)


def prepare():
    return prepare_source("mucars", load_raw)


def main() -> None:
    prepare()


if __name__ == "__main__":
    main()
