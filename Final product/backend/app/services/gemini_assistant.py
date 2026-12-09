"""Gemini Safety Assistant provider with strict V3 guardrails, rate limits, and rule-based fallback.

Uses httpx.AsyncClient against the Gemini Developer API REST endpoint so no extra heavy
SDK packages are required on Render Free (512 MB RAM). Never overrides V3 ML decisions
and never exposes API keys to the frontend.
"""

from __future__ import annotations

from collections import deque
import json
import logging
import re
import time
from typing import Any, Deque, Dict, List, Optional, Tuple

import httpx

from app.core.config import Settings
from app.services.safety_assistant import SAFETY_REMINDERS, SafetyAssistantService

logger = logging.getLogger("hunters_shield.gemini")

LANGUAGE_NAMES: Dict[str, str] = {
    "en": "English",
    "hi": "Hindi",
    "ta": "Tamil",
    "te": "Telugu",
    "kn": "Kannada",
    "ml": "Malayalam",
    "bn": "Bengali",
    "mr": "Marathi",
    "gu": "Gujarati",
    "pa": "Punjabi",
}

SENSITIVE_INPUT_PATTERN = re.compile(
    r"\b(my\s+(upi\s+)?pin\s+is|my\s+otp\s+is|password\s+is|cvv\s+is)\b",
    re.IGNORECASE,
)


class SlidingWindowRateLimiter:
    """In-memory per-user RPM + RPD limiter to stay within Gemini Free Tier quotas."""

    def __init__(self) -> None:
        self._events: Dict[str, Deque[float]] = {}

    def allow(self, user_id: str, max_per_minute: int, max_per_day: int) -> bool:
        now = time.monotonic()
        day_cutoff = now - 86_400.0
        minute_cutoff = now - 60.0

        timestamps = self._events.setdefault(user_id, deque())
        while timestamps and timestamps[0] < day_cutoff:
            timestamps.popleft()

        if len(timestamps) >= max_per_day:
            return False

        recent_minute = sum(1 for ts in timestamps if ts >= minute_cutoff)
        if recent_minute >= max_per_minute:
            return False

        timestamps.append(now)
        return True

    def reset(self) -> None:
        self._events.clear()


_user_rate_limiter = SlidingWindowRateLimiter()


def _extract_signals(message: str, base_signals: Optional[Dict[str, int]]) -> Dict[str, int]:
    lower = message.lower()
    signals = dict(base_signals or {})
    if any(tok in lower for tok in ("otp", "pin", "mpin", "password", "cvv")):
        signals["pin_or_otp_requested"] = 1
    if any(tok in lower for tok in ("anydesk", "teamviewer", "quicksupport", "screen share", "remote")):
        signals["remote_access_requested"] = 1
    if "qr" in lower or "scan" in lower:
        signals["qr_claims_receive_money"] = 1
    if any(tok in lower for tok in ("urgent", "immediately", "block", "kyc", "suspend", "arrest", "fine")):
        signals["user_reported_urgency"] = 1
    if any(tok in lower for tok in ("call", "sms", "whatsapp", "link", "message")):
        signals["call_or_message_reported"] = 1
    return signals


def _build_system_instruction(language_code: str, latest_assessment: Optional[Dict[str, Any]]) -> str:
    language_name = LANGUAGE_NAMES.get(language_code, "English")
    assessment_block = "None provided."
    if latest_assessment and "scam_exposure_probability" in latest_assessment:
        assessment_block = json.dumps(
            {
                "assessment_type": latest_assessment.get("assessment_type"),
                "risk_decision": latest_assessment.get("risk_decision"),
                "risk_level": latest_assessment.get("risk_level"),
                "scam_exposure_probability": latest_assessment.get("scam_exposure_probability"),
                "transaction_fraud_probability": latest_assessment.get("transaction_fraud_probability"),
                "evidence": [
                    item.get("label")
                    for item in (latest_assessment.get("evidence") or [])
                    if isinstance(item, dict)
                ],
            },
            ensure_ascii=False,
        )

    return (
        "You are Hunter's Shield Safety Assistant, a helpful, empathetic AI assistant for digital "
        f"payment safety and scam awareness in India. Chat naturally in {language_name} like a "
        "knowledgeable assistant (keep terms like UPI PIN, OTP, QR, KYC clear).\n"
        "Conversation guidelines:\n"
        "1. Directly answer the user's question in a warm, natural conversational tone using clear "
        "short paragraphs or bullet steps when helpful.\n"
        "2. NEVER ask the user for, or accept, a real UPI PIN, OTP, CVV, password, or bank login.\n"
        "3. Explain clearly when relevant that scanning a QR code or entering a UPI PIN sends money "
        "and never receives funds.\n"
        "4. If a V3 ML assessment is provided below, explain its risk_decision and probabilities "
        "faithfully without overriding or softening the model's decision.\n"
        "5. Mention India's cybercrime helpline (1930 / cybercrime.gov.in) naturally when advising "
        "someone facing an active or completed scam.\n"
        "6. Return ONLY JSON with two fields: "
        '{"reply": "<natural conversational answer>", "follow_up_question": "<one helpful next question>"}.\n'
        f"Latest V3 ML Assessment Context: {assessment_block}"
    )


def _parse_gemini_output(raw_text: str, fallback_follow_up: str) -> Tuple[str, str]:
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)

    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict) and isinstance(parsed.get("reply"), str) and parsed["reply"].strip():
            follow_up = parsed.get("follow_up_question")
            if not isinstance(follow_up, str) or not follow_up.strip():
                follow_up = fallback_follow_up
            return parsed["reply"].strip(), follow_up.strip()
    except json.JSONDecodeError:
        pass

    if not cleaned:
        raise ValueError("Empty Gemini response text.")
    return cleaned, fallback_follow_up


