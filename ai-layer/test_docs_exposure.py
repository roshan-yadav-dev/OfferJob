import importlib

from fastapi.testclient import TestClient


def _create_client(monkeypatch, environment, enable_docs):
    monkeypatch.setenv("ENVIRONMENT", environment)
    monkeypatch.setenv("ENABLE_API_DOCS", enable_docs)
    monkeypatch.setenv("AI_SERVICE_INTERNAL_KEY", "test-ai-key")
    monkeypatch.setenv("PRELOAD_MODELS_ON_STARTUP", "false")

    from app.core.config import reset_settings_cache

    reset_settings_cache()
    import app.main as main_module

    main_module = importlib.reload(main_module)
    return TestClient(main_module.create_app())


def test_api_docs_are_disabled_in_production(monkeypatch):
    with _create_client(monkeypatch, "production", "true") as client:
        assert client.get("/api/docs").status_code == 404
        assert client.get("/api/redoc").status_code == 404
        assert client.get("/api/openapi.json").status_code == 404


def test_api_docs_require_explicit_enablement_outside_production(monkeypatch):
    with _create_client(monkeypatch, "development", "false") as client:
        assert client.get("/api/docs").status_code == 404
        assert client.get("/api/redoc").status_code == 404
        assert client.get("/api/openapi.json").status_code == 404

    with _create_client(monkeypatch, "development", "true") as client:
        assert client.get("/api/docs").status_code == 200
        assert client.get("/api/redoc").status_code == 200
        assert client.get("/api/openapi.json").status_code == 200
