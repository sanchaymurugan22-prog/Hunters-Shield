import json
import sys
from pathlib import Path

import pandas as pd
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.ml.v3_service import V3ModelService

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
