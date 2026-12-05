
"""
Hunters Shield V3 - Improved Dual Target Dataset Generator

Target 1: scam_attempt
Target 2: is_fraud

Success probability is influenced by pre-payment evidence.
All data remains synthetic.
"""

from pathlib import Path
import sys

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from build_ml_pipeline_v2 import load_inputs, add_prior_features

DATA = ROOT / "data"
REPORTS = ROOT / "reports"

SEED = 20261206
ATTEMPT_RATE = 0.085

SCENARIOS = [
    "fake_customer_care",
    "collect_request_scam",
    "qr_code_scam",
    "kyc_update_scam",
    "electricity_bill_scam",
    "job_scam",
    "investment_scam",
    "task_scam",
    "impersonation_scam",
    "parcel_customs_scam",
    "remote_access_scam",
    "account_takeover",
]

# Probabilities of evidence signals for each scenario.
# Order: call, urgency, remote, PIN/OTP, QR.
SCENARIO_SIGNALS = {
    "fake_customer_care": (0.75, 0.45, 0.65, 0.25, 0.08),
    "collect_request_scam": (0.45, 0.35, 0.08, 0.10, 0.75),
    "qr_code_scam": (0.40, 0.30, 0.08, 0.10, 0.80),
    "kyc_update_scam": (0.70, 0.55, 0.20, 0.75, 0.08),
    "electricity_bill_scam": (0.70, 0.60, 0.12, 0.20, 0.15),
    "job_scam": (0.65, 0.45, 0.15, 0.12, 0.12),
    "investment_scam": (0.60, 0.40, 0.12, 0.10, 0.10),
    "task_scam": (0.60, 0.55, 0.12, 0.12, 0.15),
    "impersonation_scam": (0.75, 0.55, 0.25, 0.55, 0.10),
    "parcel_customs_scam": (0.65, 0.50, 0.12, 0.20, 0.18),
    "remote_access_scam": (0.75, 0.50, 0.85, 0.25, 0.08),
    "account_takeover": (0.55, 0.35, 0.35, 0.65, 0.08),
}

SIGNALS = [
    "call_or_message_reported",
    "user_reported_urgency",
    "remote_access_requested",
    "pin_or_otp_requested",
    "qr_claims_receive_money",
]

PROTECTION_SIGNALS = [
    "independent_contact_verification",
    "identity_verified_independently",
]


def sigmoid(values):
    return 1.0 / (1.0 + np.exp(-values))


