import json
import shutil
import sys
from pathlib import Path

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.ml.v3_service import V3ModelLoadError, V3ModelService

BACKEND_ROOT = Path(__file__).resolve().parents[1]
EXTERNAL_ML_ROOT = (BACKEND_ROOT / ".." / ".." / "Hunters Shield ML System").resolve()
AUTH_HEADERS = {"Authorization": "Bearer DEV_LOCAL_DEMO_TOKEN"}


def test_v3_predictions_match_original_risk_engine():
    """Verify FastAPI V3ModelService produces identical outputs to original risk_engine_v3.py."""
    sys.path.insert(0, str(EXTERNAL_ML_ROOT / "src"))
    from risk_engine_v3 import assess, load_engine

    orig_models, orig_thresholds = load_engine()
    samples = pd.read_csv(EXTERNAL_ML_ROOT / "data" / "sample_transactions_v3.csv").head(5)

    settings = Settings(ml_artifact_source="external")
    service = V3ModelService(settings)
    service.load()

    expected_features = json.loads(
        (EXTERNAL_ML_ROOT / "models" / "model_features_v3.json").read_text(encoding="utf-8")
    )
    assert service.features == expected_features
    assert len(service.features) == 24

    for _, row in samples.iterrows():
        row_dict = row.to_dict()
        orig = assess(row_dict, orig_models, orig_thresholds)
        wrapped = service.predict_raw(row_dict)

        assert abs(wrapped["scam_exposure_probability"] - orig["scam_exposure_probability"]) < 1e-12
        assert abs(wrapped["transaction_fraud_probability"] - orig["transaction_fraud_probability"]) < 1e-12
        assert wrapped["risk_decision"] == orig["risk_decision"]


def test_packaged_artifacts_load_and_match():
    """Verify packaged_v3 artifacts load cleanly and match external model probabilities."""
    packaged_dir = BACKEND_ROOT / "app" / "ml" / "packaged_v3"
    assert (packaged_dir / "manifest.json").exists()

    ext_service = V3ModelService(Settings(ml_artifact_source="external"))
    ext_service.load()
    pkg_service = V3ModelService(Settings(ml_artifact_source="packaged"))
    pkg_service.load()

    sample = pd.read_csv(EXTERNAL_ML_ROOT / "data" / "sample_transactions_v3.csv").iloc[0].to_dict()
    ext_res = ext_service.predict_raw(sample)
    pkg_res = pkg_service.predict_raw(sample)

    assert ext_res["scam_exposure_probability"] == pkg_res["scam_exposure_probability"]
    assert ext_res["transaction_fraud_probability"] == pkg_res["transaction_fraud_probability"]
    assert ext_res["risk_decision"] == pkg_res["risk_decision"]


def test_api_health_and_auth_protection():
    app = create_app()
    with TestClient(app) as client:
        health = client.get("/api/v1/health")
        assert health.status_code == 200
        body = health.json()
        assert body["status"] == "ok"
        assert body["models_loaded"] is True
        assert body["feature_count"] == 24

        # Unauthenticated requests to protected routes must fail with 401
        unauth = client.get("/api/v1/assessments/presets")
        assert unauth.status_code == 401


def test_production_mode_rejects_mock_token(monkeypatch):
    from app.core.config import get_settings

    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DEV_ALLOW_MOCK_AUTH", "false")
    get_settings.cache_clear()
    try:
        app = create_app()
        with TestClient(app) as client:
            res = client.get("/api/v1/assessments/presets", headers=AUTH_HEADERS)
            assert res.status_code in (401, 503)
    finally:
        get_settings.cache_clear()


def test_scam_exposure_and_fraud_endpoints():
    app = create_app()
    with TestClient(app) as client:
        presets = client.get("/api/v1/assessments/presets", headers=AUTH_HEADERS)
        assert presets.status_code == 200
        preset_list = presets.json()["presets"]
        assert len(preset_list) == 3

        low_risk_features = preset_list[0]["features"]
        scam_res = client.post(
            "/api/v1/assessments/scam-exposure",
            json={"features": low_risk_features, "language": "en"},
            headers=AUTH_HEADERS,
        )
        assert scam_res.status_code == 200
        assert scam_res.json()["risk_decision"] == "ALLOW"
        assert scam_res.json()["prototype_only"] is True

        high_risk_features = preset_list[2]["features"]
        fraud_res = client.post(
            "/api/v1/assessments/transaction-fraud",
            json={"features": high_risk_features, "recipient_label": "Unknown QR", "language": "hi"},
            headers=AUTH_HEADERS,
        )
        assert fraud_res.status_code == 200
        fraud_data = fraud_res.json()
        assert fraud_data["risk_decision"] in {"VERIFY", "BLOCK_RECOMMENDATION"}
        assert fraud_data["scam_exposure_probability"] > 0.5
        assert len(fraud_data["evidence"]) >= 1

        # Input validation check: negative amount rejected
        bad_features = dict(low_risk_features, amount_inr=-50)
        bad_res = client.post(
            "/api/v1/assessments/transaction-fraud",
            json={"features": bad_features, "language": "en"},
            headers=AUTH_HEADERS,
        )
        assert bad_res.status_code == 422


