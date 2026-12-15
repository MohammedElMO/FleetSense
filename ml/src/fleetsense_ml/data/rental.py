"""Separate research prices from Moroccan city benchmarks."""

import argparse
import hashlib
import html
import json
import re
import zipfile
from datetime import date
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path

import httpx
import pandas as pd

from fleetsense_ml.core import paths
from fleetsense_ml.data.catalog import get_entry

MONTHS = [
    "janvier",
    "février",
    "mars",
    "avril",
    "mai",
    "juin",
    "juillet",
    "août",
    "septembre",
    "octobre",
    "novembre",
    "décembre",
]


def source(name: str, filename: str) -> Path:
    entry = get_entry(name)
    path = paths.raw_dir(name) / filename
    if not path.exists():
        response = httpx.get(entry["url"], follow_redirects=True, timeout=60)
        response.raise_for_status()
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(response.content)
    if entry.get("sha256") and hashlib.sha256(path.read_bytes()).hexdigest() != entry["sha256"]:
        raise ValueError(f"Unexpected checksum for {name}")
    return path


def benchmarks(page: str) -> pd.DataFrame:
    match = re.search(r"Annonces actives le (\d+) (\w+) (\d{4})", page)
    if not match:
        raise ValueError("Missing TipCar date")
    day, month, year = match.groups()
    observed = date(int(year), MONTHS.index(month) + 1, int(day)).isoformat()
    table = page[match.end() :].partition("</table>")[0]

    def text(cell: str) -> str:
        return " ".join(html.unescape(re.sub("<[^>]+>", "", cell)).split())

    headers = [text(h) for h in re.findall(r"<th\b[^>]*>(.*?)</th>", table, re.S)]
    if headers != ["Ville", "Voitures", "Agences", "Dès / jour", "Prix médian / jour"]:
        raise ValueError("Unexpected TipCar columns")
    rows = []
    for row in re.findall(r"<tr\b[^>]*>(.*?)</tr>", table, re.S)[1:]:
        city, cars, agencies, low, median = [text(c) for c in re.findall(r"<td\b[^>]*>(.*?)</td>", row, re.S)]
        if not all(price.endswith(" DH") for price in (low, median)):
            raise ValueError("Expected prices in DH")
        prices = [int(price[:-3].replace(" ", "")) for price in (low, median)]
        if not city or not 0 < int(agencies) <= int(cars) or not 0 < prices[0] <= prices[1]:
            raise ValueError("Invalid TipCar summary")
        rows.append((observed, city, int(cars), int(agencies), *prices))
    columns = ["date", "city", "vehicles", "agencies", "min_daily_mad", "median_daily_mad"]
    result = pd.DataFrame(rows, columns=columns)
    if result.empty or result.city.duplicated().any():
        raise ValueError("Missing or duplicate TipCar cities")
    return result


def turo_prices(records: list[dict]) -> pd.DataFrame:
    """Retain one US quote per listing without addresses, owner details or images."""
    rows = []
    for record in records:
        car, location = record["vehicle"], record["location"]
        price = record["rate"]["averageDailyPriceWithCurrency"]
        if location["country"] != "US" or price["currencyCode"] != "USD":
            raise ValueError("Unexpected Turo market")
        rows.append(
            {
                "listing_id": car["id"],
                "make": car["make"],
                "model": car["model"],
                "year": car["year"],
                "category": car["type"],
                "automatic": car["automaticTransmission"],
                "city": location["city"],
                "state": location["state"],
                "daily_usd": price["amount"],
            }
        )
    frame = pd.DataFrame(rows)
    if frame.empty or frame.listing_id.isna().any() or not frame.daily_usd.gt(0).all():
        raise ValueError("Missing listing or nonpositive Turo price")
    if frame.groupby("listing_id").daily_usd.nunique().gt(1).any():
        raise ValueError("Conflicting prices for a Turo listing")
    return frame.drop_duplicates("listing_id")


def convert_prices(prices: pd.DataFrame, fx: dict) -> pd.DataFrame:
    rate = Decimal(str(fx["mad_per_usd"]))
    if not rate.is_finite() or rate <= 0:
        raise ValueError("Expected positive MAD per USD")
    amounts = prices.daily_usd.map(
        lambda usd: (Decimal(str(usd)) * rate).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    )
    return prices.assign(daily_mad=amounts, mad_per_usd=rate, fx_date=date.fromisoformat(fx["date"]))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--turo-only", action="store_true")
    args = parser.parse_args()
    archive = source("turo", "turo.zip")
    with zipfile.ZipFile(archive) as bundle, bundle.open("database.json") as stream:
        records = json.load(stream)
    turo = turo_prices(records)
    turo_count = len(records)
    del records
    output = paths.processed_dir("rental")
    output.mkdir(parents=True, exist_ok=True)
    turo.to_csv(output / "turo_usd.csv", index=False)
    converted = convert_prices(turo, get_entry("turo")["fx"])
    converted.to_csv(output / "turo_mad.csv", index=False)
    if args.turo_only:
        print(f"Converted {len(converted)} Turo listings to MAD")
        return
    pricing = source("getaround", "pricing.csv")
    press = source("tipcar", "press.html")
    cities = benchmarks(press.read_text(encoding="utf-8"))
    raw = pd.read_csv(pricing)
    if not raw.id.is_unique or raw.empty:
        raise ValueError("Check Getaround identifiers")
    features = raw.drop(columns="id")
    valid = (
        features.rental_price_per_day.gt(0)
        & features.mileage.ge(0)
        & features.engine_power.gt(0)
        & features.notna().all(axis=1)
    )
    clean = features.loc[valid].drop_duplicates()
    if clean.empty:
        raise ValueError("No valid Getaround observations")
    clean.to_csv(output / "getaround_research.csv", index=False)
    cities.to_csv(output / f"tipcar_{cities.date.iloc[0]}.csv", index=False)
    report = {
        "turo_usd": {
            "rows": turo_count,
            "repeated_listings": turo_count - len(turo),
            "usable": len(turo),
            "missing": turo.isna().sum().to_dict(),
        },
        "getaround_rows": len(raw),
        "invalid": int((~valid).sum()),
        "duplicate_non_id_rows": int(valid.sum()) - len(clean),
        "usable": len(clean),
        "currency": "unconfirmed",
        "city_count": len(cities),
        "snapshot": cities.date.iloc[0],
        "sources": {
            name: {"url": get_entry(name)["url"], "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}
            for name, path in (("getaround", pricing), ("tipcar", press), ("turo", archive))
        },
    }
    folder = paths.interim_dir("rental")
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "cleaning_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report))


if __name__ == "__main__":
    main()
