"""
Hunters Shield - Synthetic UPI Fraud Dataset Generator
Creates 20,000 synthetic transaction scenarios across all 12 scam categories.
This is invented sample data, not real bank/UPI data.
Do not use scam_category, secondary_scam_category, or is_fraud as model inputs.
Some contextual signals require user answers or authorised partner feeds in a real product.
"""
from pathlib import Path
import numpy as np
import pandas as pd
from itertools import combinations

SEED = 42
TOTAL_ROWS = 20_000
FRAUD_RATE = 0.15
rng = np.random.default_rng(SEED)

SCAM_TYPES = [
    "qr_collect_request", "fake_customer_support", "otp_pin_manipulation",
    "fake_buyer_seller", "fake_payment_screenshot",
    "rapid_multiple_transactions", "money_mule_network",
    "unusual_device_location", "fake_payment_app", "sim_swap",
    "remote_access_scam", "ai_voice_impersonation",
]

def bernoulli(p):
    return int(rng.random() < p)

def make_base_row(index, fraud):
    row = {
        "transaction_id": f"HS{index:07d}",
        "customer_id": f"CUST{int(rng.integers(1, 1501)):05d}",
        "amount_inr": round(float(np.clip(rng.lognormal(6.4, 1.0), 20, 200_000)), 2),
        "hour": int(rng.integers(0, 24)),
        "device_known": bernoulli(0.94 if not fraud else 0.70),
        "location_deviation": bernoulli(0.06 if not fraud else 0.28),
        "recipient_known": bernoulli(0.86 if not fraud else 0.48),
        "transactions_last_10min": min(int(rng.poisson(1.1 if not fraud else 2.0)), 15),
        "amount_vs_customer_avg": round(float(np.clip(rng.lognormal(0, 0.65), 0.15, 12)), 3),
        "recipient_risk_score": int(rng.beta(1.4, 8.0 if not fraud else 3.5) * 101),
        "days_since_first_payee": int(rng.integers(1, 900)),
        "user_reported_urgency": bernoulli(0.025 if not fraud else 0.42),
        "user_reported_secrecy": bernoulli(0.01 if not fraud else 0.24),
        "pin_or_otp_requested": bernoulli(0.005 if not fraud else 0.20),
        "qr_claims_receive_money": 0,
        "remote_access_requested": bernoulli(0.002 if not fraud else 0.12),
        "screenshot_only_evidence": 0,
        "merchant_payment_confirmed": 1,
        "recent_sim_change_signal": bernoulli(0.003 if not fraud else 0.035),
        "app_integrity_warning": bernoulli(0.008 if not fraud else 0.055),
        "identity_verified_independently": bernoulli(0.94 if not fraud else 0.35),
        "recipient_pass_through_pattern": bernoulli(0.008 if not fraud else 0.10),
        "call_or_message_reported": bernoulli(0.08 if not fraud else 0.52),
        "voice_identity_unverified": bernoulli(0.005 if not fraud else 0.06),
        # Metadata/labels, never use these as model input features:
        "scam_category": "genuine",
        "secondary_scam_category": "none",
        "scenario_combo": "genuine",
        "is_fraud": int(fraud),
    }
    if not row["recipient_known"]:
        row["days_since_first_payee"] = int(rng.integers(0, 3))
    return row

def apply_pattern(row, scam):
    if scam == "qr_collect_request":
        row["qr_claims_receive_money"] = bernoulli(0.82)
        row["recipient_known"] = bernoulli(0.22)
        row["user_reported_urgency"] = bernoulli(0.48)
        row["amount_vs_customer_avg"] = round(float(rng.uniform(1.4, 6)), 3)
    elif scam == "fake_customer_support":
        row.update(call_or_message_reported=1)
        row["user_reported_urgency"] = bernoulli(0.78)
        row["user_reported_secrecy"] = bernoulli(0.58)
        row["pin_or_otp_requested"] = bernoulli(0.48)
        row["remote_access_requested"] = bernoulli(0.25)
    elif scam == "otp_pin_manipulation":
        row.update(call_or_message_reported=1)
        row["pin_or_otp_requested"] = bernoulli(0.78)
        row["user_reported_urgency"] = bernoulli(0.52)
        row["device_known"] = bernoulli(0.72)
    elif scam == "fake_buyer_seller":
        row["recipient_known"] = bernoulli(0.18)
        row["days_since_first_payee"] = int(rng.integers(0, 4))
        row.update(call_or_message_reported=1)
        row["user_reported_urgency"] = bernoulli(0.42)
        row["screenshot_only_evidence"] = bernoulli(0.40)
    elif scam == "fake_payment_screenshot":
        row.update(screenshot_only_evidence=1, merchant_payment_confirmed=0)
        row["recipient_known"] = bernoulli(0.55)
    elif scam == "rapid_multiple_transactions":
        row["transactions_last_10min"] = int(rng.integers(4, 13))
        row["recipient_known"] = bernoulli(0.35)
        row["amount_vs_customer_avg"] = round(float(rng.uniform(1.2, 5.5)), 3)
    elif scam == "money_mule_network":
        row["recipient_pass_through_pattern"] = bernoulli(0.82)
        row["recipient_risk_score"] = int(rng.integers(65, 101))
        row["recipient_known"] = bernoulli(0.25)
        row["transactions_last_10min"] = int(rng.integers(2, 9))
    elif scam == "unusual_device_location":
        row["device_known"] = bernoulli(0.12)
        row["location_deviation"] = bernoulli(0.82)
        row["hour"] = int(rng.choice([0, 1, 2, 3, 4, 5, 23]))
        row["identity_verified_independently"] = bernoulli(0.35)
    elif scam == "fake_payment_app":
        row["app_integrity_warning"] = bernoulli(0.82)
        row["screenshot_only_evidence"] = bernoulli(0.55)
        row["merchant_payment_confirmed"] = bernoulli(0.15)
    elif scam == "sim_swap":
        row["recent_sim_change_signal"] = bernoulli(0.78)
        row["device_known"] = bernoulli(0.25)
        row["identity_verified_independently"] = bernoulli(0.25)
    elif scam == "remote_access_scam":
        row.update(remote_access_requested=bernoulli(0.82), call_or_message_reported=1)
        row["user_reported_urgency"] = bernoulli(0.65)
        row["user_reported_secrecy"] = bernoulli(0.40)
    elif scam == "ai_voice_impersonation":
        row["voice_identity_unverified"] = bernoulli(0.82)
        row["user_reported_urgency"] = bernoulli(0.75)
        row["user_reported_secrecy"] = bernoulli(0.50)
        row["identity_verified_independently"] = bernoulli(0.12)
        row["call_or_message_reported"] = 1

