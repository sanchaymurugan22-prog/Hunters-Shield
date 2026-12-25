"""
Practice versions of every connector. They follow the same contracts as the live
partners, use only made-up data, and never move real money.
"""

import hashlib
import secrets
from datetime import UTC, datetime
from decimal import Decimal

from app.core.errors import AppError
from app.providers.base import (
    AiModel,
    AnchorReceipt,
    ComplaintPackage,
    ComplaintReceipt,
    CybercrimeReporting,
    EvidenceLedger,
    FraudRegistry,
    FraudRiskLevel,
    LanguageServices,
    Notifier,
    NumberRisk,
    PayeeInfo,
    PaymentRail,
    PaymentRequest,
    PaymentResult,
    PaymentStatus,
    RegistryHit,
    TelecomSignals,
)

# Practice directory of UPI IDs. The "rahul.traders" entry is the swapped-QR scam
# from the designs: the sticker says "Ganesh Sweets" but the account is someone else.
PRACTICE_PAYEES: dict[str, PayeeInfo] = {
    p.vpa: p
    for p in [
        PayeeInfo(
            vpa="ravi.kumar@hsbank",
            verified_name="Ravi Kumar",
            is_merchant=False,
            bank_name="Practice Bank",
            account_age_days=2310,
        ),
        PayeeInfo(
            vpa="annastores@hsbank",
            verified_name="Anna Stores",
            is_merchant=True,
            merchant_category="Grocery",
            bank_name="Practice Bank",
            account_age_days=1640,
        ),
        PayeeInfo(
            vpa="ganeshsweets@hsbank",
            verified_name="Ganesh Sweets",
            is_merchant=True,
            merchant_category="Food",
            bank_name="Practice Bank",
            account_age_days=980,
        ),
        PayeeInfo(
            vpa="rahul.traders@okpractice",
            verified_name="Rahul Traders",
            is_merchant=False,
            bank_name="Practice Co-op Bank",
            account_age_days=9,
        ),
        PayeeInfo(
            vpa="cbi.verification@okpractice",
            verified_name="S K Enterprises",
            is_merchant=False,
            bank_name="Practice Co-op Bank",
            account_age_days=4,
        ),
    ]
}

PRACTICE_RISKY_NUMBERS: dict[str, NumberRisk] = {
    "+917000000001": NumberRisk(
        msisdn="+917000000001", fri_level=FraudRiskLevel.VERY_HIGH, on_revocation_list=False
    ),
    "+917000000002": NumberRisk(
        msisdn="+917000000002", fri_level=FraudRiskLevel.HIGH, on_revocation_list=True
    ),
}

PRACTICE_REGISTRY: dict[str, RegistryHit] = {
    "cbi.verification@okpractice": RegistryHit(
        identifier="cbi.verification@okpractice", reports=41, flagged=True, categories=["digital_arrest"]
    ),
    "rahul.traders@okpractice": RegistryHit(
        identifier="rahul.traders@okpractice", reports=6, flagged=True, categories=["qr_swap"]
    ),
}

PRACTICE_PAYMENT_LIMIT = Decimal("200000")


def _now() -> datetime:
    return datetime.now(UTC)


class SandboxPaymentRail(PaymentRail):
    def __init__(self) -> None:
        self._payments: dict[str, PaymentResult] = {}
        self._by_reference: dict[str, str] = {}

    async def resolve_payee(self, vpa: str) -> PayeeInfo | None:
        return PRACTICE_PAYEES.get(vpa.strip().lower())

    async def initiate_payment(self, request: PaymentRequest) -> PaymentResult:
        # Idempotent: the same client reference returns the same payment.
        existing = self._by_reference.get(request.client_reference)
        if existing:
            return self._payments[existing]
        if await self.resolve_payee(request.payee_vpa) is None:
            raise AppError("payee_not_found", "This UPI ID does not exist.", 404)
        if request.amount > PRACTICE_PAYMENT_LIMIT:
            raise AppError("limit_exceeded", "UPI allows up to ₹2,00,000 per payment.", 422)
        txn_id = f"HSP{secrets.token_hex(6).upper()}"
        result = PaymentResult(
            transaction_id=txn_id,
            status=PaymentStatus.SUCCESS,
            rrn=str(secrets.randbelow(10**12)).zfill(12),
            created_at=_now(),
        )
        self._payments[txn_id] = result
        self._by_reference[request.client_reference] = txn_id
        return result

    async def payment_status(self, transaction_id: str) -> PaymentResult:
        result = self._payments.get(transaction_id)
        if result is None:
            raise AppError("payment_not_found", "No payment with this ID.", 404)
        return result


