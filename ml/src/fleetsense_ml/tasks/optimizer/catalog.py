"""Build a representative shortlist from the existing Moroccan listing panel."""

import json

import pandas as pd

from fleetsense_ml.core import artifacts, paths
from fleetsense_ml.tasks.rental.predict import RentalPredictor, RentalRequest
from fleetsense_ml.tasks.resale.predict import ResalePredictor
from fleetsense_ml.tasks.resale.schemas import ResaleRequest


def build() -> None:
    rental = RentalPredictor(*artifacts.load_champion("rental"))
    resale = ResalePredictor.from_champion(*artifacts.load_champion("resale"))
    listings = pd.read_parquet(paths.processed_dir("merged") / "merged_clean.parquet")
    data = listings.loc[
        listings.year.between(2016, 2024) & listings.km.between(0, 200000) & listings.fiscal_hp.between(1, 60)
    ].dropna(subset=["make", "model", "gearbox", "fuel", "price_mad"])
    options = {(v.make.lower(), v.model.lower(), v.year, v.automatic): v for v in rental.options.vehicles}
    groups = data.groupby(["make", "model", "year", "gearbox", "fuel"])
    entries = []
    for (make, model, year, gear, _fuel), rows in groups:
        if len(rows) < 8:
            continue
        match = options.get((make.lower(), model.lower(), int(year), gear == "Automatic"))
        entries.append((match, rows))
    entries.sort(key=lambda item: len(item[1]), reverse=True)
    selected = {}
    for match, rows in [e for e in entries if e[0] is not None] + entries:
        row = rows.iloc[0]
        name = f"{row.make} {row.model}"
        if name in selected:
            continue
        selected[name] = (match, rows)
        if len(selected) == 75:
            break
    result = {}
    for city, market in rental.options.benchmarks.items():
        candidates = []
        for name, (match, rows) in selected.items():
            row = rows.iloc[0]
            price = round(rows.price_mad.median())
            car = ResaleRequest(
                make=row.make,
                model=row.model,
                year=int(row.year),
                km=round(rows.km.median()),
                fuel=row.fuel,
                gearbox=row.gearbox,
                fiscal_hp=round(rows.fiscal_hp.median()),
                city=city,
                km_per_year=30000,
                years_ahead=1,
            )
            estimate = resale.predict(car, as_of_year=2026)
            loss = round(estimate.current.value - estimate.curve[-1].value)
            rate = market.median_daily_mad
            if match:
                rate = rental.predict(RentalRequest(**match.model_dump(), city=city)).value
            candidates.append(
                dict(
                    name=name,
                    make=row.make,
                    year=int(row.year),
                    gear=row.gearbox,
                    fuel=row.fuel,
                    price=price,
                    rate=round(rate),
                    loss=max(0, min(price, loss)),
                    matched=bool(match),
                    samples=len(rows),
                )
            )
        result[city] = candidates
    print(len(listings), len(selected), [(k, len(v)) for k, v in result.items()])
    print([(c["name"], c["matched"], c["price"]) for c in result["Casablanca"]][:12])
    (paths.task_dir("optimizer") / "expanded.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )


if __name__ == "__main__":
    build()
