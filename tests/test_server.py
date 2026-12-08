from fastapi.testclient import TestClient

from server import app, lan_addresses
from scripts.generate_audio import load_content


def test_health():
    with TestClient(app) as client:
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json()["status"] == "ok"
        assert response.json()["version"] == "1.0.0"
        assert response.json()["audio"]["total"] == len(load_content()["narration"])


def test_static_application():
    with TestClient(app) as client:
        for resource, text in [("/", "Little Explorer Club"), ("/app.js", "Narrator"),
                               ("/styles.css", "prefers-reduced-motion"), ("/assets/art.svg", "rocket")]:
            response = client.get(resource)
            assert response.status_code == 200
            assert text in response.text
            assert response.headers["cache-control"] == "no-cache"
        assert "microphone=()" in client.get("/").headers["permissions-policy"]


def test_missing_audio_returns_404_and_app_survives():
    with TestClient(app) as client:
        assert client.get("/audio/does-not-exist.wav").status_code == 404
        assert client.get("/").status_code == 200
        assert client.get("/health").json()["status"] == "ok"


def test_lan_discovery_never_needs_external_network(monkeypatch):
    from types import SimpleNamespace
    monkeypatch.setattr("server.subprocess.run", lambda *a, **k: SimpleNamespace(stdout="inet 127.0.0.1\ninet 10.0.0.12\ninet 169.254.1.2\ninet 192.168.1.9\n"))
    monkeypatch.setattr("server.socket.gethostbyname_ex", lambda *a: ("mac", [], []))
    assert lan_addresses() == ["10.0.0.12", "192.168.1.9"]
