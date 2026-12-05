"""Combine V3 model scores into an explainable safety recommendation."""
from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd

ROOT=Path(__file__).resolve().parents[1]
MODELS=ROOT/"models"
REPORT=ROOT/"reports"/"model_evaluation_v3.json"
FEATURES=json.loads((MODELS/"model_features_v3.json").read_text(encoding="utf-8"))

def load_engine():
    if not REPORT.exists(): raise FileNotFoundError("Train models first: python src/train_dual_models_v3.py")
    metrics=json.loads(REPORT.read_text(encoding="utf-8"))
    models={
      "scam_exposure":joblib.load(MODELS/"scam_exposure_v3.pkl"),
      "transaction_fraud":joblib.load(MODELS/"transaction_fraud_v3.pkl")
    }
    thresholds={
      "scam_exposure":metrics["scam_exposure"]["threshold"],
      "transaction_fraud":metrics["transaction_fraud"]["threshold"]
    }
    return models,thresholds

def assess(features, models=None, thresholds=None):
    if models is None: models,thresholds=load_engine()
    row=pd.DataFrame([{k:features.get(k,np.nan) for k in FEATURES}])
    exposure=float(models["scam_exposure"].predict_proba(row)[0,1])
    fraud=float(models["transaction_fraud"].predict_proba(row)[0,1])
    et=thresholds["scam_exposure"]; ft=thresholds["transaction_fraud"]
    if fraud>=ft:
        decision="BLOCK_RECOMMENDATION"
    elif fraud>=max(0.15,ft*0.55) or exposure>=et:
        decision="VERIFY"
    else:
        decision="ALLOW"
    return {"scam_exposure_probability":exposure,
            "transaction_fraud_probability":fraud,
            "scam_exposure_threshold":et,
            "transaction_fraud_threshold":ft,
            "risk_decision":decision,
            "prototype_only":True,
            "note":"Recommendation only. This prototype cannot block or control real UPI payments."}