class SandboxTelecomSignals(TelecomSignals):
    async def number_risk(self, msisdn: str) -> NumberRisk:
        return PRACTICE_RISKY_NUMBERS.get(
            msisdn, NumberRisk(msisdn=msisdn, fri_level=FraudRiskLevel.NONE, on_revocation_list=False)
        )


class SandboxFraudRegistry(FraudRegistry):
    def __init__(self) -> None:
        self._reports: dict[str, RegistryHit] = {k: v.model_copy() for k, v in PRACTICE_REGISTRY.items()}

    async def lookup(self, identifier: str) -> RegistryHit:
        return self._reports.get(identifier, RegistryHit(identifier=identifier, reports=0, flagged=False))

    async def report(self, identifier: str, category: str, evidence_ref: str) -> str:
        hit = await self.lookup(identifier)
        categories = sorted({*hit.categories, category})
        self._reports[identifier] = RegistryHit(
            identifier=identifier,
            reports=hit.reports + 1,
            flagged=hit.reports + 1 >= 3,
            categories=categories,
        )
        return f"REG-{hashlib.sha256(f'{identifier}{evidence_ref}'.encode()).hexdigest()[:10].upper()}"


class SandboxCybercrimeReporting(CybercrimeReporting):
    async def submit(self, package: ComplaintPackage) -> ComplaintReceipt:
        return ComplaintReceipt(
            reference=f"PRACTICE-NCRP-{secrets.token_hex(4).upper()}",
            channel="practice",
            submitted=False,
            next_steps=[
                "Call 1930 now if money has left your account: the first hours matter most.",
                "File the prepared complaint at cybercrime.gov.in (it is ready to copy).",
                "Tell your bank to block the transaction and the receiver's account.",
            ],
        )


class SandboxLanguageServices(LanguageServices):
    async def translate(self, text: str, source: str, target: str) -> str:
        # Practice mode returns the text unchanged; the app falls back to its own translations.
        return text


class SandboxNotifier(Notifier):
    def __init__(self) -> None:
        self.sent: list[dict[str, object]] = []

    async def send(self, user_id: str, title: str, body: str, data: dict[str, str] | None = None) -> str:
        message_id = f"msg-{secrets.token_hex(6)}"
        self.sent.append(
            {"id": message_id, "user_id": user_id, "title": title, "body": body, "data": data or {}}
        )
        return message_id


class SandboxEvidenceLedger(EvidenceLedger):
    def __init__(self) -> None:
        self._anchors: dict[str, AnchorReceipt] = {}

    async def anchor(self, merkle_root: str) -> AnchorReceipt:
        receipt = AnchorReceipt(
            merkle_root=merkle_root,
            transaction_hash="0x" + hashlib.sha256(f"practice:{merkle_root}".encode()).hexdigest(),
            network="practice-ledger",
            anchored_at=_now(),
        )
        self._anchors[merkle_root] = receipt
        return receipt

    async def is_anchored(self, merkle_root: str) -> bool:
        return merkle_root in self._anchors

    async def find(self, transaction_hash: str) -> AnchorReceipt | None:
        return next((a for a in self._anchors.values() if a.transaction_hash == transaction_hash), None)


class SandboxAiModel(AiModel):
    async def generate(self, system: str, prompt: str) -> str:
        return (
            "Practice AI reply. Turn on the live AI connector (Gemini) to get real answers. "
            "Remember: real police, banks and government officers never ask you to pay on a call."
        )
