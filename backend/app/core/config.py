"""Backend settings, read from environment variables (and backend/.env locally)."""

from functools import lru_cache
from typing import Annotated, Literal, Self

from pydantic import AliasChoices, Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

ProviderMode = Literal["sandbox", "live"]
AppEnv = Literal["local", "test", "staging", "production"]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_prefix="HS_", extra="ignore", env_ignore_empty=True, populate_by_name=True
    )

    app_env: AppEnv = "local"
    service_name: str = "hunters-shield-api"
    version: str = "0.1.0"
    log_level: str = "INFO"

    # Browsers allowed to call the API (the web app's addresses), comma-separated.
    cors_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: [
            "http://localhost:5173",
            "http://localhost:4173",
            "https://hunters-shield.web.app",
            "https://hunters-shield.firebaseapp.com",
        ]
    )

    # Firebase project whose sign-in tokens the API trusts.
    firebase_project_id: str = "hunters-shield"

    # Payment data must stay in India (RBI storage-of-payment-data directive, 2018).
    data_region: str = "asia-south1"

    # One switch per official connector. "sandbox" = practice version built into this app.
    # "live" = the real partner, possible only after the approval listed in
    # docs/production-readiness.md.
    payments_mode: ProviderMode = "sandbox"  # NPCI UPI via a sponsor PSP bank
    telecom_mode: ProviderMode = "sandbox"  # DoT FRI / MNRL, SIM-swap signals
    fraud_registry_mode: ProviderMode = "sandbox"  # I4C suspect registry, bank intel
    cybercrime_mode: ProviderMode = "sandbox"  # NCRP / CFCFRMS (1930) via a bank or I4C
    language_mode: ProviderMode = "sandbox"  # Bhashini
    notifications_mode: ProviderMode = "sandbox"  # Firebase Cloud Messaging
    ledger_mode: ProviderMode = "sandbox"  # Polygon evidence anchoring
    ai_mode: ProviderMode = "sandbox"  # Gemini

    # Google's usual name for the key works too, so a key already saved on the server is enough.
    gemini_api_key: SecretStr | None = Field(
        default=None, validation_alias=AliasChoices("HS_GEMINI_API_KEY", "GEMINI_API_KEY")
    )
    # Fast models that answer at once. The second one is used when the first is busy, slow or retired.
    gemini_model: str = "gemini-3.5-flash-lite,gemini-3.1-flash-lite"
    # Bank Control Room / Hunter Engine API keys for partner banks, comma-separated.
    bank_api_keys: Annotated[list[str], NoDecode] = Field(default_factory=list)
    # Polygon evidence anchoring: free public addresses of the Amoy test network, tried in this order.
    polygon_rpc_urls: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: [
            "https://polygon-amoy.drpc.org",
            "https://polygon-amoy-bor-rpc.publicnode.com",
            "https://polygon-amoy.api.onfinality.io/public",
        ]
    )
    # Leave empty: the first seal puts our contract on the chain by itself.
    polygon_contract: str | None = None
    # A test-only wallet. Never one that holds real money.
    polygon_private_key: SecretStr | None = Field(
        default=None, validation_alias=AliasChoices("POLYGON_WALLET_KEY", "HS_POLYGON_PRIVATE_KEY")
    )

    @model_validator(mode="before")
    @classmethod
    def _split_origins(cls, data: object) -> object:
        if isinstance(data, dict):
            raw = data.get("cors_origins")
            if isinstance(raw, str):
                data["cors_origins"] = [o.strip() for o in raw.split(",") if o.strip()]
            rpcs = data.get("polygon_rpc_urls")
            if isinstance(rpcs, str):
                data["polygon_rpc_urls"] = [u.strip() for u in rpcs.split(",") if u.strip()]
            keys = data.get("bank_api_keys")
            if isinstance(keys, str):
                data["bank_api_keys"] = [k.strip() for k in keys.split(",") if k.strip()]
        return data

    @model_validator(mode="after")
    def _production_rules(self) -> Self:
        if self.app_env == "production":
            if self.payments_mode != "live":
                raise ValueError("Production cannot run on sandbox payments: set HS_PAYMENTS_MODE=live.")
            if any(o.startswith("http://") for o in self.cors_origins):
                raise ValueError("Production allows only https:// origins.")
        if self.ai_mode == "live" and self.gemini_api_key is None:
            raise ValueError("HS_AI_MODE=live needs HS_GEMINI_API_KEY.")
        return self

    @property
    def polygon_key(self) -> str | None:
        """The wallet key that switches Polygon on, or None when it is missing or empty."""
        return (
            (self.polygon_private_key.get_secret_value().strip() or None)
            if self.polygon_private_key
            else None
        )

    @property
    def provider_modes(self) -> dict[str, ProviderMode]:
        return {
            "payments": self.payments_mode,
            "telecom": self.telecom_mode,
            "fraud_registry": self.fraud_registry_mode,
            "cybercrime": self.cybercrime_mode,
            "language": self.language_mode,
            "notifications": self.notifications_mode,
            "ledger": self.ledger_mode,
            "ai": self.ai_mode,
        }


@lru_cache
def get_settings() -> Settings:
    return Settings()
