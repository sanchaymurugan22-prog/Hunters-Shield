
from pathlib import Path

import numpy as np
import pandas as pd


# -----------------------------------------
# SETTINGS
# -----------------------------------------

SEED = 200

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"

rng = np.random.default_rng(SEED)


# -----------------------------------------
# LOAD BASELINE DATASET
# -----------------------------------------

def load_dataset():

    print("\nLoading labelled Version 2 dataset...")

    path = DATA_DIR / "transactions_v2_labelled.csv"

    df = pd.read_csv(path)

    print("Transactions loaded:", len(df))

    return df


# -----------------------------------------
# GENERATE BEHAVIOURAL SIGNALS
# -----------------------------------------

def generate_behavioural_signals(df):

    print("\nGenerating behavioural signals...")

    total = len(df)

    fraud_mask = df["is_fraud"].to_numpy() == 1

    genuine_mask = ~fraud_mask

    # Each signal is imperfect.
    # Genuine users can also show unusual behaviour.

    probabilities = {
        "sudden_amount_spike": {
            "genuine": 0.06,
            "fraud": 0.45
        },

        "unfamiliar_recipient": {
            "genuine": 0.25,
            "fraud": 0.75
        },

        "rapid_transaction_burst": {
            "genuine": 0.03,
            "fraud": 0.35
        },

        "device_change_event": {
            "genuine": 0.04,
            "fraud": 0.25
        },

        "location_change_event": {
            "genuine": 0.03,
            "fraud": 0.20
        }
    }

    for signal, rates in probabilities.items():

        values = np.zeros(total, dtype=int)

        values[genuine_mask] = (
            rng.random(genuine_mask.sum())
            < rates["genuine"]
        ).astype(int)

        values[fraud_mask] = (
            rng.random(fraud_mask.sum())
            < rates["fraud"]
        ).astype(int)

        df[signal] = values

    return df


# -----------------------------------------
# AUDIT THE NEW SIGNALS
# -----------------------------------------

def show_signal_comparison(df):

    print("\nBehavioural signal comparison:")

    signals = [
        "sudden_amount_spike",
        "unfamiliar_recipient",
        "rapid_transaction_burst",
        "device_change_event",
        "location_change_event"
    ]

    comparison = (
        df.groupby("is_fraud")[signals].mean() * 100
    )

    comparison.index = [
        "Genuine (%)",
        "Fraud (%)"
    ]

    print(comparison.round(2).to_string())


# -----------------------------------------
# SAVE NEW DATASET
# -----------------------------------------

def main():

    print("======================================")
    print("HUNTERS SHIELD - BEHAVIOURAL DATASET")
    print("======================================")

    df = load_dataset()

    df = generate_behavioural_signals(df)

    show_signal_comparison(df)

    output_path = (
        DATA_DIR / "transactions_v2_behavioural.csv"
    )

    df.to_csv(output_path, index=False)

    print("\n======================================")
    print("BEHAVIOURAL DATASET CREATED")
    print("======================================")

    print("Total transactions:", len(df))

    print("Fraud transactions:", int(df["is_fraud"].sum()))

    print(
        "Genuine transactions:",
        int((df["is_fraud"] == 0).sum())
    )

    print("\nSaved to:")

    print(output_path)


if __name__ == "__main__":
    main()
