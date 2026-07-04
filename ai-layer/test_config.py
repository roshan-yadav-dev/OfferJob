import app.core.config as config_module


def test_settings_read_environment_variables(monkeypatch):
    monkeypatch.setenv("APP_NAME", "Custom Matching Service")
    monkeypatch.setenv("APP_VERSION", "2.1.0")
    monkeypatch.setenv("MODEL_NAME", "test-model")

    config_module.reset_settings_cache()
    settings = config_module.get_settings()

    assert settings.APP_NAME == "Custom Matching Service"
    assert settings.APP_VERSION == "2.1.0"
    assert settings.MODEL_NAME == "test-model"

    config_module.reset_settings_cache()


def test_settings_parse_cors_origins_from_json(monkeypatch):
    monkeypatch.setenv(
        "CORS_ORIGINS",
        '["http://localhost:3000", "http://localhost:5173"]',
    )

    config_module.reset_settings_cache()


def test_api_docs_disabled_by_default(monkeypatch):
    monkeypatch.delenv("ENABLE_API_DOCS", raising=False)
    monkeypatch.setenv("ENVIRONMENT", "development")

    config_module.reset_settings_cache()
    settings = config_module.get_settings()

    assert settings.API_DOCS_ENABLED is False

    config_module.reset_settings_cache()


def test_api_docs_enabled_only_when_explicit_outside_production(monkeypatch):
    monkeypatch.setenv("ENABLE_API_DOCS", "true")
    monkeypatch.setenv("ENVIRONMENT", "development")

    config_module.reset_settings_cache()
    settings = config_module.get_settings()

    assert settings.API_DOCS_ENABLED is True

    config_module.reset_settings_cache()


def test_api_docs_disabled_in_production_even_when_requested(monkeypatch):
    monkeypatch.setenv("ENABLE_API_DOCS", "true")
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("AI_SERVICE_INTERNAL_KEY", "test-ai-key")

    config_module.reset_settings_cache()
    settings = config_module.get_settings()

    assert settings.API_DOCS_ENABLED is False

    config_module.reset_settings_cache()
    settings = config_module.get_settings()

    assert settings.CORS_ORIGINS == [
        "http://localhost:3000",
        "http://localhost:5173",
    ]

    config_module.reset_settings_cache()