class GeminiAssistantService:
    """Routes Safety Assistant chat to Gemini Free Tier when configured, else SafetyAssistantService."""

    def __init__(self, settings: Settings, fallback: Optional[SafetyAssistantService] = None) -> None:
        self.settings = settings
        self.fallback = fallback or SafetyAssistantService()

    def _is_gemini_enabled(self) -> bool:
        provider = self.settings.assistant_provider.strip().lower()
        return provider in {"auto", "gemini"} and bool(self.settings.gemini_api_key.strip())

    def _build_fallback_response(
        self,
        *,
        message: str,
        lang: str,
        scam_signals: Optional[Dict[str, int]],
        latest_assessment: Optional[Dict[str, Any]],
        source: str,
        gemini_status: str,
        prefix_note: Optional[str] = None,
    ) -> Dict[str, str]:
        result = self.fallback.respond_to_chat(
            message=message,
            language=lang,
            scam_signals=scam_signals,
            latest_assessment=latest_assessment,
        )
        if prefix_note:
            result["reply"] = f"{prefix_note}\n\n{result['reply']}"
        result["source"] = source
        result["gemini_status"] = gemini_status
        return result

    async def respond_to_chat(
        self,
        *,
        user_id: str,
        message: str,
        language: str = "en",
        scam_signals: Optional[Dict[str, int]] = None,
        latest_assessment: Optional[Dict[str, Any]] = None,
        history: Optional[List[Dict[str, str]]] = None,
    ) -> Dict[str, str]:
        lang = self.fallback.normalize_lang(language)

        if not self._is_gemini_enabled():
            return self._build_fallback_response(
                message=message,
                lang=lang,
                scam_signals=scam_signals,
                latest_assessment=latest_assessment,
                source="rule_based_v3",
                gemini_status="deferred_for_future_phase",
            )

        # Never forward messages that appear to share a real PIN/OTP/password to an external LLM
        if SENSITIVE_INPUT_PATTERN.search(message):
            return self._build_fallback_response(
                message=message,
                lang=lang,
                scam_signals=scam_signals,
                latest_assessment=latest_assessment,
                source="rule_based_fallback",
                gemini_status="blocked_sensitive_input",
            )

        if not _user_rate_limiter.allow(
            user_id=user_id,
            max_per_minute=self.settings.gemini_max_requests_per_minute,
            max_per_day=self.settings.gemini_daily_limit_per_user,
        ):
            logger.info("Gemini rate limit reached for user; serving rule-based fallback.")
            return self._build_fallback_response(
                message=message,
                lang=lang,
                scam_signals=scam_signals,
                latest_assessment=latest_assessment,
                source="rule_based_fallback",
                gemini_status="rate_limited_fallback",
                prefix_note="AI chat rate limit reached for now — showing deterministic V3 safety guidance.",
            )

        signals = _extract_signals(message, scam_signals)
        default_follow_up = self.fallback.ask_next_question(signals)

        contents: List[Dict[str, Any]] = []
        for turn in (history or [])[-6:]:
            role = "model" if turn.get("role") == "assistant" else "user"
            content = str(turn.get("content", "")).strip()
            if content:
                contents.append({"role": role, "parts": [{"text": content[:1500]}]})
        contents.append({"role": "user", "parts": [{"text": message.strip()}]})

        model = self.settings.gemini_model.strip() or "gemini-2.5-flash"
        endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        generation_config: Dict[str, Any] = {
            "temperature": 0.6,
            "maxOutputTokens": 1024,
            "responseMimeType": "application/json",
            "responseSchema": {
                "type": "OBJECT",
                "properties": {
                    "reply": {"type": "STRING"},
                    "follow_up_question": {"type": "STRING"},
                },
                "required": ["reply", "follow_up_question"],
            },
        }
        if "2.5" in model:
            generation_config["thinkingConfig"] = {"thinkingBudget": 0}

        payload = {
            "systemInstruction": {"parts": [{"text": _build_system_instruction(lang, latest_assessment)}]},
            "contents": contents,
            "generationConfig": generation_config,
        }
        headers = {
            "Content-Type": "application/json",
            "x-goog-api-key": self.settings.gemini_api_key.strip(),
        }
        timeout = httpx.Timeout(self.settings.gemini_timeout_seconds, connect=5.0)

        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                response = await client.post(endpoint, json=payload, headers=headers)
            response.raise_for_status()
            data = response.json()
            candidates = data.get("candidates") or []
            parts = (candidates[0].get("content") or {}).get("parts") or [] if candidates else []
            raw_text = "".join(
                str(p.get("text", ""))
                for p in parts
                if isinstance(p, dict) and not p.get("thought")
            )
            reply_text, follow_up_text = _parse_gemini_output(raw_text, default_follow_up)
            return {
                "reply": reply_text,
                "follow_up_question": follow_up_text,
                "source": "gemini",
                "language": lang,
                "safety_reminder": SAFETY_REMINDERS[lang],
                "gemini_status": f"active:{model}",
            }
        except httpx.HTTPStatusError as exc:
            logger.warning(
                "Gemini API returned HTTP %s; falling back to V3 rules.",
                exc.response.status_code,
            )
        except Exception as exc:
            logger.warning("Gemini assistant call failed (%s); falling back to V3 rules.", type(exc).__name__)

        return self._build_fallback_response(
            message=message,
            lang=lang,
            scam_signals=scam_signals,
            latest_assessment=latest_assessment,
            source="rule_based_fallback",
            gemini_status="fallback_error",
        )
