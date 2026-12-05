"""Firestore persistence repository for backend-verified assessment & activity logs."""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any, Dict

from app.core.config import Settings
from app.core.security import get_firestore_client

logger = logging.getLogger("hunters_shield.firestore")


class FirestoreRepository:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def log_assessment(
        self,
        uid: str,
        assessment_type: str,
        result: Dict[str, Any],
        summary_label: str,
    ) -> bool:
        if uid == "local-demo-user":
            return False

        client = get_firestore_client(self.settings)
        if client is None:
            return False

        collection_name = (
            "scam_assessments" if assessment_type == "scam_exposure" else "fraud_assessments"
        )
        now = datetime.now(timezone.utc)
        payload = {
            "userId": uid,
            "assessmentType": assessment_type,
            "scamExposureProbability": result["scam_exposure_probability"],
            "transactionFraudProbability": result["transaction_fraud_probability"],
            "riskDecision": result["risk_decision"],
            "riskLevel": result["risk_level"],
            "summaryLabel": summary_label,
            "prototypeOnly": True,
            "createdAt": now,
        }
        try:
            client.collection(collection_name).add(payload)
            client.collection("user_activity").add(
                {
                    "userId": uid,
                    "title": summary_label,
                    "category": "scam_check"
                    if assessment_type == "scam_exposure"
                    else "fraud_check",
                    "riskDecision": result["risk_decision"],
                    "note": f"V3 assessment: {result['risk_decision']} ({result['risk_level']})",
                    "prototypeOnly": True,
                    "createdAt": now,
                }
            )
            return True
        except Exception as exc:
            logger.warning("Could not write assessment to Firestore: %s", exc)
            return False
