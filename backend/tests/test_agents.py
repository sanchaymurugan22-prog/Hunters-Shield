import json

import pytest
from fastapi.testclient import TestClient

from app.agents import service
from app.agents.privacy import mask
from app.providers.base import AiModel


class FakeAi(AiModel):
    def __init__(self, reply: dict[str, object] | str) -> None:
        self.reply = reply
        self.prompts: list[str] = []

    async def generate(self, system: str, prompt: str) -> str:
        self.prompts.append(prompt)
        return self.reply if isinstance(self.reply, str) else json.dumps(self.reply)


class BrokenAi(AiModel):
    async def generate(self, system: str, prompt: str) -> str:
        raise TimeoutError("quota")


def test_masks_personal_details_before_any_ai_call() -> None:
    text = (
        "Call 98765 43210 or pay rbi.safe.acc@ybl, mail me at meena@gmail.com, "
        "A/c 123456789012, OTP is 482913"
    )
    out = mask(text)
    for secret in ("98765", "rbi.safe.acc@ybl", "meena@gmail.com", "123456789012", "482913"):
        assert secret not in out
    assert "[PHONE]" in out and "[UPI_ID]" in out and "[EMAIL]" in out


def _guardian(*said: str, score: int = 94) -> service.GuardianIn:
    turns = [service.Turn(role="person", text=s) for s in said]
    return service.GuardianIn(
        amount=48000, payee="RBI Safe Account", score=score, reasons=["reportedCall"], conversation=turns
    )


async def test_guardian_stops_a_digital_arrest_story_without_waiting_for_ai() -> None:
    ai = FakeAi({"reply": "ok", "verdict": "safe", "reason": "x"})
    out = await service.guardian_reply(
        ai, _guardian("A CBI officer on video call told me to pay to clear my name")
    )
    assert out.verdict == "scam" and out.by == "rules"
    assert ai.prompts == []


async def test_guardian_asks_the_ai_and_sends_it_only_masked_text() -> None:
    ai = FakeAi({"reply": "Who is this payment for?", "verdict": "ask", "reason": "need_more"})
    out = await service.guardian_reply(ai, _guardian("it is for 98765 43210"))
    assert out.by == "ai" and out.verdict == "ask"
    assert "98765" not in ai.prompts[0]


async def test_ai_cannot_wave_through_a_red_payment_without_an_everyday_reason() -> None:
    ai = FakeAi({"reply": "Fine", "verdict": "safe", "reason": "x"})
    out = await service.guardian_reply(ai, _guardian("hmm I am not sure", score=95))
    assert out.verdict == "ask"


async def test_falls_back_to_rules_when_the_ai_fails() -> None:
    out = await service.guardian_reply(BrokenAi(), _guardian("for my son"))
    assert out.by == "rules"


async def test_scanner_never_downgrades_a_scam_to_safe() -> None:
    ai = FakeAi({"verdict": "safe", "confidence": 80, "explanation": "Looks fine.", "what_to_do": []})
    body = service.ScanIn(kind="message", text="Your KYC expired, click sbi-kyc.in", local_verdict="scam")
    out = await service.scan_explain(ai, body)
    assert out.verdict == "scam"


async def test_complaint_puts_the_real_numbers_back_after_the_ai_writes_it() -> None:
    ai = FakeAi({"text": "I got a call from [PHONE] asking me to pay [UPI_ID]."})
    body = service.ComplaintIn(
        kind="digital arrest",
        when="10 Dec 2026",
        amount=48000,
        caller="+91 90000 12741",
        upi="rbi.safe.acc@ybl",
    )
    out = await service.write_complaint(ai, body)
    assert "+91 90000 12741" in out.text and "rbi.safe.acc@ybl" in out.text
    assert "90000" not in ai.prompts[0]


def test_agent_endpoints_answer_with_rules_when_no_ai_key(client: TestClient) -> None:
    r = client.post(
        "/v1/guardian/reply",
        json={
            "amount": 48000,
            "payee": "x",
            "score": 94,
            "conversation": [{"role": "person", "text": "police said pay now"}],
        },
    )
    assert r.status_code == 200 and r.json()["verdict"] == "scam"
    r = client.post("/v1/ask", json={"question": "Is it safe to share my UPI ID?"})
    body = r.json()
    assert r.status_code == 200 and body["by"] == "guide"  # RAG answers with the official advice itself
    assert body["sources"][0]["url"].startswith("https://")


@pytest.mark.parametrize("path", ["/v1/ask"])
def test_rate_limit_stops_floods(client: TestClient, path: str) -> None:
    codes = [
        client.post(path, json={"question": "hi"}, headers={"X-Forwarded-For": "9.9.9.9"}).status_code
        for _ in range(45)
    ]
    assert 429 in codes


async def test_complaint_about_a_reported_scammer_has_no_payment_or_caller_in_it() -> None:
    ai = FakeAi({"text": "I came across a scam that used [UPI_ID]."})
    body = service.ComplaintIn(kind="Scam reported by me", when="26 Dec 2026", amount=0, upi="fake.job@ybl")
    out = await service.write_complaint(ai, body)
    assert "fake.job@ybl" in out.text
    assert "₹0" not in ai.prompts[0] and "[PHONE]" not in ai.prompts[0]
