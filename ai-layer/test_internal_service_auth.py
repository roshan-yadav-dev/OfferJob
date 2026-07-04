import importlib

from fastapi.testclient import TestClient


def _build_client(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_INTERNAL_KEY", "test-ai-key")
    monkeypatch.setenv("DEBUG", "true")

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
