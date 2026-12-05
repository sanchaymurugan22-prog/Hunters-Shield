"""Local, rule-based safety assistant. No external AI service/API is called."""
from risk_engine_v3 import assess

def explain_assessment(result, signals=None):
    signals=signals or {}
    lines=[]
    lines.append("Hunters Shield Safety Assistant")
    lines.append(f"Scam exposure estimate: {result['scam_exposure_probability']:.1%}")
    lines.append(f"Transaction fraud estimate: {result['transaction_fraud_probability']:.1%}")
    lines.append(f"Recommendation: {result['risk_decision']}")
    if signals.get("pin_or_otp_requested"):
        lines.append("A PIN or OTP request is a serious warning. Never share your UPI PIN or OTP with anyone.")
    if signals.get("remote_access_requested"):
        lines.append("A request to install or use remote-access software is a serious warning. Do not grant access.")
    if signals.get("qr_claims_receive_money"):
        lines.append("Scanning a QR code or entering a UPI PIN to receive money is not required. Stop and verify.")
    if signals.get("user_reported_urgency"):
        lines.append("Pressure to act immediately is a warning sign. Pause before taking action.")
    if signals.get("call_or_message_reported"):
        lines.append("Contact reported: independently contact the organisation using a trusted number or official app.")
    if result["risk_decision"]=="BLOCK_RECOMMENDATION":
        lines.append("Pause this payment. Verify the recipient and purpose through an independent trusted channel.")
    elif result["risk_decision"]=="VERIFY":
        lines.append("Do not proceed until you have independently verified the request and recipient.")
    else:
        lines.append("No high-risk threshold was crossed in this model output. This does not guarantee safety.")
    lines.append("Never share your UPI PIN, OTP, passwords, or remote-access permissions.")
    lines.append("If money has already been lost in India, contact your bank/payment provider immediately and report via 1930 or cybercrime.gov.in.")
    lines.append("This is an educational prototype, not a bank decision or a substitute for official support.")
    return "\n".join(lines)

def ask_next_question(signals):
    if signals.get("pin_or_otp_requested"): return "Did anyone ask you to share an OTP or enter your UPI PIN to receive money? Do not share the actual code or PIN."
    if signals.get("remote_access_requested"): return "Did anyone ask you to install a screen-sharing or remote-access app?"
    if signals.get("call_or_message_reported"): return "Have you independently verified the caller using a trusted official contact channel?"
    return "Did someone contact you unexpectedly and ask you to transfer money, scan a QR code, or act urgently?"
