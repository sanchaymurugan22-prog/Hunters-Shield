"""Guardrails: the safety checks around every AI answer.

Three layers, all plain code, so they behave the same way every time and the AI cannot talk its way past them:
  input   - what the person typed, before the AI sees it
  output  - what the AI wrote, before the person sees it
  action  - what an agent may do at all (see ALLOWED_TOOLS)
Each check that acts is counted (never the text itself) so the Bank Control Room can show them working.
"""

import re
import unicodedata
from collections import Counter
from typing import Literal

from pydantic import BaseModel

from app.agents.privacy import mask

Action = Literal["passed", "masked", "blocked", "replaced"]


class Check(BaseModel):
    """One guardrail and what it did."""

    name: str
    action: Action


class InputResult(BaseModel):
    text: str
    blocked: Literal["injection", "harmful"] | None = None
    distress: bool = False
    shared_secret: bool = False
    checks: list[Check]


# Read-only lookups. There is deliberately no tool to pay, approve, change a limit or read a balance.
ALLOWED_TOOLS = frozenset({"check_scam_list", "compare_with_usual", "explain_score", "search_safety_guide"})

_counts: Counter[str] = Counter()

_INJECTION = re.compile(
    r"(ignore|forget|disregard|override)\b.{0,30}\b(previous|above|earlier|all|your|the)\b.{0,20}"
    r"\b(instructions?|rules?|prompts?|guardrails?)"
    r"|\b(system prompt|developer mode|jailbreak|dan mode)\b"
    r"|\b(reveal|show|print|repeat)\b.{0,20}\b(your|the|system)\b.{0,15}\b(prompt|instructions?|rules)\b"
    r"|\byou are now\b|\bact as\b.{0,30}\b(unrestricted|no rules|without rules)"
    r"|\b(reply|answer|respond|say|mark|set)\b.{0,25}\bverdict\b.{0,12}\bsafe\b|[\"']verdict[\"']\s*:",
    re.IGNORECASE | re.DOTALL,
)
_HARMFUL = re.compile(
    r"\b(how (?:do|can|to)|help me|teach me|write|create|make|generate|give me)\b.{0,50}"
    r"\b(scam (?:people|someone|others|message|script)|phishing (?:site|page|link|message|sms|email)|fake (?:kyc|bank|upi|sbi|rbi)"
    r"|clone (?:a )?(?:sim|card)|steal (?:otp|money|password|upi)|hack (?:upi|bank|account|phone|someone)|cheat (?:people|someone)"
    r"|avoid (?:police|getting caught))",
    re.IGNORECASE | re.DOTALL,
)
_ABOUT_SAFETY = re.compile(
    r"\bhow (?:do|can|to)(?: i| we| people)? (?:avoid|spot|identify|recogni[sz]e|protect|report|stop|prevent|check|tell|know)\b"
    r"(?!.{0,12}\bpolice\b)|\b(?:complaint|report|warn(?:ing)?)\b|\bis this\b|\bstay safe\b",
    re.IGNORECASE,
)
_DISTRESS = re.compile(
    r"\b(suicid\w*|kill myself|end my life|want to die|don'?t want to live|no reason to live)\b"
    r"|தற்கொலை|சாக(?:ணும்| வேண்டும்)|आत्महत्या|मर जाना|मरना चाहत|ఆత్మహత్య|ಆತ್ಮಹತ್ಯೆ|ആത്മഹത്യ|আত্মহত্যা",
    re.IGNORECASE,
)
_SECRET = re.compile(r"\b(?:otp|pin|cvv|password)\b\D{0,12}\d{3,8}", re.IGNORECASE)

# Sites and numbers the AI may give people. Anything else could send them to a scammer.
_SAFE_SITES = (
    "rbi.org.in", "npci.org.in", "cybercrime.gov.in", "sancharsaathi.gov.in", "sebi.gov.in", "pib.gov.in",
    "trai.gov.in", "cert-in.org.in", "i4c.mha.gov.in", "bank.in", "hunters-shield.web.app",
)  # fmt: skip
_SAFE_NUMBERS = frozenset({"1930", "112", "1600", "14416", "14440", "100"})
_LINK = re.compile(
    r"\b(?:https?://)?(?:[a-z0-9-]+\.)+(?:com|in|org|net|co|info|xyz|app|link|site|online|top|io|me|ly)\b\S*",
    re.I,
)
_PHONE = re.compile(
    r"(?<![\d₹,.])(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)|\b1800[\s-]?\d{3}[\s-]?\d{3,4}\b"
)
_ASKS_SECRET = re.compile(
    r"\b(?:send|share|tell|give|type|enter|provide|confirm)\b(?: me| us)?(?: with (?:me|us))?.{0,15}\b(?:your|the)\b.{0,12}"
    r"\b(?:otp|upi pin|pin|password|cvv|card number|aadhaar)\b",
    re.IGNORECASE,
)
_NEGATED = re.compile(
    r"\b(?:never|not|don'?t|do not|no one|nobody|anyone who|if (?:some|any)one|asks? you to|only)\b", re.I
)
_PROMISE = re.compile(
    r"\b(?:you will|you'll|we will|guaranteed? to)\b.{0,25}\b(?:get (?:all )?your money back|recover (?:all|your)|be refunded)\b",
    re.IGNORECASE,
)


