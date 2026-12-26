"""Evidence anchoring on Polygon's Amoy test network.

Only a fingerprint (a Merkle root of file hashes) goes on the blockchain, never a file or a name.
The first seal puts contracts/EvidenceRegistry.sol on the chain from Hunter's Shield's own wallet, and
every seal calls its anchor(bytes32) function. If the contract cannot take a fingerprint (for example
the same one was sealed before), it is written into the data of an ordinary transaction instead.
If Polygon cannot be reached or the wallet has no test POL, the practice ledger is used, and the
answer says so: `network` is always where the seal really is.
"""

import asyncio
import logging
from datetime import UTC, datetime

import httpx
import rlp  # type: ignore[import-untyped]
from eth_account import Account
from eth_utils.address import to_checksum_address
from eth_utils.crypto import keccak

from app.providers.base import AnchorReceipt, EvidenceLedger, LedgerStatus
from app.providers.live.evidence_registry import BYTECODE

log = logging.getLogger("hunters_shield.polygon")

AMOY_CHAIN_ID = 80002
NETWORK = "polygon-amoy"
ANCHOR_SELECTOR = (
    "0xeecdf927"  # first 4 bytes of keccak("anchor(bytes32)"), see contracts/EvidenceRegistry.sol
)
MIN_TIP = 25 * 10**9  # Polygon nodes ignore transactions that pay a smaller tip
MAX_TIP = 40 * 10**9  # nodes often suggest far more than a quiet test network needs


class PolygonError(RuntimeError):
    """Polygon answered with an error, or could not be reached."""


