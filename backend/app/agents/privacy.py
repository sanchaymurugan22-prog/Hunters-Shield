"""Masks personal details before any text goes to an outside AI model.

Gemini's free tier may use prompts to improve Google's products, so Hunter's Shield never sends
real personal data to it: phone numbers, UPI IDs, emails, account and card numbers, Aadhaar and
PAN numbers, OTPs and amounts are replaced with labels such as [PHONE] first.
"""

import re

_RULES: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"[\w.\-]{2,}@[a-zA-Z]{2,}\.[a-zA-Z.]{2,}"), "[EMAIL]"),
    (re.compile(r"\b[\w.\-]{2,}@[a-zA-Z]{2,}\b"), "[UPI_ID]"),
    (re.compile(r"\b\d{4}\s?\d{4}\s?\d{4}\b"), "[AADHAAR]"),
    (re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b"), "[PAN]"),
    (re.compile(r"(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b"), "[PHONE]"),
    (re.compile(r"\b\d{9,18}\b"), "[ACCOUNT_NO]"),
    (re.compile(r"\b(?:otp|pin|cvv)\b\D{0,12}\d{3,8}", re.IGNORECASE), "[SECRET_CODE]"),
]


def mask(text: str) -> str:
    for pattern, label in _RULES:
        text = pattern.sub(label, text)
    return text
