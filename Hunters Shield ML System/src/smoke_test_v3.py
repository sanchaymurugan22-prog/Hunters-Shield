"""Smoke-test trained V3 artifacts and safety assistant."""
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"src"))
from risk_engine_v3 import load_engine, assess
from safety_assistant_v3 import explain_assessment, ask_next_question
import pandas as pd
import json

def main():
    models,thresholds=load_engine()
    features=json.loads((ROOT/"models"/"model_features_v3.json").read_text())
    sample=pd.read_csv(ROOT/"data"/"sample_transactions_v3.csv").iloc[0].to_dict()
    result=assess(sample,models,thresholds)
    assert 0 <= result["scam_exposure_probability"] <= 1
    assert 0 <= result["transaction_fraud_probability"] <= 1
    assert result["risk_decision"] in {"ALLOW","VERIFY","BLOCK_RECOMMENDATION"}
    message=explain_assessment(result,{"pin_or_otp_requested":1})
    assert "Never share your UPI PIN or OTP" in message
    question=ask_next_question({"pin_or_otp_requested":1})
    assert "Do not share" in question
    print("V3 SMOKE TEST PASSED")
    print("Features:",len(features))
    print("Decision:",result["risk_decision"])
    print("Scam exposure:",round(result["scam_exposure_probability"],4))
    print("Transaction fraud:",round(result["transaction_fraud_probability"],4))
    print("Safety assistant explanation and follow-up question: OK")
    print("Prototype only; no real payments are controlled.")
if __name__=="__main__": main()
