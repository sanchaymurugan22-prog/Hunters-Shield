from decimal import Decimal

import pytest

from app.core.errors import AppError
from app.core.logging import mask_personal_data
from app.providers.base import ComplaintPackage, FraudRiskLevel, PaymentRequest, PaymentStatus
from app.providers.sandbox import (
    SandboxCybercrimeReporting,
    SandboxEvidenceLedger,
    SandboxFraudRegistry,
    SandboxPaymentRail,
    SandboxTelecomSignals,
)


def request(**overrides: object) -> PaymentRequest:
    data: dict[str, object] = {
        "payer_vpa": "meena.r@hshield",
        "payee_vpa": "ravi.kumar@hsbank",
        "amount": Decimal("1500.00"),
        "client_reference": "ref-1",
    }
    data.update(overrides)
    return PaymentRequest.model_validate(data)


async def test_resolve_payee_returns_bank_verified_name() -> None:
    rail = SandboxPaymentRail()
    payee = await rail.resolve_payee("RAHUL.TRADERS@okpractice")
    assert payee is not None
    assert payee.verified_name == "Rahul Traders"
    assert await rail.resolve_payee("nobody@nowhere") is None


async def test_payment_is_idempotent_per_client_reference() -> None:
    rail = SandboxPaymentRail()
    first = await rail.initiate_payment(request())
    second = await rail.initiate_payment(request())
    assert first.status is PaymentStatus.SUCCESS
    assert first.transaction_id == second.transaction_id
    assert (await rail.payment_status(first.transaction_id)).rrn == first.rrn


async def test_payment_rules_match_upi_limits() -> None:
    rail = SandboxPaymentRail()
    with pytest.raises(AppError, match="2,00,000"):
        await rail.initiate_payment(request(amount=Decimal("200001"), client_reference="ref-2"))
    with pytest.raises(AppError, match="does not exist"):
        await rail.initiate_payment(request(payee_vpa="ghost@hsbank", client_reference="ref-3"))


async def test_telecom_risk_and_registry() -> None:
    risk = await SandboxTelecomSignals().number_risk("+917000000001")
    assert risk.fri_level is FraudRiskLevel.VERY_HIGH
    registry = SandboxFraudRegistry()
    assert (await registry.lookup("cbi.verification@okpractice")).flagged
    for i in range(3):
        await registry.report("new.mule@okpractice", "mule", f"ev-{i}")
    assert (await registry.lookup("new.mule@okpractice")).flagged


async def test_complaint_and_ledger() -> None:
    receipt = await SandboxCybercrimeReporting().submit(
        ComplaintPackage(incident_type="digital_arrest", description="Fake CBI call")
    )
    assert receipt.submitted is False
    assert any("1930" in step for step in receipt.next_steps)
    ledger = SandboxEvidenceLedger()
    anchor = await ledger.anchor("ab" * 32)
    assert anchor.transaction_hash.startswith("0x")
    assert await ledger.is_anchored("ab" * 32)


def test_logs_never_contain_personal_data() -> None:
    line = "Paid ravi.kumar@hsbank from +91 98765 44417 acct 123456789012 mail meena@example.com"
    masked = mask_personal_data(line)
    for secret in ("ravi.kumar@hsbank", "98765", "123456789012", "meena@example.com"):
        assert secret not in masked
