"""The agents themselves. Each one asks the AI model when it is switched on and always has a
clear rule-based answer to fall back on, so the app keeps protecting people if the AI is slow,
out of quota or not set up."""

import json
import logging
import re
from typing import Any, Literal

from pydantic import BaseModel, Field

from app.agents import prompts
from app.agents.privacy import mask
from app.providers.base import AiModel

log = logging.getLogger(__name__)

Verdict = Literal["ask", "safe", "scam"]

_SCAM_WORDS = re.compile(
    r"police|cbi|customs|court|arrest|officer|rbi|narcotic|parcel|kyc|refund|prize|lottery|won|"
    r"investment|trading|crypto|task|job|work from home|otp|screen|anydesk|teamviewer|"
    r"customer care|helpline|told me to|asked me to|said i must|on (?:the )?(?:phone|call|video)|"
    r"don'?t tell|secret|urgent|immediately|blocked|suspend|"
    r"போலீஸ்|காவல்|पुलिस|अरेस्ट|गिरफ्तार",
    re.IGNORECASE,
)
_SAFE_WORDS = re.compile(
    r"\b(?:my )?(?:son|daughter|mother|father|amma|appa|wife|husband|brother|sister|friend|shop|grocery|"
    r"rent|school fees|fees|bill|electricity bill i got|milk|vegetables|doctor|hospital|landlord|salary)\b",
    re.IGNORECASE,
)


def _parse(text: str) -> dict[str, Any] | None:
    """The model is asked for JSON; take the first JSON object in its reply."""
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if not match:
        return None
    try:
        value = json.loads(match.group(0))
    except json.JSONDecodeError:
        return None
    return value if isinstance(value, dict) else None


async def _ask_ai(ai: AiModel | None, system: str, prompt: str) -> dict[str, Any] | None:
    if ai is None:
        return None
    try:
        return _parse(await ai.generate(system, prompt))
    except Exception:
        log.warning("AI call failed; using the rule-based answer")
        return None


# ---------- Hunter Guardian ----------


class Turn(BaseModel):
    role: Literal["guardian", "person"]
    text: str = Field(max_length=600)


class GuardianIn(BaseModel):
    amount: float = Field(gt=0, le=10_000_000)
    payee: str = Field(max_length=80)
    score: int = Field(ge=0, le=100)
    reasons: list[str] = Field(default_factory=list, max_length=12)
    conversation: list[Turn] = Field(default_factory=list, max_length=20)
    language: str = Field(default="en", max_length=5)


class GuardianOut(BaseModel):
    reply: str
    verdict: Verdict
    reason: str
    by: Literal["ai", "rules"]


def guardian_rules(body: GuardianIn) -> GuardianOut:
    said = " ".join(t.text for t in body.conversation if t.role == "person")
    if _SCAM_WORDS.search(said):
        return GuardianOut(
            reply="Thank you for telling me. This is how a scam works: real officers and banks never ask "
            "for money on a call. I have stopped this payment. Please cut the call.",
            verdict="scam",
            reason="caller_pressure",
            by="rules",
        )
    if _SAFE_WORDS.search(said) and body.score < 85:
        return GuardianOut(
            reply="Thank you. That sounds like an everyday payment. Has anyone called or messaged you "
            "asking you to pay right now?"
            if len(body.conversation) < 3
            else "Okay. You can go ahead.",
            verdict="ask" if len(body.conversation) < 3 else "safe",
            reason="everyday_reason",
            by="rules",
        )
    return GuardianOut(
        reply="I paused this payment to check it with you. Who are you paying, and did someone call "
        "or message you asking you to pay?",
        verdict="ask",
        reason="need_more",
        by="rules",
    )


async def guardian_reply(ai: AiModel | None, body: GuardianIn) -> GuardianOut:
    fallback = guardian_rules(body)
    if fallback.verdict == "scam":  # a clear scam answer never waits for the AI
        return fallback
    talk = "\n".join(f"{t.role}: {mask(t.text)}" for t in body.conversation)
    prompt = (
        f"Payment paused: about ₹{round(body.amount, -2):,.0f} to a receiver, Shield Score {body.score}/100. "
        f"Warning signs: {', '.join(body.reasons) or 'none'}.\nConversation so far:\n{talk or '(none yet)'}"
    )
    data = await _ask_ai(ai, prompts.GUARDIAN + prompts.in_language(body.language), prompt)
    if data and isinstance(data.get("reply"), str) and data.get("verdict") in ("ask", "safe", "scam"):
        verdict: Verdict = data["verdict"]
        # The AI may never let through what the rules call red without a clear everyday reason.
        if verdict == "safe" and body.score >= 85 and fallback.reason != "everyday_reason":
            verdict = "ask"
        return GuardianOut(
            reply=data["reply"][:600], verdict=verdict, reason=str(data.get("reason", ""))[:120], by="ai"
        )
    return fallback