class PolygonEvidenceLedger(EvidenceLedger):
    def __init__(
        self,
        rpc_urls: list[str],
        private_key: str,
        practice: EvidenceLedger,
        contract: str | None = None,
        chain_id: int = AMOY_CHAIN_ID,
        transport: httpx.AsyncBaseTransport | None = None,
        wait_seconds: float = 12,
    ) -> None:
        self._rpcs = rpc_urls
        self._account = Account.from_key(private_key)
        self._practice = practice
        self._contract = str(to_checksum_address(contract)) if contract else None
        self._chain_id = chain_id
        self._transport = transport
        self._wait = wait_seconds
        self._lock = asyncio.Lock()  # one transaction at a time, so two never use the same number

    @property
    def address(self) -> str:
        return str(self._account.address)

    async def _call(self, method: str, params: list[object]) -> object:
        """Asks each public address in turn: they are free and sometimes busy."""
        problem = "no RPC address"
        async with httpx.AsyncClient(timeout=6, transport=self._transport) as client:
            for url in self._rpcs:
                try:
                    response = await client.post(
                        url, json={"jsonrpc": "2.0", "id": 1, "method": method, "params": params}
                    )
                    response.raise_for_status()
                    body = response.json()
                except (httpx.HTTPError, ValueError) as error:
                    problem = type(error).__name__
                    continue
                if "error" in body:
                    raise PolygonError(str(body["error"].get("message", "RPC error")))
                return body.get("result")
        raise PolygonError(f"no answer from Polygon ({problem})")

    async def _number(self, method: str, params: list[object]) -> int:
        return int(str(await self._call(method, params)), 16)

    async def _send(self, to: str | None, data: str) -> str:
        """Signs and sends one transaction, waits until it is in a block and returns its hash."""
        call: dict[str, object] = {"from": self.address, "data": data, **({"to": to} if to else {})}
        gas = await self._number("eth_estimateGas", [call])
        nonce = await self._number("eth_getTransactionCount", [self.address, "pending"])
        tip = min(max(await self._number("eth_maxPriorityFeePerGas", []), MIN_TIP), MAX_TIP)
        block = await self._call("eth_getBlockByNumber", ["latest", False])
        base = int(block["baseFeePerGas"], 16) if isinstance(block, dict) else tip
        signed = self._account.sign_transaction(
            {
                "chainId": self._chain_id,
                "nonce": nonce,
                **({"to": to} if to else {}),
                "value": 0,
                "data": data,
                "gas": int(gas * 1.2),
                "maxPriorityFeePerGas": tip,
                "maxFeePerGas": base * 2 + tip,
                "type": 2,
            }
        )
        raw = "0x" + signed.raw_transaction.hex().removeprefix("0x")
        tx_hash = str(await self._call("eth_sendRawTransaction", [raw]))
        deadline = asyncio.get_running_loop().time() + self._wait
        while asyncio.get_running_loop().time() < deadline:
            receipt = await self._call("eth_getTransactionReceipt", [tx_hash])
            if isinstance(receipt, dict):
                if int(str(receipt.get("status", "0x1")), 16) != 1:
                    raise PolygonError("the transaction was refused by the contract")
                return tx_hash
            await asyncio.sleep(0.7)
        return tx_hash  # sent, only slow to be written: the check page finds it a little later

    async def _contract_address(self) -> str | None:
        """Our contract. It is always this wallet's first transaction, so its address is known ahead."""
        if self._contract:
            return self._contract
        ours = str(to_checksum_address(keccak(rlp.encode([bytes.fromhex(self.address[2:]), 0]))[12:]))
        if await self._call("eth_getCode", [ours, "latest"]) in (None, "0x"):
            if await self._number("eth_getTransactionCount", [self.address, "pending"]):
                return None  # the wallet was used for something else first
            await self._send(None, BYTECODE)
            if await self._call("eth_getCode", [ours, "latest"]) in (None, "0x"):
                return None
            log.info("evidence contract is on Polygon at %s", ours)
        self._contract = ours
        return ours

    async def anchor(self, merkle_root: str) -> AnchorReceipt:
        root = merkle_root.removeprefix("0x")
        try:
            async with self._lock:
                tx_hash = await self._seal(root)
        except (PolygonError, ValueError, KeyError, TypeError) as error:
            log.warning("Polygon seal failed, the practice ledger is used: %s", error)
            return await self._practice.anchor(merkle_root)
        return AnchorReceipt(
            merkle_root="0x" + root, transaction_hash=tx_hash, network=NETWORK, anchored_at=datetime.now(UTC)
        )

    async def _seal(self, root: str) -> str:
        contract = await self._contract_address()
        if contract:
            try:
                return await self._send(contract, ANCHOR_SELECTOR + root)
            except PolygonError as error:
                log.info("the contract did not take this seal (%s), using a plain transaction", error)
        return await self._send(self.address, "0x" + root)

    async def find(self, transaction_hash: str) -> AnchorReceipt | None:
        practice = await self._practice.find(transaction_hash)
        if practice:
            return practice
        tx = await self._call("eth_getTransactionByHash", [transaction_hash])
        if not isinstance(tx, dict) or not tx.get("blockNumber"):
            return None
        # Only seals written by Hunter's Shield's own wallet count.
        if str(tx.get("from", "")).lower() != self.address.lower():
            return None
        done = await self._call("eth_getTransactionReceipt", [transaction_hash])
        if not isinstance(done, dict) or int(str(done.get("status", "0x0")), 16) != 1:
            return None
        block = await self._call("eth_getBlockByNumber", [tx["blockNumber"], False])
        data = str(tx.get("input") or tx.get("data") or "").removeprefix(ANCHOR_SELECTOR).removeprefix("0x")
        if len(data) != 64 or not isinstance(block, dict):
            return None
        return AnchorReceipt(
            merkle_root="0x" + data,
            transaction_hash=transaction_hash,
            network=NETWORK,
            anchored_at=datetime.fromtimestamp(int(block["timestamp"], 16), UTC),
        )

    async def is_anchored(self, merkle_root: str) -> bool:
        return await self._practice.is_anchored(merkle_root)

    async def status(self) -> LedgerStatus:
        try:
            balance = await self._number("eth_getBalance", [self.address, "latest"])
        except (PolygonError, ValueError):
            return LedgerStatus(
                network=NETWORK, ready=False, wallet=self.address, note="cannot reach Polygon"
            )
        pol = balance / 10**18
        # A seal costs about 0.002 test POL, and putting the contract on the chain about 0.01.
        ready = pol >= 0.005
        return LedgerStatus(
            network=NETWORK,
            ready=ready,
            wallet=self.address,
            contract=self._contract,
            test_pol=round(pol, 4),
            note="ready" if ready else "send free test POL to this wallet",
        )
