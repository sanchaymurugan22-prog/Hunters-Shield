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
    "ai": "HS_GEMINI_API_KEY (a Gemini API key) set on the server",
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
        if name in ("ai", "ledger"):
            continue  # these two have live clients; checked below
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
        ledger=_ledger(settings),
        ai=_ai(settings),
    )


def _ai(settings: Settings) -> AiModel:
    # A Gemini key on the server switches the AI on; without one the agents use their rules.
    if settings.gemini_api_key:
        from app.providers.live.gemini import GeminiAiModel

        return GeminiAiModel(settings.gemini_api_key.get_secret_value(), settings.gemini_model)
    if settings.ai_mode == "live":
        raise _live("ai")
    return sandbox.SandboxAiModel()


def _ledger(settings: Settings) -> EvidenceLedger:
    # A wallet key on the server switches Polygon on. Without one, seals go to the practice ledger.
    if settings.polygon_private_key and settings.polygon_private_key.get_secret_value().strip():
        from app.providers.live.polygon import PolygonEvidenceLedger

        return PolygonEvidenceLedger(
            settings.polygon_rpc_urls,
            settings.polygon_private_key.get_secret_value().strip(),
            practice=sandbox.SandboxEvidenceLedger(),
            contract=settings.polygon_contract,
        )
    if settings.ledger_mode == "live":
        raise _live("ledger")
    return sandbox.SandboxEvidenceLedger()
