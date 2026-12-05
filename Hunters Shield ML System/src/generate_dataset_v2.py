
from pathlib import Path

import numpy as np
import pandas as pd


# -----------------------------------------
# PROJECT SETTINGS
# -----------------------------------------

SEED = 42

TOTAL_CUSTOMERS = 5000
TOTAL_TRANSACTIONS = 50000

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"

DATA_DIR.mkdir(parents=True, exist_ok=True)

rng = np.random.default_rng(SEED)


# -----------------------------------------
# STEP 1: GENERATE CUSTOMER PROFILES
# -----------------------------------------

def generate_customers():

    print("\nGenerating customer profiles...")

    cities = [
        "Coimbatore",
        "Chennai",
        "Madurai",
        "Bengaluru",
        "Hyderabad",
        "Kochi",
        "Delhi"
    ]

    devices = [
        "ANDROID_A",
        "ANDROID_B",
        "ANDROID_C",
        "IPHONE_A",
        "OTHER"
    ]

    customers = []

    for number in range(1, TOTAL_CUSTOMERS + 1):

        customer = {

            "customer_id": f"CUST_{number:05d}",

            "home_city": str(rng.choice(cities)),

            "usual_device": str(rng.choice(devices)),

            "typical_transaction_amount": round(
                float(rng.lognormal(mean=5.8, sigma=0.8)),
                2
            ),

            "usual_transaction_hour": int(
                rng.integers(6, 23)
            ),

            "customer_tenure_days": int(
                rng.integers(30, 2500)
            ),

            "normal_transactions_per_day": int(
                rng.integers(1, 10)
            )
        }

        customers.append(customer)

    customer_df = pd.DataFrame(customers)

    print("Customer profiles generated:", len(customer_df))

    return customer_df


# -----------------------------------------
# STEP 2: GENERATE CUSTOMER TRANSACTION HISTORIES
# -----------------------------------------

def generate_transaction_history(customers):

    print("\nGenerating chronological transaction histories...")

    # Give every customer at least one transaction.
    # Distribute the remaining transactions across customers.

    remaining_transactions = (
        TOTAL_TRANSACTIONS - TOTAL_CUSTOMERS
    )

    weights = rng.dirichlet(
        np.ones(TOTAL_CUSTOMERS) * 10
    )

    additional_counts = rng.multinomial(
        remaining_transactions,
        weights
    )

    transaction_counts = additional_counts + 1

    records = []

    transaction_number = 1

    start_date = pd.Timestamp("2026-06-01")

    for customer_index, customer in customers.iterrows():

        customer_id = customer["customer_id"]

        previous_recipients = []

        previous_timestamp = None

        customer_transaction_count = 0

        count = int(transaction_counts[customer_index])

        # Generate timestamps across a 180-day period.
        random_days = np.sort(
            rng.uniform(0, 180, count)
        )

        for day in random_days:

            timestamp = (
                start_date
                + pd.Timedelta(days=float(day))
            )

            # Generate a transaction amount based on
            # the customer's typical spending behaviour.

            amount = float(
                rng.lognormal(
                    mean=np.log(
                        max(
                            customer["typical_transaction_amount"],
                            1
                        )
                    ),
                    sigma=0.65
                )
            )

            amount = round(min(amount, 200000), 2)

            device = customer["usual_device"]

            city = customer["home_city"]

            # Occasionally use a different device.
            if rng.random() < 0.04:

                device = str(
                    rng.choice([
                        "ANDROID_A",
                        "ANDROID_B",
                        "ANDROID_C",
                        "IPHONE_A",
                        "OTHER"
                    ])
                )

            # Occasionally transact from another city.
            if rng.random() < 0.03:

                city = str(
                    rng.choice([
                        "Coimbatore",
                        "Chennai",
                        "Madurai",
                        "Bengaluru",
                        "Hyderabad",
                        "Kochi",
                        "Delhi"
                    ])
                )

            # Reuse a previous recipient sometimes.
            if (
                previous_recipients
                and rng.random() < 0.70
            ):

                recipient_id = str(
                    rng.choice(previous_recipients)
                )

                recipient_known = 1

            else:

                recipient_id = (
                    f"REC_{int(rng.integers(1, 15001)):05d}"
                )

                recipient_known = int(
                    recipient_id in previous_recipients
                )

            if previous_timestamp is None:

                minutes_since_previous = -1

            else:

                minutes_since_previous = int(
                    (
                        timestamp - previous_timestamp
                    ).total_seconds() / 60
                )

            records.append({

                "transaction_id": (
                    f"HS2_{transaction_number:07d}"
                ),

                "customer_id": customer_id,

                "recipient_id": recipient_id,

                "timestamp": timestamp,

                "amount_inr": amount,

                "device_id": device,

                "location_city": city,

                "recipient_known": recipient_known,

                "previous_transaction_count": (
                    customer_transaction_count
                ),

                "minutes_since_previous": (
                    minutes_since_previous
                )

            })

            previous_recipients.append(recipient_id)

            previous_timestamp = timestamp

            customer_transaction_count += 1

            transaction_number += 1

    history_df = pd.DataFrame(records)

    history_df = history_df.sort_values(
        "timestamp"
    ).reset_index(drop=True)

    print("Transaction histories generated:", len(history_df))

    return history_df


# -----------------------------------------
# STEP 3: SAVE DATASETS
# -----------------------------------------

def main():

    print("====================================")
    print("HUNTERS SHIELD - VERSION 2")
    print("CUSTOMER HISTORY DATA GENERATOR")
    print("====================================")

    customers = generate_customers()

    history = generate_transaction_history(customers)

    customer_path = DATA_DIR / "customers_v2.csv"

    history_path = DATA_DIR / "transaction_history_v2.csv"

    customers.to_csv(
        customer_path,
        index=False
    )

    history.to_csv(
        history_path,
        index=False
    )

    print("\n====================================")
    print("VERSION 2 DATA GENERATION COMPLETED")
    print("====================================")

    print("Total customers:", len(customers))

    print("Total transactions:", len(history))

    print("\nCustomer sample:")

    print(
        customers.head(5).to_string(index=False)
    )

    print("\nTransaction sample:")

    print(
        history.head(5).to_string(index=False)
    )

    print("\nSaved files:")

    print(customer_path)

    print(history_path)


if __name__ == "__main__":
    main()
