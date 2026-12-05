from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user
from app.ml.v3_service import DISTINCTION_NOTE, SYNTHETIC_DISCLAIMER, V3ModelLoadError, V3ModelService
from app.repositories.firestore_repo import FirestoreRepository
from app.schemas.assessments import (
    AssessmentResponse,
    ScamExposureRequest,
    TransactionFraudRequest,
)
from app.services.safety_assistant import SafetyAssistantService

router = APIRouter(prefix="/assessments", tags=["assessments"])

SAMPLE_PRESETS = [
    {
        "id": "routine_known_contact",
        "label": "Routine Known-Contact Payment (Sample Row HS2_0025585)",
        "category": "Normal / Low Risk",
        "description": "Low-amount payment (₹147.85) to a known recipient with independent verification and zero scam signals.",
        "features": {
            "amount_inr": 147.85,
            "transaction_hour": 22,
            "transaction_day_of_week": 4,
            "amount_ratio": 0.4028829908986865,
            "device_changed": 0,
            "location_changed": 0,
            "unusual_hour": 1,
            "recipient_known": 1,
            "previous_transaction_count": 15,
            "minutes_since_previous": 1853.0,
            "customer_history_count": 15,
            "customer_prior_avg_amount": 538.8346666666666,
            "customer_prior_max_amount": 1492.57,
            "recipient_prior_tx_count": 9,
            "recipient_prior_unique_senders": 3,
            "recipient_prior_total_inflow": 1511.31,
            "recipient_prior_unique_sender_ratio": 0.3333333333333333,
            "user_reported_urgency": 0,
            "call_or_message_reported": 0,
            "identity_verified_independently": 1,
            "remote_access_requested": 0,
            "pin_or_otp_requested": 0,
            "qr_claims_receive_money": 0,
            "independent_contact_verification": 1,
        },
    },
    {
        "id": "scam_exposure_kyc_call",
        "label": "Urgent KYC / OTP & Remote-Access Call (Scam Exposure)",
        "category": "Scam Attempt Exposure",
        "description": "Caller claims bank KYC will be blocked today, urges immediate action, and requests remote access + OTP.",
        "features": {
            "amount_inr": 9500.0,
            "transaction_hour": 23,
            "transaction_day_of_week": 2,
            "amount_ratio": 4.2,
            "device_changed": 0,
            "location_changed": 0,
            "unusual_hour": 1,
            "recipient_known": 0,
            "previous_transaction_count": 12,
            "minutes_since_previous": 15.0,
            "customer_history_count": 12,
            "customer_prior_avg_amount": 2250.0,
            "customer_prior_max_amount": 6000.0,
            "recipient_prior_tx_count": 14,
            "recipient_prior_unique_senders": 12,
            "recipient_prior_total_inflow": 82000.0,
            "recipient_prior_unique_sender_ratio": 0.857,
            "user_reported_urgency": 1,
            "call_or_message_reported": 1,
            "identity_verified_independently": 0,
            "remote_access_requested": 1,
            "pin_or_otp_requested": 1,
            "qr_claims_receive_money": 0,
            "independent_contact_verification": 0,
        },
    },
    {
        "id": "high_risk_qr_mule_transfer",
        "label": "High-Value Unfamiliar QR Receive-Money Claim",
        "category": "High Fraud Risk",
        "description": "Large unusual-hour transfer after new device login to an unfamiliar recipient with high unique-sender inflow.",
        "features": {
            "amount_inr": 48000.0,
            "transaction_hour": 1,
            "transaction_day_of_week": 6,
            "amount_ratio": 12.0,
            "device_changed": 1,
            "location_changed": 1,
            "unusual_hour": 1,
            "recipient_known": 0,
            "previous_transaction_count": 18,
            "minutes_since_previous": 4.0,
            "customer_history_count": 18,
            "customer_prior_avg_amount": 4000.0,
            "customer_prior_max_amount": 9500.0,
            "recipient_prior_tx_count": 26,
            "recipient_prior_unique_senders": 24,
            "recipient_prior_total_inflow": 295000.0,
            "recipient_prior_unique_sender_ratio": 0.923,
            "user_reported_urgency": 1,
            "call_or_message_reported": 1,
            "identity_verified_independently": 0,
            "remote_access_requested": 0,
            "pin_or_otp_requested": 1,
            "qr_claims_receive_money": 1,
            "independent_contact_verification": 0,
        },
    },
]


