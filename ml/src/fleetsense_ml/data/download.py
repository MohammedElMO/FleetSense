"""Generic dataset downloader.

Given a dataset name, resolves `<NAME>_DATA_URL` from the environment (.env),
downloads into data/raw/<dataset>/, unzips archives, verifies checksums and
records everything in data/catalog.yaml.

Idempotent: if the catalog entry matches files already on disk (sha256), nothing
is downloaded. Training calls ensure_downloaded() first, so a teammate just runs
the training command and the data appears.
"""

import hashlib
import re
import sys
import zipfile
from datetime import UTC, datetime
from pathlib import Path

import httpx
from tqdm import tqdm

from fleetsense_ml.core import paths
from fleetsense_ml.core.config import EnvSettings
from fleetsense_ml.core.logging import get_logger
from fleetsense_ml.data import catalog as catalog_mod

logger = get_logger(__name__)

_CHUNK = 1024 * 1024


def _sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(_CHUNK), b""):
            h.update(chunk)
    return h.hexdigest()


def _count_rows(path: Path) -> int | None:
    """Data rows of a CSV (minus header); None for other file types."""
    if path.suffix.lower() != ".csv":
        return None
    with path.open("rb") as f:
        return max(sum(1 for _ in f) - 1, 0)


def _manual_instructions(name: str, entry: dict) -> str:
    page = entry.get("page", "(see data/catalog.yaml)")
    return (
        f"\n*** Dataset {name!r} is not available ***\n"
        f"No <NAME>_DATA_URL is set (or the download failed).\n"
        f"1. Open {page}\n"
        f"2. Download the archive and unzip it into: {paths.raw_dir(name)}/\n"
        f"3. Re-run the command.\n"
    )


def _verify_against_catalog(name: str) -> bool:
    """True if every file recorded in the catalog exists with the same sha256."""
    entry = catalog_mod.get_entry(name)
    files = entry.get("files") or []
    if not files:
        return False
    raw = paths.raw_dir(name)
    for finfo in files:
        fpath = raw / finfo["name"]
        if not fpath.exists() or _sha256(fpath) != finfo.get("sha256"):
            return False
    return True


def _filename_from_headers(resp: httpx.Response, url: str, dataset: str) -> str:
    """Prefer the server's content-disposition filename; else derive from the URL."""
    cd = resp.headers.get("content-disposition", "")
    match = re.search(r"filename\*?=(?:UTF-8''|\")?([^\";]+)", cd)
    if match:
        return Path(match.group(1).strip().strip('"')).name
    name = url.rstrip("/").rsplit("/", 1)[-1]
    return name if "." in name else f"{dataset}.download"


def _download_file(url: str, raw: Path, dataset: str) -> Path:
    raw.mkdir(parents=True, exist_ok=True)
    with httpx.stream("GET", url, follow_redirects=True, timeout=120) as resp:
        resp.raise_for_status()
        dest = raw / _filename_from_headers(resp, url, dataset)
        tmp = dest.with_suffix(dest.suffix + ".part")
        total = int(resp.headers.get("content-length", 0))
        with tmp.open("wb") as f, tqdm(total=total or None, unit="B", unit_scale=True, desc=dest.name) as bar:
            for chunk in resp.iter_bytes(_CHUNK):
                f.write(chunk)
                bar.update(len(chunk))
    tmp.rename(dest)
    return dest


def ensure_downloaded(name: str) -> Path:
    """Make sure data/raw/<name>/ holds the dataset; download only if needed."""
    raw = paths.raw_dir(name)
    if _verify_against_catalog(name):
        logger.info("dataset %r already present in %s (checksums match)", name, raw)
        return raw

    settings = EnvSettings()
    url_setting = settings.dataset_url(name)
    entry = catalog_mod.get_entry(name)
    if not url_setting:
        print(_manual_instructions(name, entry), file=sys.stderr)
        raise RuntimeError(f"missing data URL for dataset {name!r}")

    # One dataset may be several files: comma-separated URLs in the env variable.
    urls = [u.strip() for u in url_setting.split(",") if u.strip()]
    raw.mkdir(parents=True, exist_ok=True)
    try:
        for url in urls:
            logger.info("downloading %s from %s", name, url)
            dest = _download_file(url, raw, name)
            if zipfile.is_zipfile(dest):
                with zipfile.ZipFile(dest) as zf:
                    zf.extractall(raw)
                dest.unlink()
    except Exception:
        print(_manual_instructions(name, entry), file=sys.stderr)
        raise

    files = []
    for fpath in sorted(raw.iterdir()):
        if fpath.name.startswith(".") or fpath.is_dir():
            continue
        files.append(
            {
                "name": fpath.name,
                "size": fpath.stat().st_size,
                "sha256": _sha256(fpath),
                "rows": _count_rows(fpath),
            }
        )
    catalog_mod.update_entry(
        name,
        {
            "url": url_setting,
            "downloaded_at": datetime.now(UTC).isoformat(timespec="seconds"),
            "files": files,
        },
    )
    logger.info("dataset %r ready: %s", name, [f["name"] for f in files])
    return raw
