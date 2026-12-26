"""
Connectors to the outside world.

Every place where Hunter's Shield depends on an official partner (NPCI/UPI, a bank,
the telecom department, I4C, Bhashini, ...) is hidden behind one of these interfaces.
The app only talks to the interface. Each interface has:

  * a sandbox implementation (app/providers/sandbox/) that behaves like the real thing
    with practice data, so every feature works end to end today, and
  * a live implementation, added when the approval in docs/production-readiness.md exists.

Switching is configuration only (HS_<NAME>_MODE=live); no feature code changes.
"""

from abc import ABC, abstractmethod
from datetime import datetime
from decimal import Decimal
from enum import StrEnum

from pydantic import BaseModel, Field

# ---------- Payments (UPI) ----------


class PayeeInfo(BaseModel):
    vpa: str
    verified_name: str = Field(description="Name registered with the payee's bank, from the UPI network")
    is_merchant: bool
    merchant_category: str | None = None
    bank_name: str
    account_age_days: int | None = Field(default=None, description="Shared only where the rail provides it")


class PaymentStatus(StrEnum):
    PENDING = "pending"
    SUCCESS = "success"
    FAILED = "failed"
    CANCELLED = "cancelled"


class PaymentRequest(BaseModel):
    payer_vpa: str
    payee_vpa: str
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    note: str | None = Field(default=None, max_length=50)
    client_reference: str = Field(description="Idempotency key from the app")


class PaymentResult(BaseModel):
    transaction_id: str
    status: PaymentStatus
    rrn: str | None = Field(default=None, description="Retrieval reference number from the UPI network")
    created_at: datetime


class PaymentRail(ABC):
    """
    UPI access. Live: NPCI UPI through a sponsor PSP bank (Hunter's Shield as a TPAP).
    The UPI PIN is never seen by this backend: in live mode it is captured on the
    device by NPCI's Common Library and goes encrypted to the bank.
    """

    @abstractmethod
    async def resolve_payee(self, vpa: str) -> PayeeInfo | None: ...

    @abstractmethod
    async def initiate_payment(self, request: PaymentRequest) -> PaymentResult: ...

    @abstractmethod
    async def payment_status(self, transaction_id: str) -> PaymentResult: ...


# ---------- Telecom signals ----------


class FraudRiskLevel(StrEnum):
    NONE = "none"
    MEDIUM = "medium"
    HIGH = "high"
    VERY_HIGH = "very_high"


class NumberRisk(BaseModel):
    msisdn: str
    fri_level: FraudRiskLevel = Field(description="DoT Financial Fraud Risk Indicator")
    on_revocation_list: bool = Field(description="On DoT's Mobile Number Revocation List (MNRL)")
    sim_changed_hours_ago: int | None = Field(default=None, description="Recent SIM swap, if known")


class TelecomSignals(ABC):
    """Live: DoT Digital Intelligence Platform (FRI, MNRL) via the sponsor bank; operator SIM-swap APIs."""

    @abstractmethod
    async def number_risk(self, msisdn: str) -> NumberRisk: ...


# ---------- Shared fraud registry ----------


class RegistryHit(BaseModel):
    identifier: str
    reports: int
    flagged: bool
    categories: list[str] = []


class FraudRegistry(ABC):
    """Live: I4C Suspect Registry and bank/NPCI fraud intelligence, through authorised access."""

    @abstractmethod
    async def lookup(self, identifier: str) -> RegistryHit: ...

    @abstractmethod
    async def report(self, identifier: str, category: str, evidence_ref: str) -> str: ...


# ---------- Cybercrime complaints ----------


class ComplaintPackage(BaseModel):
    incident_type: str
    amount_lost: Decimal = Decimal(0)
    transaction_ids: list[str] = []
    suspect_identifiers: list[str] = []
    description: str
    evidence_refs: list[str] = []


class ComplaintReceipt(BaseModel):
    reference: str
    channel: str
    submitted: bool
    next_steps: list[str]


class CybercrimeReporting(ABC):
    """
    Live: NCRP (cybercrime.gov.in) / CFCFRMS (helpline 1930). There is no public filing
    API: filing goes through the sponsor bank's CFCFRMS link or an I4C partnership.
    """

    @abstractmethod
    async def submit(self, package: ComplaintPackage) -> ComplaintReceipt: ...


# ---------- Language ----------


class LanguageServices(ABC):
    """Live: Bhashini (MeitY) for translation, speech-to-text and text-to-speech in Indian languages."""

    @abstractmethod
    async def translate(self, text: str, source: str, target: str) -> str: ...


# ---------- Notifications ----------


class Notifier(ABC):
    """Live: Firebase Cloud Messaging (web push now, Android later)."""

    @abstractmethod
    async def send(self, user_id: str, title: str, body: str, data: dict[str, str] | None = None) -> str: ...


# ---------- Evidence ledger ----------


class AnchorReceipt(BaseModel):
    merkle_root: str
    transaction_hash: str
    network: str
    anchored_at: datetime


class LedgerStatus(BaseModel):
    """Where seals go now. A wallet address and a contract address are public by design."""

    network: str
    ready: bool
    wallet: str | None = None
    contract: str | None = None
    test_pol: float | None = None
    note: str | None = None


class EvidenceLedger(ABC):
    """Live: smart contract on Polygon (Amoy testnet first, then mainnet). Only hashes go on-chain."""

    @abstractmethod
    async def anchor(self, merkle_root: str) -> AnchorReceipt: ...

    @abstractmethod
    async def is_anchored(self, merkle_root: str) -> bool: ...

    @abstractmethod
    async def find(self, transaction_hash: str) -> AnchorReceipt | None:
        """Reads a seal back from the ledger, so anyone can check it without trusting this server."""

    async def status(self) -> LedgerStatus:
        """Which ledger is used, for the setup steps. A practice ledger is always ready."""
        return LedgerStatus(network="practice-ledger", ready=True)


# ---------- AI ----------


class AiModel(ABC):
    """Live: Google Gemini. Only masked or practice data may be sent."""

    @abstractmethod
    async def generate(self, system: str, prompt: str) -> str: ...

    async def embed(self, texts: list[str]) -> list[list[float]]:
        """Turns texts into vectors for meaning search. Optional: RAG uses word search without it."""
        raise NotImplementedError
