from typing import Literal

from fastapi import APIRouter, Request
from pydantic import BaseModel

from app.core.config import Settings

router = APIRouter(tags=["system"])


class Health(BaseModel):
    status: Literal["ok"]
    service: str
    version: str
    environment: str
    providers: dict[str, str]


@router.get("/health", response_model=Health)
async def health(request: Request) -> Health:
    """Liveness check used by Render, monitoring and the app's System check page."""
    settings: Settings = request.app.state.settings
    modes: dict[str, str] = dict(settings.provider_modes)
    if settings.polygon_key:
        modes["ledger"] = "polygon-amoy"  # the app tells people where their evidence is sealed
    return Health(
        status="ok",
        service=settings.service_name,
        version=settings.version,
        environment=settings.app_env,
        providers=modes,
    )
