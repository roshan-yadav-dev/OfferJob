"""
AI Matching Routes

API endpoints for AI-powered resume-to-job matching.
Routes stay thin and delegate business logic to the service layer.
"""

import logging

from fastapi import APIRouter, Depends, status

from app.core.config import get_settings
from app.core.dependencies import require_internal_service_key
from app.schemas.matching_schema import ErrorResponse, MatchRequest, MatchResponse
from app.services.matching_service import (
    MatchingService,
    get_matching_service,
    is_matching_service_loaded,
)


logger = logging.getLogger(__name__)
router = APIRouter()
settings = get_settings()


@router.post(
    "/match",
    response_model=MatchResponse,
    status_code=status.HTTP_200_OK,
    tags=["AI Matching"],
    summary="Match Resume to Job",
    description="Find similarity score between a resume and job description",
    responses={
        400: {"model": ErrorResponse, "description": "Invalid input for matching"},
        422: {"model": ErrorResponse, "description": "Request payload validation failed"},
        503: {"model": ErrorResponse, "description": "AI inference is temporarily unavailable"},
        500: {"model": ErrorResponse, "description": "Unexpected server error"},
    },
)
async def match_resume_to_job(
    request: MatchRequest,
    _: None = Depends(require_internal_service_key),
    service: MatchingService = Depends(get_matching_service),
) -> MatchResponse:
    """Match a resume to a job description using shared sentence embeddings."""
    response = await service.match(request)
    logger.info("Match computed: score=%s", response.similarityScore)
    return response


@router.get(
    "/health",
    status_code=status.HTTP_200_OK,
    tags=["AI Matching"],
    summary="AI Service Health",
    description="Check AI matching service health",
)
async def ai_service_health() -> dict:
    """Return minimal public health information for platform checks."""
    return {
        "status": "OK",
        "service": settings.APP_NAME,
    }


@router.get(
    "/models",
    status_code=status.HTTP_200_OK,
    tags=["AI Matching"],
    summary="Get Available Models",
    description="List the configured AI model for matching",
)
async def get_available_models(
    _: None = Depends(require_internal_service_key),
) -> dict:
    """Return configured model metadata for diagnostics and debugging."""
    if is_matching_service_loaded():
        service = get_matching_service()
        service_info = service.get_service_info()
        model_info = service_info["model"]
        matcher = service_info["matcher"]
        status_name = "loaded"
    else:
        model_info = {
            "name": settings.MODEL_NAME,
            "library": "sentence-transformers",
            "embedding_dimension": None,
            "cache_dir": settings.MODEL_CACHE_DIR,
            "status": "configured",
        }
        matcher = "semantic_similarity"
        status_name = "configured"

    return {
        "models": [
            {
                **model_info,
                "matcher": matcher,
                "status": status_name,
                "intended_use": "resume_to_job_semantic_matching",
            }
        ],
        "message": "Using a lightweight sentence-transformer model for MVP matching",
    }
