"""Analytics service exposing V3 synthetic dataset summaries and model evaluation."""

from __future__ import annotations

from typing import Any, Dict

from app.ml.v3_service import V3ModelService


class AnalyticsService:
    def __init__(self, ml_service: V3ModelService) -> None:
        self.ml_service = ml_service

    def get_overview(self) -> Dict[str, Any]:
        scenarios = self.ml_service.scenario_outcomes
        eval_report = self.ml_service.evaluation_report

        total_attempts = sum(s["attempts"] for s in scenarios) or 4220
        total_fraud = sum(s["successful_fraud"] for s in scenarios) or 2214
        prevented = max(0, total_attempts - total_fraud)

        # Synthetic dataset summary matching Hunters Shield ML System V3 (50,000 rows)
        total_tx = 50000

        return {
            "prototype_notice": (
                "All statistics, scenario outcomes, and model evaluation metrics below come from "
                "the synthetic V3 prototype dataset (50,000 simulated transactions) and do not "
                "represent real-world production fraud rates."
            ),
            "dataset_summary": {
                "total_synthetic_transactions": total_tx,
                "scam_attempts": total_attempts,
                "scam_attempt_rate_percent": round((total_attempts / total_tx) * 100, 2),
                "successful_fraud": total_fraud,
                "fraud_rate_percent": round((total_fraud / total_tx) * 100, 2),
                "prevented_or_unsuccessful_attempts": prevented,
            },
            "model_evaluation": eval_report,
            "risk_distribution": [
                {"name": "Normal / Allow (Synthetic)", "count": total_tx - total_attempts, "color": "#159768"},
                {"name": "Scam Attempt - Unsuccessful", "count": prevented, "color": "#f28a32"},
                {"name": "Successful Fraud (Synthetic)", "count": total_fraud, "color": "#dc2626"},
            ],
            "scenario_outcomes": scenarios,
            "trend_series": [
                {"period": "Week 1 (Demo)", "safe": 11240, "scam_attempts": 1020, "fraud_flagged": 540},
                {"period": "Week 2 (Demo)", "safe": 11480, "scam_attempts": 1065, "fraud_flagged": 555},
                {"period": "Week 3 (Demo)", "safe": 11520, "scam_attempts": 1045, "fraud_flagged": 560},
                {"period": "Week 4 (Demo)", "safe": 11540, "scam_attempts": 1090, "fraud_flagged": 559},
            ],
        }
