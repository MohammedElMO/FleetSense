import base64
import io

import numpy as np
from fastapi import FastAPI
from fastapi.testclient import TestClient
from PIL import Image

from fleetsense_api.routers import damage


def test_duplicate_boxes():
    rows = np.zeros((3, 42))
    rows[:, :4] = [320, 320, 320, 320]
    rows[:, 5] = [0.9, 0.8, 0.1]
    assert damage.boxes(rows) == [{"label": "dent", "score": 0.9, "box": [0.25, 0.25, 0.75, 0.75]}]


def test_detection_contract(monkeypatch):
    app = FastAPI()
    app.include_router(damage.router)
    client = TestClient(app)
    url = "/damage/detect"
    assert client.post(url, json={"jpeg": "junk"}).status_code == 422
    data = io.BytesIO()
    Image.new("RGB", (640, 640)).save(data, "JPEG")
    photo = {"jpeg": base64.b64encode(data.getvalue()).decode()}
    with damage.lock:
        assert client.post(url, json=photo).status_code == 429

    def unavailable():
        raise FileNotFoundError

    monkeypatch.setattr(damage, "detector", unavailable)
    assert client.post(url, json=photo).status_code == 503

    class Model:
        name = "images"

        def get_inputs(self):
            return [self]

        get_outputs = get_inputs

        def run(self, outputs, feed):
            assert feed["images"].shape == (1, 3, 640, 640)
            return [np.zeros((1, 42, 1))]

    monkeypatch.setattr(damage, "detector", Model)
    assert client.post(url, json=photo).json() == {"findings": []}