def test_rule_based_assistant_and_analytics_endpoints():
    app = create_app()
    with TestClient(app) as client:
        chat = client.post(
            "/api/v1/assistant/chat",
            json={
                "message": "Someone called urgently asking for OTP and AnyDesk for KYC",
                "language": "ta",
            },
            headers=AUTH_HEADERS,
        )
        assert chat.status_code == 200
        chat_data = chat.json()
        assert chat_data["source"] == "rule_based_v3"
        assert chat_data["gemini_status"] == "deferred_for_future_phase"
        assert "UPI PIN" in chat_data["safety_reminder"]

        analytics = client.get("/api/v1/analytics/overview", headers=AUTH_HEADERS)
        assert analytics.status_code == 200
        an_data = analytics.json()
        assert an_data["dataset_summary"]["total_synthetic_transactions"] == 50000
        assert len(an_data["scenario_outcomes"]) == 12


def _copy_packaged_v3(tmp_path: Path) -> Path:
    dest = tmp_path / "packaged_v3"
    shutil.copytree(BACKEND_ROOT / "app" / "ml" / "packaged_v3", dest)
    return dest


def test_packaged_checksum_accepts_lf_text_files_with_crlf_manifest(tmp_path):
    """LF-normalized JSON/CSV files (Linux checkout) pass against CRLF manifest hashes."""
    pkg_dir = _copy_packaged_v3(tmp_path)
    for rel_path in (
        "models/model_features_v3.json",
        "reports/model_evaluation_v3.json",
        "reports/scenario_outcomes_v3.csv",
    ):
        target = pkg_dir / rel_path
        target.write_bytes(target.read_bytes().replace(b"\r\n", b"\n"))

    service = V3ModelService(Settings(ml_artifact_source="packaged"))
    service._verify_packaged_checksums(pkg_dir)


def test_packaged_checksum_accepts_crlf_text_files(tmp_path):
    """CRLF JSON/CSV files (Windows checkout) pass verification."""
    pkg_dir = _copy_packaged_v3(tmp_path)
    for rel_path in (
        "models/model_features_v3.json",
        "reports/model_evaluation_v3.json",
        "reports/scenario_outcomes_v3.csv",
    ):
        target = pkg_dir / rel_path
        crlf_bytes = target.read_bytes().replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
        target.write_bytes(crlf_bytes)

    service = V3ModelService(Settings(ml_artifact_source="packaged"))
    service._verify_packaged_checksums(pkg_dir)


@pytest.mark.parametrize(
    "rel_path",
    [
        "models/model_features_v3.json",
        "reports/model_evaluation_v3.json",
        "reports/scenario_outcomes_v3.csv",
    ],
)
def test_packaged_checksum_rejects_tampered_text_files(tmp_path, rel_path):
    """Any content modification to packaged JSON or CSV artifacts must fail verification."""
    pkg_dir = _copy_packaged_v3(tmp_path)
    target = pkg_dir / rel_path
    target.write_bytes(target.read_bytes() + b" ")

    service = V3ModelService(Settings(ml_artifact_source="packaged"))
    with pytest.raises(V3ModelLoadError, match=rel_path):
        service._verify_packaged_checksums(pkg_dir)


@pytest.mark.parametrize(
    "rel_path",
    [
        "models/scam_exposure_v3.pkl",
        "models/transaction_fraud_v3.pkl",
    ],
)
def test_packaged_checksum_rejects_tampered_pkl_files(tmp_path, rel_path):
    """Binary PKL model files enforce strict raw-byte SHA-256 verification."""
    pkg_dir = _copy_packaged_v3(tmp_path)
    target = pkg_dir / rel_path
    raw = bytearray(target.read_bytes())
    raw[-1] ^= 0x01
    target.write_bytes(bytes(raw))

    service = V3ModelService(Settings(ml_artifact_source="packaged"))
    with pytest.raises(V3ModelLoadError, match=rel_path):
        service._verify_packaged_checksums(pkg_dir)


