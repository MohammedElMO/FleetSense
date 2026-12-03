"""Artifact store: save runs, list runs, promote a champion, load the champion.

Layout (see docs/architecture.md):
    artifacts/<task>/runs/<run_id>/<submodel>/{model.joblib, params.json, metrics.json}
    artifacts/<task>/runs/<run_id>/{comparison.json, run.json}
    artifacts/<task>/champion/{model.joblib, model_card.json}
"""

import json
import shutil
import subprocess
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import joblib
from sklearn.base import BaseEstimator

from fleetsense_ml.core import paths
from fleetsense_ml.core.logging import get_logger

logger = get_logger(__name__)


def new_run_id() -> str:
    """UTC timestamp + short git sha, e.g. 20261203T143000Z-a1b2c3d."""
    stamp = datetime.now(UTC).strftime("%Y%m%dT%H%M%SZ")
    try:
        sha = subprocess.run(
            ["git", "rev-parse", "--short", "HEAD"],
            capture_output=True,
            text=True,
            cwd=paths.repo_root(),
            check=True,
        ).stdout.strip()
    except Exception:
        sha = "nogit"
    return f"{stamp}-{sha}"


def _write_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, default=str), encoding="utf-8")


def save_submodel_run(
    task: str,
    run_id: str,
    submodel: str,
    model: BaseEstimator,
    params: dict[str, Any],
    metrics: dict[str, Any],
) -> Path:
    out = paths.runs_dir(task) / run_id / submodel
    out.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, out / "model.joblib")
    _write_json(out / "params.json", params)
    _write_json(out / "metrics.json", metrics)
    logger.info("saved %s -> %s", submodel, out)
    return out


def save_run_metadata(
    task: str,
    run_id: str,
    comparison: dict[str, Any],
    run_info: dict[str, Any],
) -> None:
    base = paths.runs_dir(task) / run_id
    _write_json(base / "comparison.json", comparison)
    _write_json(base / "run.json", run_info)


def list_runs(task: str) -> list[str]:
    base = paths.runs_dir(task)
    if not base.exists():
        return []
    return sorted(p.name for p in base.iterdir() if p.is_dir())


def load_run_comparison(task: str, run_id: str) -> dict[str, Any]:
    return json.loads((paths.runs_dir(task) / run_id / "comparison.json").read_text())


def promote(task: str, run_id: str, submodel: str, model_card: dict[str, Any]) -> Path:
    """Copy one submodel of one run into champion/ with its model card."""
    src = paths.runs_dir(task) / run_id / submodel / "model.joblib"
    if not src.exists():
        raise FileNotFoundError(f"no such submodel artifact: {src}")
    dest = paths.champion_dir(task)
    dest.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dest / "model.joblib")
    card = {"run_id": run_id, "submodel": submodel, **model_card}
    _write_json(dest / "model_card.json", card)
    logger.info("champion <- %s/%s", run_id, submodel)
    return dest


def load_champion(task: str) -> tuple[BaseEstimator, dict[str, Any]]:
    """The only way the API loads a model. Raises FileNotFoundError if absent."""
    champ = paths.champion_dir(task)
    model_path = champ / "model.joblib"
    card_path = champ / "model_card.json"
    if not model_path.exists() or not card_path.exists():
        raise FileNotFoundError(f"no champion for task {task!r} under {champ} — run `make train` first")
    model = joblib.load(model_path)
    card = json.loads(card_path.read_text(encoding="utf-8"))
    return model, card
