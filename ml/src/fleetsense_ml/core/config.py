"""YAML -> pydantic settings. Parameters live in YAML, never in code."""

from pathlib import Path

import yaml
from pydantic import BaseModel, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

from fleetsense_ml.core import paths


class EnvSettings(BaseSettings):
    """Environment (.env) settings: dataset URLs and directories.

    Adding a dataset = one `<NAME>_DATA_URL` variable here + one
    `data/sources/<name>/` folder.
    """

    model_config = SettingsConfigDict(
        env_file=paths.repo_root() / ".env", env_file_encoding="utf-8", extra="ignore"
    )

    data_dir: Path = paths.data_dir()
    artifacts_dir: Path = paths.artifacts_dir()
    mucars_data_url: str | None = None
    avito2025_data_url: str | None = None
    avito2026_data_url: str | None = None
    getaround_data_url: str | None = None
    turo_data_url: str | None = None

    def dataset_url(self, name: str) -> str | None:
        return getattr(self, f"{name.lower()}_data_url", None)


class GlobalConfig(BaseModel):
    seed: int = 42
    currency: str = "MAD"
    mlflow_experiment_prefix: str = "fleetsense"


class SplitConfig(BaseModel):
    train: float = 0.70
    calibration: float = 0.15
    test: float = 0.15


class Bounds(BaseModel):
    """Inclusive [min, max] bounds; rows outside are dropped during cleaning."""

    price_mad: tuple[float, float] = (5_000, 3_000_000)
    year: tuple[int, int] = (1980, 2030)
    km: tuple[float, float] = (0, 1_500_000)
    fiscal_hp: tuple[float, float] = (1, 60)


class TaskConfig(BaseModel):
    task: str
    dataset: str
    target: str = "price_mad"
    champion_metric: str = "mae"
    log_target: bool = True
    seed: int = 42
    reference_year: int = 2024  # listings were collected in 2024; age = reference_year - year
    default_km_per_year: int = 30_000  # rental cars drive more than private ones
    years_ahead_max: int = 5
    conformal_coverage: float = 0.90
    cv_folds: int = 5
    optuna_trials: int = 30
    split: SplitConfig = Field(default_factory=SplitConfig)
    bounds: Bounds = Field(default_factory=Bounds)
    group_column: str = "model"


def _read_yaml(path: Path) -> dict:
    with path.open(encoding="utf-8") as f:
        return yaml.safe_load(f) or {}


def load_global() -> GlobalConfig:
    return GlobalConfig(**_read_yaml(paths.configs_dir() / "global.yaml"))


def load_task(task: str) -> TaskConfig:
    return TaskConfig(**_read_yaml(paths.task_dir(task) / "config.yaml"))
