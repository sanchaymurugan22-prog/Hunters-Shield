from functools import lru_cache
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    app_name: str = "Hunter's Shield API"
    api_v1_prefix: str = "/api/v1"
    allowed_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "https://hunters-shield.web.app,https://hunters-shield.firebaseapp.com"
    )

    # Relative path from Final product/backend/ to Hunters Shield ML System
    ml_system_path: str = "../../Hunters Shield ML System"
    # auto | external | packaged
    ml_artifact_source: str = "auto"

    # Firebase Admin settings
    firebase_project_id: str = "hunters-shield"
    google_application_credentials: str = ""
    firebase_service_account_json: str = ""
    firebase_auth_required: bool = True
    firebase_app_check_enabled: bool = False
    dev_allow_mock_auth: bool = True

    # Safety Assistant provider (Gemini Free Tier when GEMINI_API_KEY is set; rule_based_v3 fallback)
    assistant_provider: str = "auto"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    gemini_timeout_seconds: float = 12.0
    gemini_max_requests_per_minute: int = 10
    gemini_daily_limit_per_user: int = 50

    @property
    def cors_origins(self) -> List[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]

    @property
    def resolved_external_ml_path(self) -> Path:
        raw = Path(self.ml_system_path)
        if raw.is_absolute():
            return raw
        return (BACKEND_ROOT / raw).resolve()

    @property
    def packaged_ml_path(self) -> Path:
        return (BACKEND_ROOT / "app" / "ml" / "packaged_v3").resolve()


@lru_cache
def get_settings() -> Settings:
    return Settings()