# ---------- Scam Scanner ----------


class ScanIn(BaseModel):
    kind: Literal["message", "link", "upi", "phone", "qr", "screenshot"]
    text: str = Field(min_length=1, max_length=2000)
    local_verdict: Literal["scam", "suspicious", "safe"]
    language: str = Field(default="en", max_length=5)


class ScanOut(BaseModel):
    verdict: Literal["scam", "suspicious", "safe"]
    confidence: int
    explanation: str | None
    what_to_do: list[str]
    by: Literal["ai", "rules"]


async def scan_explain(ai: AiModel | None, body: ScanIn) -> ScanOut:
    data = await _ask_ai(
        ai,
        prompts.SCANNER + prompts.in_language(body.language),
        f"Kind: {body.kind}. The app's own rules say: {body.local_verdict}.\nText:\n{mask(body.text)}",
    )
    if (
        data
        and data.get("verdict") in ("scam", "suspicious", "safe")
        and isinstance(data.get("explanation"), str)
    ):
        steps = [str(s)[:160] for s in data.get("what_to_do", []) if isinstance(s, str)][:3]
        # Never downgrade the app's own "scam" to "safe": the stricter answer wins.
        verdict = (
            data["verdict"] if not (body.local_verdict == "scam" and data["verdict"] == "safe") else "scam"
        )
        return ScanOut(
            verdict=verdict,
            confidence=max(0, min(100, int(data.get("confidence", 70)))),
            explanation=data["explanation"][:600],
            what_to_do=steps,
            by="ai",
        )
    return ScanOut(verdict=body.local_verdict, confidence=0, explanation=None, what_to_do=[], by="rules")


# ---------- Ask Hunter ----------


class AskIn(BaseModel):
    question: str = Field(min_length=1, max_length=600)
    language: str = Field(default="en", max_length=5)


class AskOut(BaseModel):
    answer: str | None
    source: str
    by: Literal["ai", "rules"]


async def ask_hunter(ai: AiModel | None, body: AskIn) -> AskOut:
    data = await _ask_ai(ai, prompts.ASK + prompts.in_language(body.language), mask(body.question))
    if data and isinstance(data.get("answer"), str):
        source = (
            data.get("source")
            if data.get("source") in ("npci", "rbi", "certin", "cybercrime", "hunter")
            else "hunter"
        )
        return AskOut(answer=data["answer"][:1200], source=str(source), by="ai")
    return AskOut(answer=None, source="hunter", by="rules")  # the app shows its built-in guide


# ---------- Complaint writer ----------


class ComplaintIn(BaseModel):
    kind: str = Field(max_length=60)
    when: str = Field(max_length=60)
    amount: float = Field(ge=0, le=10_000_000)
    caller: str = Field(default="", max_length=40)
    upi: str = Field(default="", max_length=80)
    stopped: bool = True
    notes: str = Field(default="", max_length=600)
    language: str = Field(default="en", max_length=5)


class ComplaintOut(BaseModel):
    text: str
    by: Literal["ai", "rules"]


async def write_complaint(ai: AiModel | None, body: ComplaintIn) -> ComplaintOut:
    facts = (
        f"Type: {body.kind}. When: {body.when}. Amount asked: ₹{body.amount:,.0f}. "
        f"Payment {'was stopped and not paid' if body.stopped else 'was paid'}. "
        f"Caller: [PHONE]. Scammer UPI ID: [UPI_ID]. Notes: {mask(body.notes)}"
    )
    data = await _ask_ai(ai, prompts.COMPLAINT + prompts.in_language(body.language), facts)
    if data and isinstance(data.get("text"), str):
        text = (
            data["text"]
            .replace("[PHONE]", body.caller or "[PHONE]")
            .replace("[UPI_ID]", body.upi or "[UPI_ID]")
        )
        return ComplaintOut(text=text[:2000], by="ai")
    outcome = "My payment app stopped the payment." if body.stopped else "I made the payment."
    return ComplaintOut(
        text=(
            f"On {body.when} I received a call from {body.caller or 'an unknown number'} ({body.kind}). "
            f"The caller asked me to pay ₹{body.amount:,.0f} to {body.upi or 'a UPI ID'}. {outcome} "
            "I request action against this number and UPI ID."
        ),
        by="rules",
    )
