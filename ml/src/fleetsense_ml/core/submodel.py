"""SubModel protocol + registry helpers.

A submodel is one algorithm tried for a task. It lives in
`tasks/<task>/submodels/<name>/` with:
  - model.py    exposing NAME, build(params), search_space(trial)
  - params.yaml defaults + tuning on/off

build() must return ONE sklearn-compatible object that includes preprocessing,
so the saved file transforms inputs exactly as training did.
"""

from collections.abc import Callable
from importlib import import_module
from typing import Any, Protocol, runtime_checkable

from sklearn.base import BaseEstimator


@runtime_checkable
class SubModel(Protocol):
    NAME: str

    def build(self, params: dict[str, Any]) -> BaseEstimator: ...

    def search_space(self, trial: Any) -> dict[str, Any]: ...


def load_registry(task: str) -> dict[str, Any]:
    """Import tasks.<task>.submodels and return its REGISTRY dict."""
    module = import_module(f"fleetsense_ml.tasks.{task}.submodels")
    registry: dict[str, Any] = module.REGISTRY
    for name, sub in registry.items():
        if name != sub.NAME:
            raise ValueError(f"Registry key {name!r} != module NAME {sub.NAME!r}")
    return registry


def load_params(task: str, name: str) -> dict[str, Any]:
    """Default params for one submodel from its params.yaml."""
    import yaml

    from fleetsense_ml.core import paths

    path = paths.task_dir(task) / "submodels" / name / "params.yaml"
    if not path.exists():
        return {}
    with path.open(encoding="utf-8") as f:
        return yaml.safe_load(f) or {}


def get_search_space(task: str, name: str) -> Callable[[Any], dict[str, Any]]:
    return load_registry(task)[name].search_space
