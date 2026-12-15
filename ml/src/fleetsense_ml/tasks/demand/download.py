"""Cache one UK CAA Table 12.1 per month, including its source URL."""

import re
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin

import httpx
import pandas as pd
import yaml

from fleetsense_ml.core import paths
from fleetsense_ml.data.catalog import get_entry

TASK = "demand"


def periods() -> list[str]:
    cfg = yaml.safe_load((paths.task_dir(TASK) / "config.yaml").read_text(encoding="utf-8"))
    return pd.period_range(end=cfg["last_month"], periods=cfg["months"], freq="M").strftime("%Y%m").tolist()


def fetch(period: str) -> None:
    folder = paths.raw_dir("uk_caa")
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / f"{period}.csv"
    if target.exists() and target.with_suffix(".url.txt").exists():
        return
    year = period[:4]
    month = pd.to_datetime(period, format="%Y%m").month_name().lower()
    page = get_entry("uk_caa")["page"] + f"uk-airport-data-{year}/{month}-{year}/"
    with httpx.Client(timeout=45, follow_redirects=True) as client:
        index = client.get(page).raise_for_status()
        links = re.findall(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', index.text, re.S | re.I)
        matches = [
            urljoin(page, url)
            for url, label in links
            if re.search(r"Table\s+12[ .]+1\b.*?CSV", label, re.I | re.S)
        ]
        if len(matches) != 1:
            raise ValueError(f"Expected one route CSV at {page}")
        body = client.get(matches[0]).raise_for_status().content
        if b"foreign_airport" not in body[:600].lower():
            raise ValueError(f"Unexpected columns for {period}")
        target.with_suffix(".url.txt").write_text(matches[0], encoding="utf-8")
        target.write_bytes(body)


def checked(period: str) -> str | None:
    try:
        fetch(period)
    except (httpx.HTTPError, ValueError) as error:
        print(period, error, flush=True)
        return period
    return None


if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=4) as pool:
        failed = list(filter(None, pool.map(checked, periods())))
    if failed:
        raise SystemExit(f"Missing tables: {failed}")
