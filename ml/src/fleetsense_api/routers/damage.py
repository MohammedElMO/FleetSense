"""Local ColCar bounding boxes for staff review. Images never go to disk."""

import base64
import hashlib
import io
from functools import cache
from threading import Lock

import numpy as np
from fastapi import APIRouter, HTTPException
from PIL import Image
from pydantic import BaseModel, Field

from fleetsense_ml.core.paths import champion_dir

router = APIRouter()
lock = Lock()
LABELS = ("crack", "dent", "glass_shatter", "lamp_broken", "scratch", "tire_flat")
DIGEST = "8cd9bd96c22491ce5f09b7f5124259e11dd53cf52f8e8665f50d53584578042a"


class Photo(BaseModel):
    jpeg: str = Field(min_length=4, max_length=950000)


@cache
def detector():
    import onnxruntime as ort

    path = champion_dir("damage") / "model.onnx"
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != DIGEST:
            raise ValueError("Invalid model")
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    return ort.InferenceSession(str(path), options, providers=["CPUExecutionProvider"])


def boxes(rows, threshold=0.35):
    """Decode YOLO11 segmentation head, ignoring mask coefficients."""
    scores = rows[:, 4:10].max(axis=1)
    results = []
    for i in np.argsort(-scores)[:300]:
        if scores[i] < threshold:
            break
        row = rows[i]
        label = LABELS[int(row[4:10].argmax())]
        x, y, w, h = row[:4] / 640
        left, top, right, bottom = np.clip([x - w / 2, y - h / 2, x + w / 2, y + h / 2], 0, 1).tolist()
        area = (right - left) * (bottom - top)
        if area <= 0:
            continue
        for item in results:
            if item["label"] != label:
                continue
            a, b, c, d = item["box"]
            overlap = max(0, min(c, right) - max(a, left)) * max(0, min(d, bottom) - max(b, top))
            if overlap > 0.45 * (area + (c - a) * (d - b) - overlap):
                break
        else:
            results.append(dict(label=label, score=float(scores[i]), box=[left, top, right, bottom]))
        if len(results) >= 15:
            break
    return results


@router.post("/damage/detect")
def detect(photo: Photo):
    if not lock.acquire(blocking=False):
        raise HTTPException(429, "Inspection busy")
    try:
        try:
            with Image.open(io.BytesIO(base64.b64decode(photo.jpeg, validate=True))) as img:
                if img.format != "JPEG" or img.size != (640, 640):
                    raise ValueError
                tensor = np.asarray(img.convert("RGB"), dtype=np.float32) / 255
        except (ValueError, OSError, Image.DecompressionBombError) as exc:
            raise HTTPException(422, "Expected a 640x640 JPEG") from exc
        try:
            model = detector()
            feed = {model.get_inputs()[0].name: tensor.transpose(2, 0, 1)[None]}
            output = model.run([model.get_outputs()[0].name], feed)[0]
            return {"findings": boxes(output[0].T)}
        except Exception as exc:
            raise HTTPException(503, "Detector unavailable") from exc
    finally:
        lock.release()