def main():
    print("HUNTERS SHIELD V3 - IMPROVED DUAL TARGET DATASET")

    rng = np.random.default_rng(SEED)

    customers, transactions = load_inputs()

    print(f"Customers loaded: {len(customers):,}")
    print(f"Transactions loaded: {len(transactions):,}")

    df = add_prior_features(customers, transactions, rng)
    n = len(df)

    # -------------------------------------------------
    # 1. Generate scam attempts
    # -------------------------------------------------
    attempt = rng.random(n) < ATTEMPT_RATE

    scenario = np.full(n, "none", dtype=object)

    scenario[attempt] = rng.choice(
        SCENARIOS,
        size=int(attempt.sum())
    )

    # -------------------------------------------------
    # 2. Generate pre-payment evidence
    # -------------------------------------------------
    baseline_rates = [0.025, 0.035, 0.008, 0.012, 0.010]

    probabilities = {
        col: np.full(n, rate, dtype=float)
        for col, rate in zip(SIGNALS, baseline_rates)
    }

    for name, rates in SCENARIO_SIGNALS.items():
        mask = scenario == name

        for col, rate in zip(SIGNALS, rates):
            probabilities[col][mask] = rate

    for col in SIGNALS:
        df[col] = (
            rng.random(n) < probabilities[col]
        ).astype(int)

    # Independent verification is probabilistic.
    df["independent_contact_verification"] = (
        rng.random(n) <
        np.where(attempt, 0.34, 0.72)
    ).astype(int)

    df["identity_verified_independently"] = (
        rng.random(n) <
        np.where(attempt, 0.38, 0.78)
    ).astype(int)

    # -------------------------------------------------
    # 3. Estimate probability of successful execution
    # -------------------------------------------------
    # These coefficients are synthetic assumptions.
    # They are not measured real-world causal effects.

    log_odds = np.full(n, -0.35, dtype=float)

    log_odds += 0.35 * df["call_or_message_reported"]
    log_odds += 0.45 * df["user_reported_urgency"]
    log_odds += 1.10 * df["remote_access_requested"]
    log_odds += 0.95 * df["pin_or_otp_requested"]
    log_odds += 0.90 * df["qr_claims_receive_money"]

    log_odds -= 1.00 * df["independent_contact_verification"]
    log_odds -= 0.85 * df["identity_verified_independently"]

    # Small random variation prevents identical cases
    # from always receiving identical outcomes.
    log_odds += rng.normal(0, 0.35, size=n)

    success_probability = sigmoid(log_odds)

    # Only attempted scams can become successful fraud.
    fraud = (
        attempt &
        (rng.random(n) < success_probability)
    )

    # -------------------------------------------------
    # 4. Store separate prediction targets
    # -------------------------------------------------
    df["scam_attempt"] = attempt.astype(int)
    df["is_fraud"] = fraud.astype(int)

    df["attempt_scenario"] = scenario

    df["fraud_scenario"] = np.where(
        fraud,
        scenario,
        "not_executed"
    )

    # Audit field only. Do not include in model features.
    df["synthetic_success_probability"] = np.where(
        attempt,
        success_probability,
        0.0
    )

    # -------------------------------------------------
    # 5. Validate labels and evidence
    # -------------------------------------------------
    if df["transaction_id"].duplicated().any():
        raise ValueError("Duplicate transaction IDs detected.")

    if df[["scam_attempt", "is_fraud"]].isna().any().any():
        raise ValueError("Missing target labels detected.")

    if (df["is_fraud"] > df["scam_attempt"]).any():
        raise ValueError("Fraud must be a subset of scam attempts.")

    for col in SIGNALS + PROTECTION_SIGNALS:
        if not df[col].isin([0, 1]).all():
            raise ValueError(f"Invalid binary values: {col}")

    attempts = df[df["scam_attempt"] == 1]

    if attempts["is_fraud"].nunique() != 2:
        raise ValueError(
            "Both successful and unsuccessful attempts are required."
        )

    if attempts["attempt_scenario"].nunique() != len(SCENARIOS):
        raise ValueError(
            "Not all 12 scam categories were generated."
        )

    # -------------------------------------------------
    # 6. Save V3 outputs
    # -------------------------------------------------
    DATA.mkdir(exist_ok=True)
    REPORTS.mkdir(exist_ok=True)

    output_file = DATA / "transactions_v3_dual_target.csv"

    df.to_csv(output_file, index=False)

    summary = pd.DataFrame([
        {
            "target": "scam_attempt",
            "positive_count": int(df["scam_attempt"].sum()),
            "positive_rate_percent": round(
                df["scam_attempt"].mean() * 100, 2
            ),
        },
        {
            "target": "is_fraud",
            "positive_count": int(df["is_fraud"].sum()),
            "positive_rate_percent": round(
                df["is_fraud"].mean() * 100, 2
            ),
        },
    ])

    summary.to_csv(
        REPORTS / "dual_target_summary_v3.csv",
        index=False
    )

    print("\nTARGET SUMMARY")
    print(summary.to_string(index=False))

    print("\nATTEMPT OUTCOME COUNTS")
    print(
        pd.crosstab(
            df["scam_attempt"],
            df["is_fraud"]
        ).to_string()
    )

    print("\nSUCCESS RATE BY EVIDENCE SIGNAL")

    evidence_report = (
        attempts.groupby("is_fraud")[SIGNALS + PROTECTION_SIGNALS]
        .mean()
        .mul(100)
        .round(2)
    )

    print(evidence_report.to_string())

    print("\nSCAM CATEGORY COUNTS")
    print(
        attempts["attempt_scenario"]
        .value_counts()
        .to_string()
    )

    print("\nVALIDATION PASSED")
    print("Both scam-attempt outcomes exist.")
    print("All 12 scam categories are present.")
    print("Fraud labels are a subset of scam attempts.")
    print("Evidence signals contain valid binary values.")

    print(f"\nSaved dataset: {output_file}")
    print("\nNOTE: All data and relationships are synthetic assumptions.")


if __name__ == "__main__":
    main()
