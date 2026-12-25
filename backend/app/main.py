"""Hunter's Shield API entry point: `uvicorn app.main:app --reload`."""

import asyncio
import logging
import time
import uuid
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from app.api import agents, bank, evidence, health
from app.core.config import Settings, get_settings
from app.core.errors import register_error_handlers
from app.core.logging import configure_logging
from app.providers.registry import build_providers
from app.rag.search import warm

# The address the web app has inside our Android app (Capacitor).
ANDROID_APP_ORIGIN = "https://localhost"

log = logging.getLogger("hunters_shield.http")


@asynccontextmanager
async def _lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Gets the safety guide ready in the background, so the first person to ask does not wait for it."""
    task = asyncio.create_task(warm(app.state.providers.ai)) if app.state.ai_live else None
    yield
    if task:
        task.cancel()


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    configure_logging(settings.log_level)

    app = FastAPI(
        title="Hunter's Shield API",
        version=settings.version,
        # Interactive docs only outside production.
        docs_url=None if settings.app_env == "production" else "/docs",
        redoc_url=None,
        lifespan=_lifespan,
    )
    app.state.settings = settings
    app.state.providers = build_providers(settings)
    app.state.ai_live = settings.gemini_api_key is not None

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[*settings.cors_origins, ANDROID_APP_ORIGIN],
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type", "X-Request-ID", "X-API-Key"],
    )

    @app.middleware("http")
    async def request_context(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        request_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex
        started = time.perf_counter()
        response = await call_next(request)
        elapsed_ms = round((time.perf_counter() - started) * 1000, 1)
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Cache-Control"] = "no-store"
        log.info(
            "%s %s %s %sms",
            request.method,
            request.url.path,
            response.status_code,
            elapsed_ms,
            extra={"request_id": request_id},
        )
        return response

    register_error_handlers(app)
    app.include_router(health.router)
    app.include_router(agents.router)
    app.include_router(bank.router)
    app.include_router(evidence.router)
    return app


app = create_app()
