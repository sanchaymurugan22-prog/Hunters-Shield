"""Evidence anchoring on Polygon (Amoy test network first).

Only a fingerprint (a Merkle root of file hashes) goes on the blockchain, never a file or a name.
The fingerprint is written into the data of an ordinary transaction from Hunter's Shield's own
wallet, so anyone can look it up on a block explorer and check it, and no contract needs deploying.
If a contract address is set, the fingerprint is sent to its anchor(bytes32) function instead.
"""

from datetime import UTC, datetime

import httpx
from eth_account import Account

from app.providers.base import AnchorReceipt, EvidenceLedger

AMOY_CHAIN_ID = 80002
ANCHOR_SELECTOR = (
    "0xeecdf927"  # first 4 bytes of keccak("anchor(bytes32)"), see contracts/EvidenceRegistry.sol
)


class PolygonEvidenceLedger(EvidenceLedger):
    def __init__(
        self, rpc_url: str, contract: str | None, private_key: str, chain_id: int = AMOY_CHAIN_ID
    ) -> None:
        self._rpc = rpc_url
        self._contract = contract
        self._account = Account.from_key(private_key)
        self._chain_id = chain_id
        self._seen: dict[str, AnchorReceipt] = {}

    async def _call(self, client: httpx.AsyncClient, method: str, params: list[object]) -> object:
        response = await client.post(
            self._rpc, json={"jsonrpc": "2.0", "id": 1, "method": method, "params": params}
        )
        response.raise_for_status()
        body = response.json()
        if "error" in body:
            raise RuntimeError(body["error"].get("message", "RPC error"))
        return body["result"]

    async def anchor(self, merkle_root: str) -> AnchorReceipt:
        root = merkle_root.removeprefix("0x")
        address = self._account.address
        to = self._contract or address
        data = (ANCHOR_SELECTOR + root) if self._contract else "0x" + root
        async with httpx.AsyncClient(timeout=20) as client:
            nonce = int(str(await self._call(client, "eth_getTransactionCount", [address, "pending"])), 16)
            tip = int(str(await self._call(client, "eth_maxPriorityFeePerGas", [])), 16)
            block = await self._call(client, "eth_getBlockByNumber", ["latest", False])
            base = int(block["baseFeePerGas"], 16) if isinstance(block, dict) else tip
            gas = int(
                str(await self._call(client, "eth_estimateGas", [{"from": address, "to": to, "data": data}])),
                16,
            )
            tx = {
                "chainId": self._chain_id,
                "nonce": nonce,
                "to": to,
                "value": 0,
                "data": data,
                "gas": int(gas * 1.2),
                "maxPriorityFeePerGas": tip,
                "maxFeePerGas": base * 2 + tip,
                "type": 2,
            }
            signed = self._account.sign_transaction(tx)
            tx_hash = await self._call(
                client, "eth_sendRawTransaction", ["0x" + signed.raw_transaction.hex().removeprefix("0x")]
            )
        receipt = AnchorReceipt(
            merkle_root="0x" + root,
            transaction_hash=str(tx_hash),
            network="polygon-amoy",
            anchored_at=datetime.now(UTC),
        )
        self._seen[receipt.merkle_root] = receipt
        return receipt

    async def is_anchored(self, merkle_root: str) -> bool:
        return merkle_root in self._seen

    async def find(self, transaction_hash: str) -> AnchorReceipt | None:
        async with httpx.AsyncClient(timeout=20) as client:
            tx = await self._call(client, "eth_getTransactionByHash", [transaction_hash])
            if not isinstance(tx, dict) or not tx.get("blockNumber"):
                return None
            # Only seals written by Hunter's Shield's own wallet count.
            if str(tx.get("from", "")).lower() != self._account.address.lower():
                return None
            block = await self._call(client, "eth_getBlockByNumber", [tx["blockNumber"], False])
        data = str(tx.get("input", "")).removeprefix(ANCHOR_SELECTOR).removeprefix("0x")
        if len(data) != 64 or not isinstance(block, dict):
            return None
        return AnchorReceipt(
            merkle_root="0x" + data,
            transaction_hash=transaction_hash,
            network="polygon-amoy",
            anchored_at=datetime.fromtimestamp(int(block["timestamp"], 16), UTC),
        )
