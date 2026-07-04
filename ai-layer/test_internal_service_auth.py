import importlib

from fastapi.testclient import TestClient


def _build_client(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_INTERNAL_KEY", "test-ai-key")
    monkeypatch.setenv("DEBUG", "true")
    monkeypatch.delenv("ENVIRONMENT", raising=False)
    monkeypatch.delenv("ENABLE_API_DOCS", raising=False)

    from app.core.config import reset_settings_cache

    reset_settings_cache()
    import app.main as main_module

    main_module = importlib.reload(main_module)
    return TestClient(main_module.create_app())


def test_match_requires_internal_service_key(monkeypatch):
    with _build_client(monkeypatch) as client:
        response = client.post(
            "/api/v1/ai/match",
            json={
                "resumeText": "Senior Python backend engineer with FastAPI and MongoDB experience",
                "jobDescription": "Backend engineer building scalable APIs with Python and FastAPI",
                "userId": "user-123",
                "jobId": "job-456",
            },
        )

    assert response.status_code == 401
    assert response.json()["detail"] == "Unauthorized"


def test_match_rejects_invalid_internal_service_key(monkeypatch):
    with _build_client(monkeypatch) as client:
        response = client.post(
            "/api/v1/ai/match",
            headers={"X-Internal-Service-Key": "wrong-key"},
            json={
                "resumeText": "Senior Python backend engineer with FastAPI and MongoDB experience",
                "jobDescription": "Backend engineer building scalable APIs with Python and FastAPI",
                "userId": "user-123",
                "jobId": "job-456",
            },
        )

    assert response.status_code == 401
    assert response.json()["detail"] == "Unauthorized"


def test_match_accepts_valid_internal_service_key(monkeypatch):
    with _build_client(monkeypatch) as client:
        response = client.post(
            "/api/v1/ai/match",
            headers={"X-Internal-Service-Key": "test-ai-key"},
            json={
                "resumeText": "Senior Python backend engineer with FastAPI and MongoDB experience",
                "jobDescription": "Backend engineer building scalable APIs with Python and FastAPI",
                "userId": "user-123",
                "jobId": "job-456",
            },
        )

    assert response.status_code == 200
    assert "similarityScore" in response.json()


def test_models_endpoint_is_protected(monkeypatch):
    with _build_client(monkeypatch) as client:
        response = client.get("/api/v1/ai/models")

    assert response.status_code == 401


def test_health_endpoint_remains_public(monkeypatch):
    with _build_client(monkeypatch) as client:
        response = client.get("/api/v1/ai/health")

    assert response.status_code == 200
    assert response.json()["status"] == "OK"
    assert "service" in response.json()
    assert "models_loaded" not in response.json()


def test_api_docs_are_disabled_by_default(monkeypatch):
    with _build_client(monkeypatch) as client:
        docs_response = client.get("/api/docs")
        redoc_response = client.get("/api/redoc")
        openapi_response = client.get("/api/openapi.json")

    assert docs_response.status_code == 404
    assert redoc_response.status_code == 404
    assert openapi_response.status_code == 404


def test_api_docs_are_disabled_in_production_even_when_flagged(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_INTERNAL_KEY", "test-ai-key")
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("ENABLE_API_DOCS", "true")

    from app.core.config import reset_settings_cache

    reset_settings_cache()
    import app.main as main_module

    main_module = importlib.reload(main_module)
    with TestClient(main_module.create_app()) as client:
        docs_response = client.get("/api/docs")
        openapi_response = client.get("/api/openapi.json")

    assert docs_response.status_code == 404
    assert openapi_response.status_code == 404


def test_api_docs_can_be_enabled_outside_production(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_INTERNAL_KEY", "test-ai-key")
    monkeypatch.setenv("ENVIRONMENT", "development")
    monkeypatch.setenv("ENABLE_API_DOCS", "true")

    from app.core.config import reset_settings_cache

    reset_settings_cache()
    import app.main as main_module

    main_module = importlib.reload(main_module)
    with TestClient(main_module.create_app()) as client:
        docs_response = client.get("/api/docs")
        openapi_response = client.get("/api/openapi.json")

    assert docs_response.status_code == 200
    assert openapi_response.status_code == 200
