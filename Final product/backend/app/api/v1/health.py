from fastapi import APIRouter, Request

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check(request: Request):
    ml_service = getattr(request.app.state, "ml_service", None)
    loaded = bool(ml_service and ml_service.loaded)
    return {
        "status": "ok" if loaded else "degraded",
        "service": "hunters-shield-api",
        "models_loaded": loaded,
        "artifact_source": ml_service.artifact_source if ml_service else "unavailable",
        "feature_count": len(ml_service.features) if ml_service else 0,
        "gemini_integration": "deferred",
        "prototype_only": True,
    }
