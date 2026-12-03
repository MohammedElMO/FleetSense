"""API settings from the environment (.env)."""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

from fleetsense_ml.core import paths


class ApiSettings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=paths.repo_root() / ".env", env_file_encoding="utf-8", extra="ignore"
    )

    artifacts_dir: Path = paths.artifacts_dir()
    log_level: str = "INFO"
    api_title: str = "FleetSense AI API"
    api_version: str = "0.1.0"


def get_settings() -> ApiSettings:
    return ApiSettings()
