"""Select cost projections using expanding windows on a fixed Moroccan HCP release."""

import hashlib
import json
import shutil
from datetime import UTC, datetime
from pathlib import Path
from urllib.request import urlretrieve
from xml.etree import ElementTree as ET
from zipfile import ZipFile

import numpy as np

from fleetsense_ml.core.paths import champion_dir, raw_dir, runs_dir

from .submodels import MODELS

URL = (
    "https://data.gov.ma/data/dataset/7582f4fb-f157-414b-814a-4c1b474b8d87/"
    "resource/bd692621-d8ba-4463-8d43-e66c3313ae59/download/i_i4166_data.xlsx"
)
SHA = "082c44b67815dc5242921d55be7df871b3ac6e57751b43d588315139ce2a8973"
CODES = ["0711", "0721", "0722", "0723", "0724"]


def read(path: Path) -> tuple[np.ndarray, list[str], np.ndarray]:
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA:
        raise ValueError("Unexpected HCP release. Check dates and schema before updating.")
    with ZipFile(path) as z:
        strings = ["".join(v.itertext()) for v in ET.fromstring(z.read("xl/sharedStrings.xml"))]
        rows = ET.fromstring(z.read("xl/worksheets/sheet1.xml")).findall(".//{*}row")
    cities, codes, series = [], [], []
    for row in rows[2:]:
        cells = [c.text for c in row.findall("./{*}c/{*}v")]
        cities.append(strings[int(str(cells[0]))])
        codes.append(strings[int(str(cells[1]))].split(")")[0].strip("("))
        series.append(cells[2:][::-1])
    x = np.asarray(series, dtype=float)
    if x.shape != (2744, 116) or not np.isfinite(x).all() or x.min() <= 0:
        raise ValueError(f"Unexpected panel {x.shape}, minimum {x.min()}")
    return x, cities, np.array(codes)


def evaluate(x: np.ndarray, codes: np.ndarray, end: int, origins: range) -> dict:
    # Compare percentage-point errors on annual changes relative to each origin.
    scores = {}
    for name, predict in MODELS.items():
        errors = []
        for t in origins:
            for h in range(12, min(60, end - t) + 1, 12):
                actual = x[:, t + h - 1] / x[:, t - 1]
                errors.append(100 * np.abs(predict(x[:, :t], h) - actual))
        mae = np.mean(errors, axis=0)
        scores[name] = {code: float(mae[codes == code].mean()) for code in CODES}
    return scores


def main() -> None:
    path = raw_dir("hcp") / "i_i4166_data.xlsx"
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists():
        urlretrieve(URL, path)
    x, cities, codes = read(path)
    validation = evaluate(x, codes, 104, range(36, 93, 4))
    best = {c: min(MODELS, key=lambda n: validation[n][c]) for c in CODES}
    test = evaluate(x, codes, 116, range(104, 105))
    report = dict(validation=validation, best=best, test=test, sha256=SHA)
    print(json.dumps(report))
    output: dict[str, dict] = {}
    for code in CODES:
        forecast = np.column_stack([MODELS[best[code]](x, h) for h in range(12, 61, 12)])
        for i in np.flatnonzero(codes == code):
            output.setdefault(cities[i], {})[code] = dict(
                history=x[i].tolist(), factors=forecast[i].round(7).tolist()
            )
    run = runs_dir("inflation") / datetime.now(UTC).strftime("%Y%m%dT%H%M%S%fZ")
    run.mkdir(parents=True)
    champion = champion_dir("inflation")
    champion.mkdir(parents=True, exist_ok=True)
    for file, data in [("metrics.json", report), ("forecast.json", output)]:
        (run / file).write_text(json.dumps(data, allow_nan=False), encoding="utf8")
        shutil.copyfile(run / file, champion / (file + ".tmp"))
        (champion / (file + ".tmp")).replace(champion / file)


if __name__ == "__main__":
    main()
