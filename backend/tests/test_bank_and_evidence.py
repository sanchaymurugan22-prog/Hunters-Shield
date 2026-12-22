from fastapi.testclient import TestClient

from app.api.evidence import merkle_root

SCAM = {
    "amount": 48000,
    "usual_amount": 1500,
    "upi_age_days": 4,
    "reports": 6,
    "on_call": True,
    "official_looking_name": True,
    "balance": 60000,
}
SAFE = {"amount": 500, "usual_amount": 1500, "times_paid": 12, "upi_age_days": 1200, "balance": 60000}


def test_bank_score_needs_a_key(client: TestClient) -> None:
    assert client.post("/v1/score", json=SAFE).status_code == 401
    assert client.post("/v1/score", json=SAFE, headers={"X-API-Key": "wrong"}).status_code == 401


def test_bank_score_holds_a_scam_and_allows_a_normal_payment(client: TestClient) -> None:
    key = {"X-API-Key": "hs_test_demo"}
    scam = client.post("/v1/score", json=SCAM, headers=key).json()
    safe = client.post("/v1/score", json=SAFE, headers=key).json()
    assert scam["level"] == "red" and scam["action"] == "hold" and scam["reasons"]
    assert safe["level"] == "green" and safe["action"] == "allow"


def test_merkle_root_is_stable_whatever_the_order() -> None:
    a, b, c = ("0x" + ch * 64 for ch in "abc")
    assert merkle_root([a, b, c]) == merkle_root([c, a, b])
    assert merkle_root([a]) == a


def test_evidence_anchor_accepts_only_hashes(client: TestClient) -> None:
    assert client.post("/v1/evidence/anchor", json={"hashes": ["my-file.pdf"]}).status_code == 422
    r = client.post("/v1/evidence/anchor", json={"hashes": ["0x" + "a" * 64, "0x" + "b" * 64]})
    assert r.status_code == 200
    assert r.json()["network"] == "practice-ledger" and r.json()["merkle_root"].startswith("0x")
