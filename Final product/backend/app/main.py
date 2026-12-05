import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.ml.v3_service import V3ModelLoadError, V3ModelService

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
logger = logging.getLogger("hunters_shield.app")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    ml_service = V3ModelService(settings)
    try:
        ml_service.load()
    except V3ModelLoadError as exc:
        logger.error("V3 ML model load failed during startup: %s", exc)
    app.state.ml_service = ml_service
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        description=(
            "Hunter's Shield FastAPI backend integrating the V3 Scam Exposure & "
            "Transaction Fraud models (prototype synthetic-data models)."
        ),
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Firebase-AppCheck"],
    )

    app.include_router(api_router, prefix=settings.api_v1_prefix)
    return app


app = create_app()
