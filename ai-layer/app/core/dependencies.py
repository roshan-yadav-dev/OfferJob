"""
Dependencies Module - FastAPI dependency injection utilities

Defines reusable dependencies for route handlers.
"""

import hmac

from fastapi import Header, HTTPException, status

from app.core.config import Settings, get_settings as get_cached_settings


INTERNAL_SERVICE_KEY_HEADER = "X-Internal-Service-Key"


def get_settings() -> Settings:
    """
    Dependency to inject application settings
    
    Returns:
        Settings: Application configuration object
    """
    return get_cached_settings()


async def require_internal_service_key(
    internal_service_key: str | None = Header(
        default=None,
        alias=INTERNAL_SERVICE_KEY_HEADER,
    ),
) -> None:
    """Require the backend's internal AI service key before route work starts."""
    settings = get_cached_settings()
    expected_key = settings.AI_SERVICE_INTERNAL_KEY
    supplied_key = (internal_service_key or "").strip()

    if (
        not expected_key
        or not supplied_key
        or not hmac.compare_digest(supplied_key, expected_key)
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized",
        )
