"""Read/write data/catalog.yaml — the record of what was downloaded, when, from where."""

from pathlib import Path
from typing import Any

import yaml

from fleetsense_ml.core import paths


def catalog_path() -> Path:
    return paths.data_dir() / "catalog.yaml"


def load_catalog() -> dict[str, Any]:
    path = catalog_path()
    if not path.exists():
        return {"datasets": {}}
    with path.open(encoding="utf-8") as f:
        return yaml.safe_load(f) or {"datasets": {}}


def save_catalog(catalog: dict[str, Any]) -> None:
    with catalog_path().open("w", encoding="utf-8") as f:
        yaml.safe_dump(catalog, f, sort_keys=False, allow_unicode=True)


def get_entry(name: str) -> dict[str, Any]:
    return load_catalog().get("datasets", {}).get(name, {})


def update_entry(name: str, entry: dict[str, Any]) -> None:
    catalog = load_catalog()
    catalog.setdefault("datasets", {})
    merged = {**catalog["datasets"].get(name, {}), **entry}
    catalog["datasets"][name] = merged
    save_catalog(catalog)
