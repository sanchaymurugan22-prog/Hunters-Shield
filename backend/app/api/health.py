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
    return Health(
        status="ok",
        service=settings.service_name,
        version=settings.version,
        environment=settings.app_env,
        providers=dict(settings.provider_modes),
    )
