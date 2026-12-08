from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


class TransactionFeaturesInput(BaseModel):
    """Exact 24 features required by Hunter's Shield V3 models (no target labels or IDs)."""

    amount_inr: float = Field(..., ge=0.0, le=10_000_000.0)
    transaction_hour: int = Field(..., ge=0, le=23)
    transaction_day_of_week: int = Field(..., ge=0, le=6)
    amount_ratio: float = Field(..., ge=0.0, le=10_000.0)
    device_changed: int = Field(..., ge=0, le=1)
    location_changed: int = Field(..., ge=0, le=1)
    unusual_hour: int = Field(..., ge=0, le=1)
    recipient_known: int = Field(..., ge=0, le=1)
    previous_transaction_count: int = Field(..., ge=0, le=1_000_000)
    minutes_since_previous: float = Field(..., ge=0.0, le=10_000_000.0)
    customer_history_count: int = Field(..., ge=0, le=1_000_000)
    customer_prior_avg_amount: float = Field(..., ge=0.0, le=10_000_000.0)
    customer_prior_max_amount: float = Field(..., ge=0.0, le=10_000_000.0)
    recipient_prior_tx_count: int = Field(..., ge=0, le=1_000_000)
    recipient_prior_unique_senders: int = Field(..., ge=0, le=1_000_000)
    recipient_prior_total_inflow: float = Field(..., ge=0.0, le=100_000_000.0)
    recipient_prior_unique_sender_ratio: float = Field(..., ge=0.0, le=1.0)
    user_reported_urgency: int = Field(..., ge=0, le=1)
    call_or_message_reported: int = Field(..., ge=0, le=1)
    identity_verified_independently: int = Field(..., ge=0, le=1)
    remote_access_requested: int = Field(..., ge=0, le=1)
    pin_or_otp_requested: int = Field(..., ge=0, le=1)
    qr_claims_receive_money: int = Field(..., ge=0, le=1)
    independent_contact_verification: int = Field(..., ge=0, le=1)


class ScamExposureRequest(BaseModel):
    features: TransactionFeaturesInput
    situation_notes: Optional[str] = Field(default=None, max_length=1000)
    language: str = Field(default="en", max_length=20)

    @field_validator("situation_notes")
    @classmethod
    def reject_secret_patterns(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return value.strip()


class TransactionFraudRequest(BaseModel):
    features: TransactionFeaturesInput
    recipient_label: Optional[str] = Field(default=None, max_length=120)
    language: str = Field(default="en", max_length=20)


class EvidenceItem(BaseModel):
    signal: str
    label: str
    severity: Literal["info", "warning", "critical"]
    detail: str


class AssessmentResponse(BaseModel):
    assessment_type: Literal["scam_exposure", "transaction_fraud"]
    scam_exposure_probability: float
    transaction_fraud_probability: float
    scam_exposure_threshold: float
    transaction_fraud_threshold: float
    risk_decision: Literal["ALLOW", "VERIFY", "BLOCK_RECOMMENDATION"]
    risk_level: Literal["LOW", "MEDIUM", "HIGH"]
    evidence: List[EvidenceItem]
    explanation: str
    recommended_next_action: str
    follow_up_question: str
    distinction_note: str
    prototype_only: bool = True
    synthetic_model_disclaimer: str


class AssistantChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=1500)


class AssistantChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1500)
    language: str = Field(default="en", max_length=20)
    scam_signals: Dict[str, int] = Field(default_factory=dict)
    latest_assessment: Optional[Dict[str, object]] = None
    history: List[AssistantChatMessage] = Field(default_factory=list)


class AssistantChatResponse(BaseModel):
    reply: str
    follow_up_question: str
    source: Literal["rule_based_v3", "gemini", "rule_based_fallback"]
    language: str
    safety_reminder: str
    gemini_status: str = "deferred_for_future_phase"
