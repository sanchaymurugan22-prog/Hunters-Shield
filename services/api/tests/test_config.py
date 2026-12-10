import pytest
from pydantic import ValidationError

from app.core.config import Settings
from app.core.errors import ProviderNotConfiguredError
from app.providers.registry import build_providers


def make(**overrides: object) -> Settings:
    return Settings(_env_file=None, **overrides)  # type: ignore[arg-type]


def test_cors_origins_accept_comma_separated_text() -> None:
    settings = make(cors_origins="https://hunters-shield.web.app, https://hs.example.in")
    assert settings.cors_origins == ["https://hunters-shield.web.app", "https://hs.example.in"]


def test_production_refuses_practice_payments() -> None:
    with pytest.raises(ValidationError, match="sandbox payments"):
        make(app_env="production", cors_origins="https://hs.example.in")


def test_production_refuses_plain_http_origins() -> None:
    with pytest.raises(ValidationError, match="https"):
        make(app_env="production", payments_mode="live", cors_origins="http://hs.example.in")


def test_live_ai_needs_a_key() -> None:
    with pytest.raises(ValidationError, match="GEMINI"):
        make(ai_mode="live")


def test_live_connector_without_integration_fails_loudly() -> None:
    with pytest.raises(ProviderNotConfiguredError) as error:
        build_providers(make(telecom_mode="live"))
    assert "DoT" in error.value.message