def main():
    fraud_count = int(TOTAL_ROWS * FRAUD_RATE)
    genuine_count = TOTAL_ROWS - fraud_count
    rows = []

    # Genuine hard negatives: unusual but legitimate payments.
    for i in range(genuine_count):
        row = make_base_row(i + 1, False)
        if rng.random() < 0.12:
            row["amount_inr"] = round(float(rng.uniform(15_000, 120_000)), 2)
            row["amount_vs_customer_avg"] = round(float(rng.uniform(2, 7)), 3)
        if rng.random() < 0.06: row["device_known"] = 0
        if rng.random() < 0.04: row["location_deviation"] = 1
        if rng.random() < 0.03: row["transactions_last_10min"] = int(rng.integers(3, 7))
        if rng.random() < 0.02:
            row.update(screenshot_only_evidence=1, merchant_payment_confirmed=1)
        rows.append(row)

    # Guarantee examples of every individual scam, every pair, and every
    # three-scam combination before filling the remaining fraud rows.
    scenario_specs = []
    for scam in SCAM_TYPES:
        scenario_specs.extend([(scam,)] * 3)

    for pair in combinations(SCAM_TYPES, 2):
        scenario_specs.extend([pair] * 3)

    for triple in combinations(SCAM_TYPES, 3):
        scenario_specs.extend([triple] * 3)

    # Fill remaining rows with a varied mix of 1-, 2-, and 3-scam journeys.
    while len(scenario_specs) < fraud_count:
        size = int(rng.choice([1, 2, 3], p=[0.35, 0.45, 0.20]))
        chosen = tuple(rng.choice(SCAM_TYPES, size=size, replace=False).tolist())
        scenario_specs.append(chosen)

    rng.shuffle(scenario_specs)

    for i, scenario in enumerate(scenario_specs[:fraud_count]):
        row = make_base_row(genuine_count + i + 1, True)
        for scam in scenario:
            apply_pattern(row, scam)

        row["scam_category"] = scenario[0]
        row["secondary_scam_category"] = scenario[1] if len(scenario) > 1 else "none"
        row["scenario_combo"] = " + ".join(scenario)
        rows.append(row)

    df = pd.DataFrame(rows).sample(frac=1, random_state=SEED).reset_index(drop=True)
    project_root = Path(__file__).resolve().parents[1]
    data_dir = project_root / "data"
    data_dir.mkdir(parents=True, exist_ok=True)
    transactions_path = data_dir / "transactions.csv"
    summary_path = data_dir / "scenario_summary.csv"
    df.to_csv(transactions_path, index=False)

    summary = (df[df.is_fraud == 1]["scam_category"].value_counts()
               .rename_axis("scam_category").reset_index(name="primary_scenario_count"))
    summary.to_csv(summary_path, index=False)

    print("\nHUNTERS SHIELD - SYNTHETIC DATASET CREATED")
    print("-" * 48)
    print(f"Total transactions  : {len(df):,}")
    print(f"Genuine transactions: {(df.is_fraud == 0).sum():,}")
    print(f"Fraud scenarios      : {(df.is_fraud == 1).sum():,}")
    print(f"Fraud percentage     : {df.is_fraud.mean() * 100:.2f}%")
    print("\nPrimary fraud scenario counts:")
    print(summary.to_string(index=False))
    print("\nFiles saved:")
    print(transactions_path)
    print(summary_path)
    print("\nSynthetic data only - not real UPI transaction evidence.")

if __name__ == "__main__":
    main()
