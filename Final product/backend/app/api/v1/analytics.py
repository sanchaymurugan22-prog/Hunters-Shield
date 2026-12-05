from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.security import AuthenticatedUser, get_current_user
from app.ml.v3_service import V3ModelService
from app.services.analytics_service import AnalyticsService
from app.services.future_modules import FUTURE_MODULES

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/overview")
async def get_analyst_overview(
    request: Request,
    _: AuthenticatedUser = Depends(get_current_user),
):
    ml_service: V3ModelService | None = getattr(request.app.state, "ml_service", None)
    if ml_service is None or not ml_service.loaded:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="V3 ML metadata not loaded.",
        )
    return AnalyticsService(ml_service).get_overview()


@router.get("/roadmap-modules")
async def get_future_modules(_: AuthenticatedUser = Depends(get_current_user)):
    return {"modules": FUTURE_MODULES}
