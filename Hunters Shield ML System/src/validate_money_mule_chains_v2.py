
from pathlib import Path
import pandas as pd


# =========================================
# PROJECT PATHS
# =========================================

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"

INPUT_FILE = DATA_DIR / "transaction_edges_v2.csv"


# =========================================
# LOAD DATASET
# =========================================

def load_dataset():

    print("\nLoading money-mule transaction dataset...")

    if not INPUT_FILE.exists():
        raise FileNotFoundError(
            f"Dataset not found: {INPUT_FILE}"
        )

    df = pd.read_csv(INPUT_FILE)

    df["timestamp"] = pd.to_datetime(
        df["timestamp"]
    )

    return df


# =========================================
# VALIDATE REQUIRED COLUMNS
# =========================================

def validate_columns(df):

    required_columns = [
        "transaction_id",
        "chain_id",
        "sender_account",
        "recipient_account",
        "timestamp",
        "amount_inr",
        "is_suspicious_chain",
        "chain_step",
        "chain_length"
    ]

    missing_columns = [
        column for column in required_columns
        if column not in df.columns
    ]

    print("\n1. REQUIRED COLUMN CHECK")

    print("Missing columns:", len(missing_columns))

    if missing_columns:
        print(missing_columns)

    return len(missing_columns) == 0


# =========================================
# VALIDATE CHAIN LENGTHS
# =========================================

def validate_chain_lengths(df):

    actual_lengths = df.groupby("chain_id").size()

    expected_lengths = (
        df.groupby("chain_id")["chain_length"].first()
    )

    incorrect = (
        actual_lengths != expected_lengths
    ).sum()

    print("\n2. CHAIN LENGTH CHECK")

    print("Incorrect chain lengths:", incorrect)

    return int(incorrect)


# =========================================
# VALIDATE ACCOUNT CONNECTIONS
# =========================================

def validate_connections(df):

    broken_chains = 0

    for chain_id, group in df.groupby("chain_id"):

        group = group.sort_values("chain_step")

        senders = group["sender_account"].tolist()

        recipients = group["recipient_account"].tolist()

        connected = all(
            recipients[i] == senders[i + 1]
            for i in range(len(group) - 1)
        )

        if not connected:
            broken_chains += 1

    print("\n3. ACCOUNT CONNECTION CHECK")

    print("Broken chains:", broken_chains)

    return broken_chains


# =========================================
# VALIDATE TIMESTAMPS
# =========================================

def validate_timestamps(df):

    invalid_chains = 0

    for chain_id, group in df.groupby("chain_id"):

        group = group.sort_values("chain_step")

        timestamps = group["timestamp"]

        if not timestamps.is_monotonic_increasing:
            invalid_chains += 1

    print("\n4. TIMESTAMP CHECK")

    print("Incorrect timestamp chains:", invalid_chains)

    return invalid_chains


# =========================================
# VALIDATE DATA INTEGRITY
# =========================================

def validate_integrity(df):

    missing_values = int(
        df.isnull().sum().sum()
    )

    duplicate_ids = int(
        df["transaction_id"].duplicated().sum()
    )

    inconsistent_labels = int(
        (
            df.groupby("chain_id")[
                "is_suspicious_chain"
            ].nunique() > 1
        ).sum()
    )

    invalid_amounts = int(
        (
            (df["amount_inr"] <= 0)
            | (~df["amount_inr"].map(
                lambda value: pd.notna(value)
            ))
        ).sum()
    )

    print("\n5. DATA INTEGRITY CHECK")

    print("Missing values:", missing_values)

    print("Duplicate transaction IDs:", duplicate_ids)

    print("Inconsistent chain labels:", inconsistent_labels)

    print("Invalid transaction amounts:", invalid_amounts)

    return (
        missing_values,
        duplicate_ids,
        inconsistent_labels,
        invalid_amounts
    )


# =========================================
# VALIDATE CHAIN STEPS
# =========================================

def validate_chain_steps(df):

    invalid_steps = 0

    for chain_id, group in df.groupby("chain_id"):

        group = group.sort_values("chain_step")

        expected_steps = list(
            range(1, len(group) + 1)
        )

        actual_steps = group["chain_step"].tolist()

        if actual_steps != expected_steps:
            invalid_steps += 1

    print("\n6. CHAIN STEP CHECK")

    print("Chains with invalid steps:", invalid_steps)

    return invalid_steps


# =========================================
# MAIN VALIDATION
# =========================================

def main():

    print("======================================")
    print("HUNTERS SHIELD")
    print("MONEY MULE VALIDATION - V2")
    print("======================================")

    df = load_dataset()

    print("\nDATASET SUMMARY")

    print("Total transactions:", len(df))

    print("Unique chains:", df["chain_id"].nunique())

    print(
        "Suspicious transactions:",
        int(df["is_suspicious_chain"].sum())
    )

    print(
        "Normal transactions:",
        int((df["is_suspicious_chain"] == 0).sum())
    )

    if not validate_columns(df):
        print("\nVALIDATION STOPPED: Required columns are missing.")
        return

    length_errors = validate_chain_lengths(df)

    connection_errors = validate_connections(df)

    timestamp_errors = validate_timestamps(df)

    integrity_errors = validate_integrity(df)

    step_errors = validate_chain_steps(df)

    all_errors = (
        length_errors
        + connection_errors
        + timestamp_errors
        + sum(integrity_errors)
        + step_errors
    )

    print("\n======================================")

    if all_errors == 0:

        print("ALL VALIDATION CHECKS PASSED")

    else:

        print("VALIDATION ISSUES FOUND")

        print("Total detected issues:", all_errors)

    print("======================================")


if __name__ == "__main__":
    main()