def _reset_firebase_security_state(monkeypatch):
    from app.core import security
    from app.core.config import get_settings

    monkeypatch.setattr(security, "_firebase_app", None)
    monkeypatch.setattr(security, "_firebase_init_attempted", False)
    monkeypatch.setattr(security, "_firebase_has_credentials", False)
    get_settings.cache_clear()


def test_public_firebase_token_verification_without_service_account(monkeypatch):
    """Firebase ID tokens verify via Google public certs without service-account credentials."""
    from google.oauth2 import id_token as google_id_token
    from app.core import security
    from app.core.config import get_settings

    _reset_firebase_security_state(monkeypatch)
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DEV_ALLOW_MOCK_AUTH", "false")
    monkeypatch.setenv("FIREBASE_PROJECT_ID", "hunters-shield")
    monkeypatch.setenv("FIREBASE_SERVICE_ACCOUNT_JSON", "")
    monkeypatch.setenv("GOOGLE_APPLICATION_CREDENTIALS", "")
    get_settings.cache_clear()

    captured = {}

    def fake_verify_firebase_token(token, request, audience=None, clock_skew_in_seconds=0):
        captured["token"] = token
        captured["audience"] = audience
        return {
            "aud": "hunters-shield",
            "iss": "https://securetoken.google.com/hunters-shield",
            "sub": "firebase-user-123",
            "email": "user@example.com",
        }

    monkeypatch.setattr(google_id_token, "verify_firebase_token", fake_verify_firebase_token)
    try:
        assert security.get_firestore_client(get_settings()) is None
        app = create_app()
        with TestClient(app) as client:
            res = client.get(
                "/api/v1/assessments/presets",
                headers={"Authorization": "Bearer header.payload.signature"},
            )
            assert res.status_code == 200
            assert captured["audience"] == "hunters-shield"
            assert captured["token"] == "header.payload.signature"
    finally:
        _reset_firebase_security_state(monkeypatch)


def test_firebase_token_verification_rejects_invalid_or_mismatched_token(monkeypatch):
    """Expired, wrong-project, or malformed tokens return HTTP 401."""
    from google.oauth2 import id_token as google_id_token
    from app.core.config import get_settings

    _reset_firebase_security_state(monkeypatch)
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DEV_ALLOW_MOCK_AUTH", "false")
    monkeypatch.setenv("FIREBASE_PROJECT_ID", "hunters-shield")
    monkeypatch.setenv("FIREBASE_SERVICE_ACCOUNT_JSON", "")
    get_settings.cache_clear()

    def fake_verify_fail(*args, **kwargs):
        raise ValueError("Wrong audience")

    monkeypatch.setattr(google_id_token, "verify_firebase_token", fake_verify_fail)
    try:
        app = create_app()
        with TestClient(app) as client:
            res_bad = client.get(
                "/api/v1/assessments/presets",
                headers={"Authorization": "Bearer header.payload.signature"},
            )
            assert res_bad.status_code == 401
            assert res_bad.json()["detail"] == "Invalid or expired Firebase authentication token."

            res_malformed = client.get(
                "/api/v1/assessments/presets",
                headers={"Authorization": "Bearer not-a-jwt"},
            )
            assert res_malformed.status_code == 401
    finally:
        _reset_firebase_security_state(monkeypatch)


def test_firebase_token_verification_returns_503_on_cert_transport_error(monkeypatch):
    """Google certificate fetch errors return 503 instead of misreporting invalid token."""
    from google.auth.exceptions import TransportError
    from google.oauth2 import id_token as google_id_token
    from app.core.config import get_settings

    _reset_firebase_security_state(monkeypatch)
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DEV_ALLOW_MOCK_AUTH", "false")
    monkeypatch.setenv("FIREBASE_PROJECT_ID", "hunters-shield")
    monkeypatch.setenv("FIREBASE_SERVICE_ACCOUNT_JSON", "")
    get_settings.cache_clear()

    def fake_verify_transport_error(*args, **kwargs):
        raise TransportError("Could not reach Google public certs")

    monkeypatch.setattr(google_id_token, "verify_firebase_token", fake_verify_transport_error)
    try:
        app = create_app()
        with TestClient(app) as client:
            res = client.get(
                "/api/v1/assessments/presets",
                headers={"Authorization": "Bearer header.payload.signature"},
            )
            assert res.status_code == 503
    finally:
        _reset_firebase_security_state(monkeypatch)


