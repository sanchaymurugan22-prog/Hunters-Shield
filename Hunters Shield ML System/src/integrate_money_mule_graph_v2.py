
from pathlib import Path

import numpy as np
import pandas as pd


# =========================================
# PROJECT SETTINGS
# =========================================

SEED = 400

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"

rng = np.random.default_rng(SEED)


# =========================================
# LOAD DATASETS
# =========================================

def load_datasets():

    print("\nLoading customer and transaction datasets...")

    customers = pd.read_csv(
        DATA_DIR / "customers_v2.csv"
    )

    history = pd.read_csv(
        DATA_DIR / "transaction_history_v2.csv"
    )

    edges = pd.read_csv(
        DATA_DIR / "transaction_edges_v2.csv"
    )

    history["timestamp"] = pd.to_datetime(
        history["timestamp"]
    )

    edges["timestamp"] = pd.to_datetime(
        edges["timestamp"]
    )

    return customers, history, edges


# =========================================
# BUILD CUSTOMER BEHAVIOUR SUMMARY
# =========================================

def build_customer_summary(customers, history):

    print("\nBuilding customer behaviour summaries...")

    summary = history.groupby("customer_id").agg(

        historical_transaction_count=(
            "transaction_id",
            "count"
        ),

        historical_average_amount=(
            "amount_inr",
            "mean"
        ),

        historical_total_amount=(
            "amount_inr",
            "sum"
        ),

        historical_unique_recipients=(
            "recipient_id",
            "nunique"
        )

    ).reset_index()

    summary["historical_average_amount"] = (
        summary["historical_average_amount"].round(2)
    )

    summary["historical_total_amount"] = (
        summary["historical_total_amount"].round(2)
    )

    customer_summary = customers.merge(
        summary,
        on="customer_id",
        how="left"
    )

    return customer_summary


# =========================================
# MAP GRAPH ACCOUNTS TO CUSTOMERS
# =========================================

def map_graph_accounts(edges, customers):

    print("\nMapping graph accounts to customer profiles...")

    customer_ids = customers["customer_id"].to_numpy()

    mapped_edges = edges.copy()

    account_mapping = {}

    all_accounts = pd.unique(
        pd.concat([
            mapped_edges["sender_account"],
            mapped_edges["recipient_account"]
        ])
    )

    # Each graph account gets one consistent customer ID.
    # A customer can appear in multiple chains.

    for account in all_accounts:

        account_mapping[account] = str(
            rng.choice(customer_ids)
        )

    mapped_edges["sender_customer_id"] = (
        mapped_edges["sender_account"].map(account_mapping)
    )

    mapped_edges["recipient_customer_id"] = (
        mapped_edges["recipient_account"].map(account_mapping)
    )

    return mapped_edges, account_mapping


# =========================================
# ATTACH CUSTOMER PROFILE INFORMATION
# =========================================

def attach_customer_profiles(edges, customer_summary):

    print("\nAttaching sender and recipient profiles...")

    sender_profiles = customer_summary.add_prefix(
        "sender_"
    )

    recipient_profiles = customer_summary.add_prefix(
        "recipient_"
    )

    edges = edges.merge(

        sender_profiles,

        left_on="sender_customer_id",

        right_on="sender_customer_id",

        how="left"

    )

    edges = edges.merge(

        recipient_profiles,

        left_on="recipient_customer_id",

        right_on="recipient_customer_id",

        how="left"

    )

    return edges


# =========================================
# MAIN PROGRAM
# =========================================

def main():

    print("======================================")
    print("HUNTERS SHIELD")
    print("MONEY MULE GRAPH INTEGRATION - V2")
    print("======================================")

    customers, history, edges = load_datasets()

    customer_summary = build_customer_summary(
        customers,
        history
    )

    mapped_edges, account_mapping = map_graph_accounts(
        edges,
        customers
    )

    integrated_edges = attach_customer_profiles(
        mapped_edges,
        customer_summary
    )

    # Save customer-level summary.
    summary_path = (
        DATA_DIR / "customer_behaviour_summary_v2.csv"
    )

    customer_summary.to_csv(
        summary_path,
        index=False
    )

    # Save account-to-customer mapping.
    mapping_path = (
        DATA_DIR / "graph_account_mapping_v2.csv"
    )

    mapping_df = pd.DataFrame(
        list(account_mapping.items()),
        columns=[
            "original_graph_account",
            "customer_id"
        ]
    )

    mapping_df.to_csv(
        mapping_path,
        index=False
    )

    # Save integrated graph.
    output_path = (
        DATA_DIR / "transaction_edges_v2_linked.csv"
    )

    integrated_edges.to_csv(
        output_path,
        index=False
    )

    print("\n======================================")
    print("GRAPH INTEGRATION COMPLETED")
    print("======================================")

    print("Customer profiles:", len(customers))

    print("Customer history records:", len(history))

    print("Graph transactions:", len(integrated_edges))

    print("Unique graph accounts:", len(account_mapping))

    print(
        "Sender customer mappings:",
        integrated_edges["sender_customer_id"].nunique()
    )

    print(
        "Recipient customer mappings:",
        integrated_edges["recipient_customer_id"].nunique()
    )

    print("\nIntegrated graph sample:")

    print(
        integrated_edges[
            [
                "chain_id",
                "sender_customer_id",
                "recipient_customer_id",
                "timestamp",
                "amount_inr",
                "is_suspicious_chain"
            ]
        ].head(8).to_string(index=False)
    )

    print("\nFiles saved:")

    print(summary_path)

    print(mapping_path)

    print(output_path)


if __name__ == "__main__":
    main()
