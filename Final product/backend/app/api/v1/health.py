from fastapi import APIRouter, Depends, Request

from app.core.config import Settings, get_settings

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check(request: Request, settings: Settings = Depends(get_settings)):
    ml_service = getattr(request.app.state, "ml_service", None)
    loaded = bool(ml_service and ml_service.loaded)
    gemini_configured = bool(
        settings.gemini_api_key.strip()
        and settings.assistant_provider.strip().lower() in {"auto", "gemini"}
    )
    return {
        "status": "ok" if loaded else "degraded",
        "service": "hunters-shield-api",
        "models_loaded": loaded,
        "artifact_source": ml_service.artifact_source if ml_service else "unavailable",
        "feature_count": len(ml_service.features) if ml_service else 0,
        "gemini_integration": "configured" if gemini_configured else "deferred",
        "prototype_only": True,
    }
