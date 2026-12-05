
from pathlib import Path

import numpy as np
import pandas as pd


# -----------------------------------------
# SETTINGS
# -----------------------------------------

SEED = 100

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"

rng = np.random.default_rng(SEED)


# -----------------------------------------
# LOAD EXISTING DATA
# -----------------------------------------

def load_data():

    print("\nLoading Version 2 datasets...")

    customers = pd.read_csv(
        DATA_DIR / "customers_v2.csv"
    )

    transactions = pd.read_csv(
        DATA_DIR / "transaction_history_v2.csv"
    )

    transactions["timestamp"] = pd.to_datetime(
        transactions["timestamp"]
    )

    return customers, transactions


# -----------------------------------------
# ADD CUSTOMER BEHAVIOUR FEATURES
# -----------------------------------------

def add_behaviour_features(customers, transactions):

    print("\nCreating behaviour-based features...")

    customer_lookup = customers.set_index("customer_id")

    transactions["usual_device"] = (
        transactions["customer_id"]
        .map(customer_lookup["usual_device"])
    )

    transactions["home_city"] = (
        transactions["customer_id"]
        .map(customer_lookup["home_city"])
    )

    transactions["typical_transaction_amount"] = (
        transactions["customer_id"]
        .map(customer_lookup["typical_transaction_amount"])
    )

    transactions["usual_transaction_hour"] = (
        transactions["customer_id"]
        .map(customer_lookup["usual_transaction_hour"])
    )

    transactions["device_changed"] = (
        transactions["device_id"]
        != transactions["usual_device"]
    ).astype(int)

    transactions["location_changed"] = (
        transactions["location_city"]
        != transactions["home_city"]
    ).astype(int)

    transactions["amount_ratio"] = (
        transactions["amount_inr"]
        / transactions["typical_transaction_amount"].clip(lower=1)
    ).round(3)

    transactions["transaction_hour"] = (
        transactions["timestamp"].dt.hour
    )

    transactions["unusual_hour"] = (
        (
            transactions["transaction_hour"]
            - transactions["usual_transaction_hour"]
        ).abs() > 5
    ).astype(int)

    return transactions


# -----------------------------------------
# ASSIGN SIMULATED FRAUD SCENARIOS
# -----------------------------------------

def add_fraud_labels(transactions):

    print("\nGenerating simulated fraud scenarios...")

    total = len(transactions)

    fraud_count = int(total * 0.10)

    transactions["is_fraud"] = 0

    transactions["fraud_scenario"] = "genuine"

    transactions["scenario_id"] = 0

    fraud_indices = rng.choice(
        transactions.index.to_numpy(),
        size=fraud_count,
        replace=False
    )

    scenarios = [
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
        "account_takeover"
    ]

    selected_scenarios = rng.choice(
        scenarios,
        size=fraud_count,
        replace=True
    )

    transactions.loc[fraud_indices, "is_fraud"] = 1

    transactions.loc[
        fraud_indices,
        "fraud_scenario"
    ] = selected_scenarios

    scenario_ids = {
        name: number
        for number, name in enumerate(scenarios, start=1)
    }

    transactions["scenario_id"] = (
        transactions["fraud_scenario"]
        .map(scenario_ids)
        .fillna(0)
        .astype(int)
    )

    return transactions


# -----------------------------------------
# ADD SIMULATED RISK SIGNALS
# -----------------------------------------

def add_risk_signals(transactions):

    print("\nGenerating observable risk signals...")

    total = len(transactions)

    # These signals are imperfect:
    # genuine transactions can also show unusual behaviour.

    transactions["user_reported_urgency"] = (
        rng.random(total) < 0.04
    ).astype(int)

    transactions["call_or_message_reported"] = (
        rng.random(total) < 0.03
    ).astype(int)

    transactions["identity_verified_independently"] = (
        rng.random(total) < 0.75
    ).astype(int)

    # Some fraudulent transactions receive additional
    # warning signals, but not all of them.

    fraud_mask = transactions["is_fraud"] == 1

    fraud_rows = transactions.index[fraud_mask]

    transactions.loc[
        fraud_rows,
        "user_reported_urgency"
    ] = (
        rng.random(len(fraud_rows)) < 0.35
    ).astype(int)

    transactions.loc[
        fraud_rows,
        "call_or_message_reported"
    ] = (
        rng.random(len(fraud_rows)) < 0.30
    ).astype(int)

    transactions.loc[
        fraud_rows,
        "identity_verified_independently"
    ] = (
        rng.random(len(fraud_rows)) < 0.25
    ).astype(int)

    return transactions


# -----------------------------------------
# SAVE ENRICHED DATASET
# -----------------------------------------

def main():

    print("======================================")
    print("HUNTERS SHIELD - FRAUD SCENARIO LAYER")
    print("======================================")

    customers, transactions = load_data()

    transactions = add_behaviour_features(
        customers,
        transactions
    )

    transactions = add_fraud_labels(
        transactions
    )

    transactions = add_risk_signals(
        transactions
    )

    output_path = DATA_DIR / "transactions_v2_labelled.csv"

    transactions.to_csv(
        output_path,
        index=False
    )

    print("\n======================================")
    print("FRAUD SCENARIO GENERATION COMPLETED")
    print("======================================")

    print("Total transactions:", len(transactions))

    print(
        "Genuine transactions:",
        int((transactions["is_fraud"] == 0).sum())
    )

    print(
        "Fraudulent transactions:",
        int((transactions["is_fraud"] == 1).sum())
    )

    print("\nScenario distribution:")

    print(
        transactions["fraud_scenario"]
        .value_counts()
        .to_string()
    )

    print("\nSaved file:")

    print(output_path)


if __name__ == "__main__":
    main()
