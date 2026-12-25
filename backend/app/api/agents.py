"""AI agent endpoints used by the app. Each one answers even when the AI is off (rule-based)."""

from fastapi import APIRouter, Request

from app.agents import guardrails, service
from app.core.ratelimit import RateLimiter

router = APIRouter(prefix="/v1", tags=["agents"])
_limit = RateLimiter(limit=40, window_seconds=600)


def _guard(request: Request) -> None:
    who = request.headers.get("X-Forwarded-For", "").split(",")[0].strip() or (
        request.client.host if request.client else "?"
    )
    _limit.check(who)


def _ai(request: Request):  # type: ignore[no-untyped-def]
    return request.app.state.providers.ai if request.app.state.ai_live else None


@router.post("/guardian/reply")
async def guardian(body: service.GuardianIn, request: Request) -> service.GuardianOut:
    _guard(request)
    return await service.guardian_reply(_ai(request), body)


@router.post("/scan/explain")
async def scan(body: service.ScanIn, request: Request) -> service.ScanOut:
    _guard(request)
    return await service.scan_explain(_ai(request), body)


@router.post("/ask")
async def ask(body: service.AskIn, request: Request) -> service.AskOut:
    _guard(request)
    return await service.ask_hunter(_ai(request), body)


@router.post("/complaint")
async def complaint(body: service.ComplaintIn, request: Request) -> service.ComplaintOut:
    _guard(request)
    return await service.write_complaint(_ai(request), body)


@router.get("/guardrails")
async def guardrail_counts() -> dict[str, int]:
    """How often each guardrail passed or stepped in since the server started. Counts only, never text."""
    return guardrails.stats()
