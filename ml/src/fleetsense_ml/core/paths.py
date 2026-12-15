"""All filesystem paths in one place.

Resolution order: environment variable first (set in .env / docker-compose),
then a default relative to the repository root, discovered by walking up from
this file until `ml/pyproject.toml` is found. Nothing else in the codebase may
hard-code a path.
"""

import os
from pathlib import Path

import fleetsense_ml


def _discover_repo_root() -> Path:
    for parent in Path(__file__).resolve().parents:
        if (parent / "ml" / "pyproject.toml").exists():
            return parent
    # Installed as a wheel outside the repo (e.g. Docker): env vars must be set.
    return Path.cwd()


_REPO_ROOT = _discover_repo_root()


def repo_root() -> Path:
    return Path(os.environ.get("FLEETSENSE_ROOT", _REPO_ROOT))


def package_dir() -> Path:
    """Where fleetsense_ml lives (src layout and installed wheel both work)."""
    return Path(fleetsense_ml.__file__).resolve().parent


def task_dir(task: str) -> Path:
    return package_dir() / "tasks" / task


def data_dir() -> Path:
    return Path(os.environ.get("DATA_DIR", repo_root() / "data"))


def raw_dir(dataset: str) -> Path:
    return data_dir() / "raw" / dataset


def interim_dir(dataset: str) -> Path:
    return data_dir() / "interim" / dataset


def processed_dir(dataset: str) -> Path:
    return data_dir() / "processed" / dataset


def artifacts_dir() -> Path:
    return Path(os.environ.get("ARTIFACTS_DIR", repo_root() / "ml" / "artifacts"))


def task_artifacts(task: str) -> Path:
    local = artifacts_dir() / task
    # Only the read-only API container opts in. Trainers always write locally.
    snapshot = os.environ.get("FLEETSENSE_SNAPSHOT")
    if snapshot and not (local / "champion").is_dir():
        return Path(snapshot) / task
    return local


def runs_dir(task: str) -> Path:
    return task_artifacts(task) / "runs"


def champion_dir(task: str) -> Path:
    return task_artifacts(task) / "champion"


def mlruns_dir() -> Path:
    return Path(os.environ.get("MLFLOW_TRACKING_URI", repo_root() / "ml" / "mlruns"))


def configs_dir() -> Path:
    return repo_root() / "ml" / "configs"