def test_gemini_assistant_uses_api_key_header_and_respects_v3_context(monkeypatch):
    """When GEMINI_API_KEY is configured, assistant calls Gemini cleanly while preserving auth & V3 context."""
    import httpx
    from app.core.config import get_settings
    from app.services import gemini_assistant

    gemini_assistant._user_rate_limiter.reset()
    monkeypatch.setenv("ASSISTANT_PROVIDER", "auto")
    monkeypatch.setenv("GEMINI_API_KEY", "test-only-placeholder-key")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-2.5-flash")
    get_settings.cache_clear()

    captured = {}

    async def fake_post(self, url, json=None, headers=None, **kwargs):
        captured["url"] = url
        captured["json"] = json
        captured["headers"] = headers

        class FakeResponse:
            status_code = 200

            def raise_for_status(self):
                return None

            def json(self):
                return {
                    "candidates": [
                        {
                            "content": {
                                "parts": [
                                    {
                                        "text": '{"reply": "Scanning a QR code sends money; never scan one to receive funds.", "follow_up_question": "Did the caller ask you to approve a collect request?"}'
                                    }
                                ]
                            }
                        }
                    ]
                }

        return FakeResponse()

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)
    try:
        app = create_app()
        with TestClient(app) as client:
            health = client.get("/api/v1/health")
            assert health.status_code == 200
            assert health.json()["gemini_integration"] == "configured"

            res = client.post(
                "/api/v1/assistant/chat",
                json={
                    "message": "Someone sent a QR code to receive Rs 2000",
                    "language": "hi",
                    "latest_assessment": {
                        "assessment_type": "scam_exposure",
                        "risk_decision": "VERIFY",
                        "risk_level": "MEDIUM",
                        "scam_exposure_probability": 0.68,
                        "transaction_fraud_probability": 0.25,
                    },
                },
                headers=AUTH_HEADERS,
            )
            assert res.status_code == 200
            data = res.json()
            assert data["source"] == "gemini"
            assert data["gemini_status"] == "active:gemini-2.5-flash"
            assert data["language"] == "hi"
            assert "QR" in data["reply"]
            assert captured["headers"]["x-goog-api-key"] == "test-only-placeholder-key"
            assert "test-only-placeholder-key" not in captured["url"]
            assert "VERIFY" in captured["json"]["systemInstruction"]["parts"][0]["text"]
    finally:
        gemini_assistant._user_rate_limiter.reset()
        get_settings.cache_clear()


def test_gemini_assistant_fallbacks_on_timeout_secret_and_rate_limit(monkeypatch):
    """Gemini timeouts, sensitive inputs, and rate limits safely fall back to rule-based guidance."""
    import httpx
    from app.core.config import get_settings
    from app.services import gemini_assistant

    gemini_assistant._user_rate_limiter.reset()
    monkeypatch.setenv("ASSISTANT_PROVIDER", "auto")
    monkeypatch.setenv("GEMINI_API_KEY", "test-only-placeholder-key")
    monkeypatch.setenv("GEMINI_MAX_REQUESTS_PER_MINUTE", "1")
    get_settings.cache_clear()

    call_count = 0

    async def fake_post_timeout(self, url, **kwargs):
        nonlocal call_count
        call_count += 1
        raise httpx.ReadTimeout("Simulated timeout")

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post_timeout)
    try:
        app = create_app()
        with TestClient(app) as client:
            # 1. Sensitive input must NOT leave the backend to Gemini
            res_secret = client.post(
                "/api/v1/assistant/chat",
                json={"message": "my pin is 1234 please check", "language": "en"},
                headers=AUTH_HEADERS,
            )
            assert res_secret.status_code == 200
            assert res_secret.json()["source"] == "rule_based_fallback"
            assert res_secret.json()["gemini_status"] == "blocked_sensitive_input"
            assert call_count == 0

            # 2. First Gemini call consumes the 1 req/min budget and times out -> safe fallback
            res_timeout = client.post(
                "/api/v1/assistant/chat",
                json={"message": "Is this KYC SMS urgent?", "language": "en"},
                headers=AUTH_HEADERS,
            )
            assert res_timeout.status_code == 200
            assert res_timeout.json()["source"] == "rule_based_fallback"
            assert res_timeout.json()["gemini_status"] == "fallback_error"
            assert call_count == 1

            # 3. Second Gemini call within 1 minute hits per-user rate limit -> no upstream call
            res_limited = client.post(
                "/api/v1/assistant/chat",
                json={"message": "What about AnyDesk?", "language": "en"},
                headers=AUTH_HEADERS,
            )
            assert res_limited.status_code == 200
            assert res_limited.json()["source"] == "rule_based_fallback"
            assert res_limited.json()["gemini_status"] == "rate_limited_fallback"
            assert call_count == 1
    finally:
        gemini_assistant._user_rate_limiter.reset()
        get_settings.cache_clear()