def _get_ml_service(request: Request) -> V3ModelService:
    ml_service: V3ModelService | None = getattr(request.app.state, "ml_service", None)
    if ml_service is None or not ml_service.loaded:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="V3 ML models are not loaded on the server.",
        )
    return ml_service


def _run_assessment(
    assessment_type: str,
    feature_dict: dict,
    language: str,
    summary_label: str,
    ml_service: V3ModelService,
    user: AuthenticatedUser,
    settings: Settings,
) -> AssessmentResponse:
    try:
        raw = ml_service.predict_raw(feature_dict)
    except V3ModelLoadError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))

    assistant = SafetyAssistantService()
    signals = {
        "pin_or_otp_requested": feature_dict["pin_or_otp_requested"],
        "remote_access_requested": feature_dict["remote_access_requested"],
        "qr_claims_receive_money": feature_dict["qr_claims_receive_money"],
        "user_reported_urgency": feature_dict["user_reported_urgency"],
        "call_or_message_reported": feature_dict["call_or_message_reported"],
    }

    risk_level = ml_service.risk_level_from_result(
        raw["risk_decision"],
        raw["scam_exposure_probability"],
        raw["transaction_fraud_probability"],
        raw["scam_exposure_threshold"],
        raw["transaction_fraud_threshold"],
    )

    response = AssessmentResponse(
        assessment_type=assessment_type,  # type: ignore[arg-type]
        scam_exposure_probability=raw["scam_exposure_probability"],
        transaction_fraud_probability=raw["transaction_fraud_probability"],
        scam_exposure_threshold=raw["scam_exposure_threshold"],
        transaction_fraud_threshold=raw["transaction_fraud_threshold"],
        risk_decision=raw["risk_decision"],
        risk_level=risk_level,
        evidence=ml_service.build_evidence(feature_dict),
        explanation=assistant.explain_assessment(raw, signals=signals, language=language),
        recommended_next_action=assistant.recommended_next_action(raw["risk_decision"]),
        follow_up_question=assistant.ask_next_question(signals),
        distinction_note=DISTINCTION_NOTE,
        prototype_only=True,
        synthetic_model_disclaimer=SYNTHETIC_DISCLAIMER,
    )

    FirestoreRepository(settings).log_assessment(
        uid=user.uid,
        assessment_type=assessment_type,
        result=response.model_dump(),
        summary_label=summary_label,
    )
    return response


@router.get("/presets")
async def list_sample_presets(_: AuthenticatedUser = Depends(get_current_user)):
    return {"presets": SAMPLE_PRESETS}


@router.post("/scam-exposure", response_model=AssessmentResponse)
async def assess_scam_exposure(
    payload: ScamExposureRequest,
    request: Request,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    ml_service = _get_ml_service(request)
    feature_dict = payload.features.model_dump()
    return _run_assessment(
        assessment_type="scam_exposure",
        feature_dict=feature_dict,
        language=payload.language,
        summary_label=f"Scam Exposure Check (₹{feature_dict['amount_inr']:,.0f})",
        ml_service=ml_service,
        user=user,
        settings=settings,
    )


@router.post("/transaction-fraud", response_model=AssessmentResponse)
async def assess_transaction_fraud(
    payload: TransactionFraudRequest,
    request: Request,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    ml_service = _get_ml_service(request)
    feature_dict = payload.features.model_dump()
    label = payload.recipient_label or "Recipient"
    return _run_assessment(
        assessment_type="transaction_fraud",
        feature_dict=feature_dict,
        language=payload.language,
        summary_label=f"Fraud Check: {label} (₹{feature_dict['amount_inr']:,.0f})",
        ml_service=ml_service,
        user=user,
        settings=settings,
    )
