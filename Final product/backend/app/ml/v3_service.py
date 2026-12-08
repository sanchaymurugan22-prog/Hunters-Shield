"""Dedicated V3 ML inference service wrapping Hunter's Shield V3 artifacts.

Preserves:
- scam_exposure_v3.pkl and transaction_fraud_v3.pkl (loaded once at startup)
- Exact 24 ordered features from model_features_v3.json
- Exact decision thresholds & logic from risk_engine_v3.py
"""

from __future__ import annotations

import csv
import hashlib
import json
import logging
from pathlib import Path
from typing import Any, Dict, List, Literal, Tuple

import joblib
import numpy as np
import pandas as pd

from app.core.config import Settings

logger = logging.getLogger("hunters_shield.ml")

SYNTHETIC_DISCLAIMER = (
    "Hackathon prototype trained on synthetic V3 data only. "
    "Recommendations do not control or block third-party UPI applications."
)

DISTINCTION_NOTE = (
    "Scam Exposure estimates whether you are being targeted by a scam attempt "
    "(even if no money is sent yet), whereas Transaction Fraud estimates the risk "
    "that a payment itself is fraudulent."
)


class V3ModelLoadError(RuntimeError):
    """Raised when required V3 ML runtime artifacts cannot be loaded."""


class V3ModelService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.artifact_source: str = "unloaded"
        self.artifact_root: Path | None = None
        self.features: List[str] = []
        self.models: Dict[str, Any] = {}
        self.thresholds: Dict[str, float] = {}
        self.evaluation_report: Dict[str, Any] = {}
        self.scenario_outcomes: List[Dict[str, Any]] = []
        self.loaded: bool = False

    def _has_required_files(self, root: Path) -> bool:
        required = [
            root / "models" / "scam_exposure_v3.pkl",
            root / "models" / "transaction_fraud_v3.pkl",
            root / "models" / "model_features_v3.json",
            root / "reports" / "model_evaluation_v3.json",
        ]
        return all(p.exists() for p in required)

    @staticmethod
    def _candidate_checksums(raw_bytes: bytes, suffix: str) -> set[str]:
        """Return strict raw SHA-256 for binaries, plus LF/CRLF-normalized digests for JSON/CSV."""
        digests = {hashlib.sha256(raw_bytes).hexdigest()}
        if suffix.lower() in {".json", ".csv"}:
            lf_bytes = raw_bytes.replace(b"\r\n", b"\n")
            crlf_bytes = lf_bytes.replace(b"\n", b"\r\n")
            digests.add(hashlib.sha256(lf_bytes).hexdigest())
            digests.add(hashlib.sha256(crlf_bytes).hexdigest())
        return digests

    def _verify_packaged_checksums(self, packaged_root: Path) -> None:
        manifest_path = packaged_root / "manifest.json"
        if not manifest_path.exists():
            return
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        for item in manifest.get("files", []):
            artifact_path = packaged_root / item["artifact"]
            if not artifact_path.exists():
                raise V3ModelLoadError(f"Packaged artifact missing: {artifact_path}")
            raw_bytes = artifact_path.read_bytes()
            if item["sha256"] not in self._candidate_checksums(raw_bytes, artifact_path.suffix):
                raise V3ModelLoadError(f"Checksum verification failed for {item['artifact']}")

    def resolve_artifact_root(self) -> Tuple[Path, str]:
        mode = self.settings.ml_artifact_source.lower().strip()
        external = self.settings.resolved_external_ml_path
        packaged = self.settings.packaged_ml_path

        if mode == "external":
            if not self._has_required_files(external):
                raise V3ModelLoadError(f"External ML artifacts not found at {external}")
            return external, "external"

        if mode == "packaged":
            if not self._has_required_files(packaged):
                raise V3ModelLoadError(f"Packaged ML artifacts not found at {packaged}")
            self._verify_packaged_checksums(packaged)
            return packaged, "packaged"

        # auto: prefer external ML system locally, fall back to packaged_v3 on Render
        if self._has_required_files(external):
            return external, "external"
        if self._has_required_files(packaged):
            self._verify_packaged_checksums(packaged)
            return packaged, "packaged"

        raise V3ModelLoadError(
            f"V3 ML artifacts not found at external ({external}) or packaged ({packaged})."
        )

    def load(self) -> None:
        root, source = self.resolve_artifact_root()
        try:
            features = json.loads(
                (root / "models" / "model_features_v3.json").read_text(encoding="utf-8")
            )
            if not isinstance(features, list) or len(features) != 24:
                raise V3ModelLoadError(
                    f"Expected 24 ordered features in model_features_v3.json, found {len(features)}"
                )

            metrics = json.loads(
                (root / "reports" / "model_evaluation_v3.json").read_text(encoding="utf-8")
            )
            scam_model = joblib.load(root / "models" / "scam_exposure_v3.pkl")
            fraud_model = joblib.load(root / "models" / "transaction_fraud_v3.pkl")

            scenarios: List[Dict[str, Any]] = []
            scenario_csv = root / "reports" / "scenario_outcomes_v3.csv"
            if scenario_csv.exists():
                with scenario_csv.open("r", encoding="utf-8") as f:
                    for row in csv.DictReader(f):
                        scenarios.append(
                            {
                                "attempt_scenario": row["attempt_scenario"],
                                "attempts": int(row["attempts"]),
                                "successful_fraud": int(row["successful_fraud"]),
                                "failed_attempts": int(row["failed_attempts"]),
                                "success_rate_percent": float(row["success_rate_percent"]),
                            }
                        )

            self.artifact_root = root
            self.artifact_source = source
            self.features = features
            self.evaluation_report = metrics
            self.models = {
                "scam_exposure": scam_model,
                "transaction_fraud": fraud_model,
            }
            self.thresholds = {
                "scam_exposure": float(metrics["scam_exposure"]["threshold"]),
                "transaction_fraud": float(metrics["transaction_fraud"]["threshold"]),
            }
            self.scenario_outcomes = scenarios
            self.loaded = True
            logger.info(
                "Loaded Hunter's Shield V3 models (%s) with %d features.",
                source,
                len(features),
            )
        except V3ModelLoadError:
            raise
        except Exception as exc:
            raise V3ModelLoadError(f"Failed to load V3 ML artifacts from {root}: {exc}") from exc

    def predict_raw(self, feature_dict: Dict[str, Any]) -> Dict[str, Any]:
        """Run identical inference and threshold logic as risk_engine_v3.assess()."""
        if not self.loaded:
            raise V3ModelLoadError("V3 ML models are not loaded.")

        ordered_row = {k: feature_dict.get(k, np.nan) for k in self.features}
        row_df = pd.DataFrame([ordered_row], columns=self.features)

        exposure = float(self.models["scam_exposure"].predict_proba(row_df)[0, 1])
        fraud = float(self.models["transaction_fraud"].predict_proba(row_df)[0, 1])

        et = self.thresholds["scam_exposure"]
        ft = self.thresholds["transaction_fraud"]

        if fraud >= ft:
            decision: Literal["ALLOW", "VERIFY", "BLOCK_RECOMMENDATION"] = "BLOCK_RECOMMENDATION"
        elif fraud >= max(0.15, ft * 0.55) or exposure >= et:
            decision = "VERIFY"
        else:
            decision = "ALLOW"

        return {
            "scam_exposure_probability": exposure,
            "transaction_fraud_probability": fraud,
            "scam_exposure_threshold": et,
            "transaction_fraud_threshold": ft,
            "risk_decision": decision,
            "prototype_only": True,
        }

    def build_evidence(self, f: Dict[str, Any]) -> List[Dict[str, str]]:
        evidence: List[Dict[str, str]] = []
        if f.get("pin_or_otp_requested"):
            evidence.append(
                {
                    "signal": "pin_or_otp_requested",
                    "label": "PIN or OTP requested",
                    "severity": "critical",
                    "detail": "Legitimate refunds or incoming UPI payments never require entering your UPI PIN or sharing an OTP.",
                }
            )
        if f.get("remote_access_requested"):
            evidence.append(
                {
                    "signal": "remote_access_requested",
                    "label": "Remote-access app requested",
                    "severity": "critical",
                    "detail": "Screen-sharing or remote-control apps can expose your banking session and approvals.",
                }
            )
        if f.get("qr_claims_receive_money"):
            evidence.append(
                {
                    "signal": "qr_claims_receive_money",
                    "label": "QR claimed to receive money",
                    "severity": "critical",
                    "detail": "Scanning a QR code in UPI only sends money out; you never scan a QR to receive funds.",
                }
            )
        if f.get("user_reported_urgency"):
            evidence.append(
                {
                    "signal": "user_reported_urgency",
                    "label": "Urgency or pressure detected",
                    "severity": "warning",
                    "detail": "Scammers create artificial urgency (account freeze, disconnection, deadline) to prevent verification.",
                }
            )
        if f.get("call_or_message_reported"):
            evidence.append(
                {
                    "signal": "call_or_message_reported",
                    "label": "Unsolicited call or message reported",
                    "severity": "warning",
                    "detail": "Always verify callers or links through an official app or trusted number, not the number that contacted you.",
                }
            )
        if f.get("device_changed") or f.get("location_changed"):
            evidence.append(
                {
                    "signal": "context_shift",
                    "label": "New device or location context",
                    "severity": "warning",
                    "detail": "Device or location changes increase review sensitivity when paired with unfamiliar recipients.",
                }
            )
        if float(f.get("amount_ratio", 1.0)) >= 2.5:
            evidence.append(
                {
                    "signal": "amount_ratio",
                    "label": "Higher than usual amount",
                    "severity": "warning",
                    "detail": f"Amount is {float(f['amount_ratio']):.1f}x your typical prior average.",
                }
            )
        if not f.get("recipient_known"):
            evidence.append(
                {
                    "signal": "recipient_known",
                    "label": "Unfamiliar recipient",
                    "severity": "info",
                    "detail": "Recipient has no established prior trust history with your account.",
                }
            )
        if f.get("independent_contact_verification") or f.get("identity_verified_independently"):
            evidence.append(
                {
                    "signal": "independent_verification",
                    "label": "Independent verification completed",
                    "severity": "info",
                    "detail": "Independently verifying identity or official contact channels lowers scam execution risk.",
                }
            )
        if not evidence:
            evidence.append(
                {
                    "signal": "baseline",
                    "label": "Routine behavioural profile",
                    "severity": "info",
                    "detail": "No major scam-pressure signals or high-risk anomalies were flagged in the provided inputs.",
                }
            )
        return evidence

    def risk_level_from_result(
        self,
        decision: str,
        exposure: float,
        fraud: float,
        et: float,
        ft: float,
    ) -> Literal["LOW", "MEDIUM", "HIGH"]:
        if decision == "BLOCK_RECOMMENDATION" or exposure >= et or fraud >= ft:
            return "HIGH"
        if decision == "VERIFY" or exposure >= et * 0.65:
            return "MEDIUM"
        return "LOW"
