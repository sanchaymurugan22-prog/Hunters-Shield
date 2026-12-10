"""Builds the connector set from settings. Feature code asks this for connectors, never for a vendor."""

from dataclasses import dataclass

from app.core.config import Settings
from app.core.errors import ProviderNotConfiguredError
from app.providers import sandbox
from app.providers.base import (
    AiModel,
    CybercrimeReporting,
    EvidenceLedger,
    FraudRegistry,
    LanguageServices,
    Notifier,
    PaymentRail,
    TelecomSignals,
)

# What each live connector needs before it can be switched on (see docs/production-readiness.md).
LIVE_REQUIREMENTS: dict[str, str] = {
    "payments": "NPCI TPAP approval with a sponsor PSP bank, and NPCI's UPI Common Library",
    "telecom": "DoT Digital Intelligence Platform access (FRI, MNRL) through a partner bank",
    "fraud_registry": "authorised access to the I4C Suspect Registry / bank fraud intelligence",
    "cybercrime": "CFCFRMS / NCRP integration through the sponsor bank or an I4C partnership",
    "language": "Bhashini API credentials (ULCA user ID and API key)",
    "notifications": "Firebase Cloud Messaging set up in the Firebase project",
    "ledger": "deployed evidence contract address and a funded relayer wallet",
    "ai": "the Gemini live client (added in step 12)",
}


@dataclass(frozen=True)
class Providers:
    payments: PaymentRail
    telecom: TelecomSignals
    fraud_registry: FraudRegistry
    cybercrime: CybercrimeReporting
    language: LanguageServices
    notifications: Notifier
    ledger: EvidenceLedger
    ai: AiModel


def _live(name: str) -> ProviderNotConfiguredError:
    return ProviderNotConfiguredError(name, LIVE_REQUIREMENTS[name])


def build_providers(settings: Settings) -> Providers:
    for name, mode in settings.provider_modes.items():
        if mode == "live":
            # Live clients are added one by one as approvals arrive; until then, fail loudly at startup.
            raise _live(name)
    return Providers(
        payments=sandbox.SandboxPaymentRail(),
        telecom=sandbox.SandboxTelecomSignals(),
        fraud_registry=sandbox.SandboxFraudRegistry(),
        cybercrime=sandbox.SandboxCybercrimeReporting(),
        language=sandbox.SandboxLanguageServices(),
        notifications=sandbox.SandboxNotifier(),
        ledger=sandbox.SandboxEvidenceLedger(),
        ai=sandbox.SandboxAiModel(),
    )
