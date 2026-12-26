import json
from dataclasses import replace

import httpx
import pytest
from eth_account import Account
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import create_app
from app.providers import sandbox
from app.providers.live.polygon import NETWORK, PolygonEvidenceLedger
from app.providers.registry import build_providers

KEY = "0x" + "1" * 64  # a well-known test key that holds nothing
ROOT = "0x" + "a" * 64


class FakePolygon:
    """Just enough of a blockchain to follow the seals. The real contract is checked outside these tests."""

    def __init__(self, pol: int = 10**17, refuses: bool = False) -> None:
        self.pol, self.refuses = pol, refuses
        self.sent: list[dict[str, str | None]] = []

    def __call__(self, request: httpx.Request) -> httpx.Response:
        if "busy" in str(request.url):
            return httpx.Response(503)
        body = json.loads(request.content)
        try:
            result = self.answer(body["method"], body["params"])
        except ValueError as error:
            return httpx.Response(200, json={"error": {"message": str(error)}})
        return httpx.Response(200, json={"result": result})

    def answer(self, method: str, params: list) -> object:  # type: ignore[type-arg]
        if method == "eth_estimateGas":
            if not self.pol:
                raise ValueError("insufficient funds")
            if self.refuses and params[0]["data"].startswith("0xeecdf927"):
                raise ValueError("execution reverted: already sealed")
            self.next = params[0]
            return "0xffff"
        if method == "eth_sendRawTransaction":
            self.sent.append(
                {"to": self.next.get("to"), "data": self.next["data"], "from": self.next["from"]}
            )
            return "0x" + f"{len(self.sent):064x}"
        if method == "eth_getTransactionByHash":
            n = int(params[0], 16)
            if not 0 < n <= len(self.sent):
                return None
            return {"blockNumber": "0x5", "from": self.sent[n - 1]["from"], "input": self.sent[n - 1]["data"]}
        return {
            "eth_getBalance": hex(self.pol),
            "eth_getTransactionCount": hex(len(self.sent)),
            "eth_maxPriorityFeePerGas": "0x1",
            "eth_getCode": "0x6080" if self.sent else "0x",
            "eth_getBlockByNumber": {"baseFeePerGas": "0x10", "timestamp": "0x676d0000"},
            "eth_getTransactionReceipt": {"status": "0x1"},
        }[method]


def ledger(chain: FakePolygon) -> PolygonEvidenceLedger:
    urls = ["https://busy.example", "https://rpc.example"]
    return PolygonEvidenceLedger(
        urls, KEY, sandbox.SandboxEvidenceLedger(), transport=httpx.MockTransport(chain)
    )


async def test_first_seal_puts_the_contract_on_the_chain_and_can_be_read_back() -> None:
    chain = FakePolygon()
    polygon = ledger(chain)
    receipt = await polygon.anchor(ROOT)
    assert receipt.network == NETWORK and len(chain.sent) == 2
    assert chain.sent[0]["to"] is None  # the contract itself
    assert chain.sent[1]["data"] == "0xeecdf927" + "a" * 64
    found = await polygon.find(receipt.transaction_hash)
    assert found and found.merkle_root == ROOT and found.network == NETWORK
    await polygon.anchor("0x" + "b" * 64)
    assert len(chain.sent) == 3  # the contract is created once


async def test_a_fingerprint_the_contract_refuses_goes_in_a_plain_transaction() -> None:
    chain = FakePolygon(refuses=True)
    receipt = await ledger(chain).anchor(ROOT)
    assert receipt.network == NETWORK
    assert chain.sent[-1]["to"] == Account.from_key(KEY).address and chain.sent[-1]["data"] == ROOT


async def test_without_test_pol_the_answer_says_practice_ledger() -> None:
    polygon = ledger(FakePolygon(pol=0))
    status = await polygon.status()
    assert not status.ready and status.wallet == Account.from_key(KEY).address
    receipt = await polygon.anchor(ROOT)
    assert receipt.network == "practice-ledger"
    assert await polygon.find(receipt.transaction_hash)


async def test_someone_elses_transaction_is_not_our_seal() -> None:
    chain = FakePolygon()
    chain.sent = [{"to": None, "data": ROOT, "from": "0x" + "9" * 40}]
    assert await ledger(chain).find("0x" + f"{1:064x}") is None


@pytest.mark.parametrize("name", ["POLYGON_WALLET_KEY", "HS_POLYGON_PRIVATE_KEY"])
def test_a_wallet_key_alone_switches_polygon_on(monkeypatch: pytest.MonkeyPatch, name: str) -> None:
    monkeypatch.setenv(name, KEY)
    get_settings.cache_clear()
    assert isinstance(build_providers(Settings(_env_file=None)).ledger, PolygonEvidenceLedger)  # type: ignore[call-arg]
    assert TestClient(create_app()).get("/health").json()["providers"]["ledger"] == NETWORK
    monkeypatch.setenv(name, "")
    get_settings.cache_clear()
    assert TestClient(create_app()).get("/health").json()["providers"]["ledger"] == "sandbox"
    assert isinstance(build_providers(Settings(_env_file=None)).ledger, sandbox.SandboxEvidenceLedger)  # type: ignore[call-arg]


def test_the_ledger_page_shows_the_wallet_but_never_the_key(client: TestClient) -> None:
    assert client.get("/v1/evidence/ledger").json()["network"] == "practice-ledger"
    state = client.app.state  # type: ignore[attr-defined]
    state.providers = replace(state.providers, ledger=ledger(FakePolygon()))
    answer = client.get("/v1/evidence/ledger")
    assert answer.json()["wallet"] == Account.from_key(KEY).address and answer.json()["ready"] is True
    assert KEY[2:] not in answer.text
