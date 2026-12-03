"""Download is idempotent: existing files with matching checksums are not re-fetched."""

import pytest

from fleetsense_ml.data import download as dl
from fleetsense_ml.data.catalog import get_entry


class _StubSettings:
    def __init__(self, url):
        self._url = url

    def dataset_url(self, name):
        return self._url


@pytest.fixture()
def fake_remote(tmp_path, monkeypatch):
    """Pretend the network serves one small CSV; count how often it is fetched."""
    calls = {"n": 0}

    def fake_download(url, raw, dataset):
        calls["n"] += 1
        raw.mkdir(parents=True, exist_ok=True)
        dest = raw / "data.csv"
        dest.write_text("a,b\n1,2\n3,4\n", encoding="utf-8")
        return dest

    monkeypatch.setattr(dl, "_download_file", fake_download)
    monkeypatch.setattr(dl, "EnvSettings", lambda: _StubSettings("https://example.test/data.csv"))
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    return calls


def test_download_then_idempotent(fake_remote, tmp_path):
    raw = dl.ensure_downloaded("dummy")
    assert (raw / "data.csv").exists()
    assert fake_remote["n"] == 1

    entry = get_entry("dummy")
    assert entry["files"][0]["name"] == "data.csv"
    assert entry["files"][0]["rows"] == 2
    assert entry["url"] == "https://example.test/data.csv"
    assert entry["downloaded_at"]

    dl.ensure_downloaded("dummy")  # second call: checksums match -> no fetch
    assert fake_remote["n"] == 1


def test_missing_url_tells_user_what_to_do(tmp_path, monkeypatch, capsys):
    monkeypatch.setattr(dl, "EnvSettings", lambda: _StubSettings(None))
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    with pytest.raises(RuntimeError):
        dl.ensure_downloaded("unknownset")
    assert "Download the archive" in capsys.readouterr().err
