
from pathlib import Path

import numpy as np
import pandas as pd


SEED = 300

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"

rng = np.random.default_rng(SEED)


def generate_chains():

    print("\nGenerating linked transaction chains...")

    records = []

    fraud_chain_count = 300
    normal_chain_count = 700

    chain_number = 1

    start_date = pd.Timestamp("2026-06-01")

    # Generate simulated suspicious money-mule chains.
    for _ in range(fraud_chain_count):

        chain_id = f"FCHAIN_{chain_number:04d}"

        chain_length = int(rng.integers(3, 6))

        accounts = [
            f"FACC_{chain_number:04d}_{i}"
            for i in range(chain_length + 1)
        ]

        initial_time = (
            start_date
            + pd.Timedelta(
                days=float(rng.uniform(0, 180))
            )
        )

        initial_amount = round(
            float(rng.uniform(5000, 50000)),
            2
        )

        for step in range(chain_length):

            sender = accounts[step]
            recipient = accounts[step + 1]

            timestamp = (
                initial_time
                + pd.Timedelta(
                    minutes=int(rng.integers(2, 31)) * step
                )
            )

            amount = round(
                initial_amount * (0.90 ** step),
                2
            )

            records.append({

                "transaction_id": (
                    f"MULE_TX_{len(records) + 1:07d}"
                ),

                "chain_id": chain_id,

                "sender_account": sender,

                "recipient_account": recipient,

                "timestamp": timestamp,

                "amount_inr": amount,

                "is_suspicious_chain": 1,

                "chain_step": step + 1,

                "chain_length": chain_length

            })

        chain_number += 1

    # Generate normal transaction chains for comparison.
    for _ in range(normal_chain_count):

        chain_id = f"NCHAIN_{chain_number:04d}"

        chain_length = int(rng.integers(2, 5))

        accounts = [
            f"NACC_{chain_number:04d}_{i}"
            for i in range(chain_length + 1)
        ]

        initial_time = (
            start_date
            + pd.Timedelta(
                days=float(rng.uniform(0, 180))
            )
        )

        for step in range(chain_length):

            sender = accounts[step]
            recipient = accounts[step + 1]

            timestamp = (
                initial_time
                + pd.Timedelta(
                    hours=int(rng.integers(1, 25)) * step
                )
            )

            amount = round(
                float(rng.uniform(100, 10000)),
                2
            )

            records.append({

                "transaction_id": (
                    f"MULE_TX_{len(records) + 1:07d}"
                ),

                "chain_id": chain_id,

                "sender_account": sender,

                "recipient_account": recipient,

                "timestamp": timestamp,

                "amount_inr": amount,

                "is_suspicious_chain": 0,

                "chain_step": step + 1,

                "chain_length": chain_length

            })

        chain_number += 1

    df = pd.DataFrame(records)

    df = df.sort_values(
        "timestamp"
    ).reset_index(drop=True)

    return df


def main():

    print("======================================")
    print("HUNTERS SHIELD - MONEY MULE CHAINS")
    print("======================================")

    df = generate_chains()

    output_path = (
        DATA_DIR / "transaction_edges_v2.csv"
    )

    df.to_csv(
        output_path,
        index=False
    )

    print("\nGeneration completed.")

    print("Total linked transactions:", len(df))

    print(
        "Suspicious-chain transactions:",
        int(df["is_suspicious_chain"].sum())
    )

    print(
        "Normal-chain transactions:",
        int((df["is_suspicious_chain"] == 0).sum())
    )

    print(
        "Unique chains:",
        df["chain_id"].nunique()
    )

    print("\nSample records:")

    print(df.head(8).to_string(index=False))

    print("\nSaved to:")

    print(output_path)


if __name__ == "__main__":
    main()