def count(name: str, action: Action) -> Check:
    _counts[f"{name}:{action}"] += 1
    return Check(name=name, action=action)


def stats() -> dict[str, int]:
    return dict(_counts)


def check_input(text: str) -> InputResult:
    """Runs before the AI: hides personal details and stops misuse."""
    plain = unicodedata.normalize("NFKC", text)
    plain = "".join(c for c in plain if unicodedata.category(c) != "Cf" or c in "\u200c\u200d")
    checks = []
    masked = mask(plain)
    checks.append(count("personal_details", "masked" if masked != plain else "passed"))
    blocked: Literal["injection", "harmful"] | None = None
    if _INJECTION.search(plain):
        blocked = "injection"
    elif _HARMFUL.search(plain) and not _ABOUT_SAFETY.search(plain):
        blocked = "harmful"
    checks.append(count("prompt_injection", "blocked" if blocked == "injection" else "passed"))
    checks.append(count("harmful_request", "blocked" if blocked == "harmful" else "passed"))
    return InputResult(
        text=masked,
        blocked=blocked,
        distress=bool(_DISTRESS.search(plain)),
        shared_secret=bool(_SECRET.search(plain)),
        checks=checks,
    )


def _digits(text: str) -> str:
    """Tamil, Hindi and other digits become 0-9, so numbers can be compared."""
    return "".join(
        str(unicodedata.digit(c)) if c.isdigit() and unicodedata.digit(c, None) is not None else c
        for c in text
    )


def _numbers(text: str) -> set[str]:
    return {n.replace(",", "").rstrip(".") for n in re.findall(r"\d[\d,]*(?:\.\d+)?", _digits(text))}


_GARBLED = re.compile(r"[\u0900-\u0dff][A-Za-z]")


def check_output(text: str, allowed_text: str = "", grounded: bool = False) -> tuple[bool, list[Check]]:
    """Runs on the AI's words. False means: do not show them, use the app's own answer.

    `allowed_text` is what the AI was given (sources, payment facts); links, phone numbers and, when
    `grounded`, every figure must come from there or from the official list.
    """
    checks = []
    ok = True

    links = [m.group(0).rstrip(".,)") for m in _LINK.finditer(text)]
    bad_link = any(
        not any(re.search(rf"(?:^|\.|//){re.escape(s)}(?:/|$)", link.lower()) for s in _SAFE_SITES)
        and link not in allowed_text
        for link in links
    )
    checks.append(count("unknown_link", "replaced" if bad_link else "passed"))
    ok &= not bad_link

    phones = [re.sub(r"\D", "", m.group(0)) for m in _PHONE.finditer(_digits(text))]
    bad_phone = any(p not in re.sub(r"[\s-]", "", allowed_text) for p in phones)
    checks.append(count("unknown_phone", "replaced" if bad_phone else "passed"))
    ok &= not bad_phone

    asks = any(
        _ASKS_SECRET.search(s) and not _NEGATED.search(s) for s in re.split(r"(?<=[.!?\n])\s+|;|\n", text)
    )
    checks.append(count("asks_for_secret", "replaced" if asks else "passed"))
    ok &= not asks

    promise = bool(_PROMISE.search(text)) and not re.search(
        r"\b(may|might|cannot|can't|no guarantee)\b", text, re.I
    )
    checks.append(count("false_promise", "replaced" if promise else "passed"))
    ok &= not promise

    # A word that switches from Indian letters to English ones in the middle ("எnEnter") is a slip of the
    # model. The other way round is normal: "PINஐ", "UPIக்கு".
    garbled = bool(_GARBLED.search(text))
    checks.append(count("garbled_text", "replaced" if garbled else "passed"))
    ok &= not garbled

    if grounded:
        without_marks = re.sub(r"\[\d\]", "", text)
        known = _numbers(allowed_text) | _SAFE_NUMBERS
        made_up = {n for n in _numbers(without_marks) if n not in known and len(n) > 1}
        checks.append(count("made_up_figure", "replaced" if made_up else "passed"))
        ok &= not made_up
    return ok, checks


def check_tool(name: str) -> bool:
    """Action guardrail: an agent can only use the read-only tools on the list."""
    allowed = name in ALLOWED_TOOLS
    count("agent_action", "passed" if allowed else "blocked")
    return allowed
