"""Hunters Shield V3 local demo dashboard."""
from pathlib import Path
import sys, json
import pandas as pd
import streamlit as st

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"src"))
from risk_engine_v3 import load_engine, assess
from safety_assistant_v3 import explain_assessment, ask_next_question
from model_config_v3 import FEATURES

st.set_page_config(page_title="Hunters Shield V3",page_icon="🛡️",layout="wide")
st.title("🛡️ Hunters Shield — V3 Safety Console")
st.caption("Synthetic hackathon prototype · No live UPI or bank integration")

report_path=ROOT/"reports"/"model_evaluation_v3.json"
data_path=ROOT/"data"/"transactions_v3_dual_target.csv"
if not report_path.exists() or not data_path.exists():
    st.error("Build and validate the V3 dataset, then train both models. See README.md.")
    st.stop()

metrics=json.loads(report_path.read_text(encoding="utf-8"))
df=pd.read_csv(data_path)
c1,c2,c3=st.columns(3)
c1.metric("Synthetic transactions",f"{len(df):,}")
c2.metric("Scam attempts",f"{int(df.scam_attempt.sum()):,}",f"{df.scam_attempt.mean():.1%}")
c3.metric("Successful fraud",f"{int(df.is_fraud.sum()):,}",f"{df.is_fraud.mean():.1%}")

st.subheader("Model evaluation — chronological held-out test")
cols=st.columns(2)
for col,(key,title) in zip(cols,[("scam_exposure","Scam exposure model"),("transaction_fraud","Transaction fraud model")]):
    m=metrics[key]
    with col:
        st.markdown(f"**{title}**")
        st.write(f"Selected: {m['selected_model']} · Threshold: {m['threshold']:.2f}")
        st.metric("F1",f"{m['f1']:.3f}")
        st.write(f"Precision {m['precision']:.3f} · Recall {m['recall']:.3f} · PR-AUC {m['pr_auc']:.3f}")
        st.caption("Synthetic held-out metrics; not evidence of real-world accuracy.")

st.subheader("Demo a transaction")
sample_idx=st.number_input("Synthetic transaction row",min_value=0,max_value=len(df)-1,value=0,step=1)
row=df.iloc[int(sample_idx)]
models,thresholds=load_engine()
result=assess(row.to_dict(),models,thresholds)
left,right=st.columns(2)
left.metric("Scam exposure probability",f"{result['scam_exposure_probability']:.1%}")
right.metric("Transaction fraud probability",f"{result['transaction_fraud_probability']:.1%}")
st.warning(f"Safety recommendation: {result['risk_decision']}")
st.caption(f"Ground-truth labels (available only because this is a synthetic demo): scam_attempt={int(row.scam_attempt)}, is_fraud={int(row.is_fraud)}")
st.markdown("**Assistant explanation**")
signals={k:int(row[k]) for k in ["pin_or_otp_requested","remote_access_requested","qr_claims_receive_money","user_reported_urgency","call_or_message_reported"]}
st.text(explain_assessment(result,signals))
st.info("Assistant question: "+ask_next_question(signals))
st.divider()
st.caption("Safety: Never enter real UPI PINs, OTPs, passwords or personal banking credentials. This dashboard cannot access or block payment apps.")
