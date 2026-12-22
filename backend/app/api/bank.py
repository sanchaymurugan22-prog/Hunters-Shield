"""Hunter Engine for banks: score a payment before it goes out, with reasons.

Banks call POST /v1/score with their API key in X-API-Key. The 19 signals are the same ones the
app uses, so a bank gets the same judgement Hunter's Shield gives its own users.
"""

import math
import secrets

from fastapi import APIRouter, Header, Request
from pydantic import BaseModel, Field

from app.core.errors import AppError
from app.engine import model

router = APIRouter(prefix="/v1", tags=["bank"])
DEMO_KEY = "hs_test_demo"  # works only while no real bank keys are configured


class Signals(BaseModel):
    amount: float = Field(gt=0, le=10_000_000)
    usual_amount: float = Field(gt=0, default=2000)
    unusual_hour: bool = False
    times_paid: int = Field(ge=0, default=0)
    upi_age_days: int = Field(ge=0, default=365)
    reports: int = Field(ge=0, default=0)
    on_call: bool = False
    screen_share: bool = False
    sim_recent: bool = False
    payments_last_hour: int = Field(ge=0, default=0)
    balance: float | None = Field(default=None, gt=0)
    collect_request: bool = False
    qr_mismatch: bool = False
    new_device: bool = False
    official_looking_name: bool = False
    same_payee_last_hour: int = Field(ge=0, default=0)
    spent_today: float = Field(ge=0, default=0)
    scam_message_seen: bool = False


class ScoreOut(BaseModel):
    score: int
    level: str
    action: str
    reasons: list[str]
    model: str


def _check_key(request: Request, key: str | None) -> None:
    allowed = request.app.state.settings.bank_api_keys or [DEMO_KEY]
    if not key or not any(secrets.compare_digest(key, k) for k in allowed):
        raise AppError("bad_api_key", "Send a valid key in the X-API-Key header.", 401)


@router.post("/score")
async def score(body: Signals, request: Request, x_api_key: str | None = Header(default=None)) -> ScoreOut:
    _check_key(request, x_api_key)
    x = [
        body.amount / body.usual_amount,
        math.log10(body.amount),
        float(body.unusual_hour),
        float(min(body.times_paid, 20)),
        math.log1p(body.upi_age_days),
        float(body.reports),
        float(body.on_call),
        float(body.screen_share),
        float(body.sim_recent),
        float(body.payments_last_hour),
        min(body.amount / body.balance, 1) if body.balance else 0.05,
        float(body.amount >= 1000 and body.amount % 1000 == 0),
        float(body.collect_request),
        float(body.qr_mismatch),
        float(body.new_device),
        float(body.official_looking_name),
        float(body.same_payee_last_hour),
        (body.spent_today + body.amount) / (body.usual_amount * 3),
        float(body.scam_message_seen),
    ]
    probability, contributions = model.predict(x)
    value = max(1, min(99, round(probability * 100)))
    level = "red" if value >= 70 else "amber" if value >= 40 else "green"
    reasons = [name for name, w in sorted(contributions.items(), key=lambda kv: -kv[1]) if w > 0.4][:4]
    return ScoreOut(
        score=value,
        level=level,
        action={"red": "hold", "amber": "ask", "green": "allow"}[level],
        reasons=reasons,
        model=model.load()["name"],
    )
