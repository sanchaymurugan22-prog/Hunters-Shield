"""Validate dual targets, scenarios and signal distributions."""
from pathlib import Path
import pandas as pd

ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/"data"/"transactions_v3_dual_target.csv"
REPORTS=ROOT/"reports"
SIGNALS=["call_or_message_reported","user_reported_urgency",
"remote_access_requested","pin_or_otp_requested","qr_claims_receive_money",
"independent_contact_verification","identity_verified_independently"]

def main():
    df=pd.read_csv(DATA)
    required=["transaction_id","scam_attempt","is_fraud","attempt_scenario","fraud_scenario"]+SIGNALS
    missing=[c for c in required if c not in df]
    if missing: raise ValueError(f"Missing columns: {missing}")
    if df.transaction_id.duplicated().any(): raise ValueError("Duplicate transaction IDs")
    if df[required].isna().any().any(): raise ValueError("Missing required values")
    if not df.scam_attempt.isin([0,1]).all() or not df.is_fraud.isin([0,1]).all():
        raise ValueError("Targets must be binary")
    if (df.is_fraud>df.scam_attempt).any(): raise ValueError("Fraud without attempt")
    for c in SIGNALS:
        if not df[c].isin([0,1]).all(): raise ValueError(f"Non-binary signal: {c}")
    attempts=df[df.scam_attempt.eq(1)]
    scenario=(attempts.groupby("attempt_scenario").agg(
        attempts=("transaction_id","count"),successful_fraud=("is_fraud","sum")).reset_index())
    scenario["failed_attempts"]=scenario.attempts-scenario.successful_fraud
    scenario["success_rate_percent"]=(scenario.successful_fraud/scenario.attempts*100).round(2)
    signal_attempt=df.groupby("scam_attempt")[SIGNALS].mean().T.mul(100).round(2)
    signal_fraud=df.groupby("is_fraud")[SIGNALS].mean().T.mul(100).round(2)
    print(f"Rows: {len(df):,}; attempts: {int(df.scam_attempt.sum()):,}; fraud: {int(df.is_fraud.sum()):,}")
    print("\nATTEMPT OUTCOMES"); print(pd.crosstab(df.scam_attempt,df.is_fraud).to_string())
    print("\nSCENARIO OUTCOMES"); print(scenario.to_string(index=False))
    print("\nSIGNALS BY ATTEMPT (percent)"); print(signal_attempt.to_string())
    print("\nSIGNALS BY SUCCESSFUL FRAUD (percent)"); print(signal_fraud.to_string())
    REPORTS.mkdir(exist_ok=True)
    scenario.to_csv(REPORTS/"scenario_outcomes_v3.csv",index=False)
    signal_attempt.to_csv(REPORTS/"signal_attempt_comparison_v3.csv")
    signal_fraud.to_csv(REPORTS/"signal_fraud_comparison_v3.csv")
    print("\nVALIDATION PASSED. All labels/signals structurally valid.")
    print("Review distributions for realism; passing checks does not prove realism.")
if __name__=="__main__": main()
