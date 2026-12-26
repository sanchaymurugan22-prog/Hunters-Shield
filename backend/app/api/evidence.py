"""Seals evidence fingerprints on the blockchain. Only hashes are accepted: never files."""

import hashlib
import re
from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field, field_validator

from app.core.ratelimit import RateLimiter
from app.providers.base import LedgerStatus

router = APIRouter(prefix="/v1/evidence", tags=["evidence"])
_limit = RateLimiter(limit=10, window_seconds=600)
_limit_reads = RateLimiter(limit=60, window_seconds=600)
HASH = re.compile(r"^0x[0-9a-f]{64}$")


def _who(request: Request) -> str:
    return request.headers.get("X-Forwarded-For", "").split(",")[0].strip() or (
        request.client.host if request.client else "?"
    )


class AnchorIn(BaseModel):
    hashes: list[str] = Field(min_length=1, max_length=50)

    @field_validator("hashes")
    @classmethod
    def _hex(cls, v: list[str]) -> list[str]:
        if not all(HASH.match(h) for h in v):
            raise ValueError("each hash must be 0x followed by 64 hex characters (SHA-256)")
        return v


class AnchorOut(BaseModel):
    merkle_root: str
    transaction_hash: str
    network: str
    explorer_url: str | None


def merkle_root(hashes: list[str]) -> str:
    """Pairs up SHA-256 hashes level by level until one is left: one fingerprint for many files."""
    level = sorted(bytes.fromhex(h[2:]) for h in hashes)
    while len(level) > 1:
        if len(level) % 2:
            level.append(level[-1])
        level = [hashlib.sha256(level[i] + level[i + 1]).digest() for i in range(0, len(level), 2)]
    return "0x" + level[0].hex()


@router.post("/anchor")
async def anchor(body: AnchorIn, request: Request) -> AnchorOut:
    _limit.check(_who(request))
    receipt = await request.app.state.providers.ledger.anchor(merkle_root(body.hashes))
    explorer = (
        f"https://amoy.polygonscan.com/tx/{receipt.transaction_hash}"
        if receipt.network == "polygon-amoy"
        else None
    )
    return AnchorOut(
        merkle_root=receipt.merkle_root,
        transaction_hash=receipt.transaction_hash,
        network=receipt.network,
        explorer_url=explorer,
    )


@router.get("/ledger")
async def ledger(request: Request) -> LedgerStatus:
    """Says where seals go now: Polygon or the practice ledger."""
    _limit_reads.check(_who(request))
    status: LedgerStatus = await request.app.state.providers.ledger.status()
    return status


class VerifyIn(BaseModel):
    """What a check link carries: the file's fingerprint, the fingerprints sealed with it, and where."""

    hash: str
    sealed_with: list[str] = Field(min_length=1, max_length=50)
    transaction_hash: str

    @field_validator("hash", "transaction_hash")
    @classmethod
    def _one(cls, v: str) -> str:
        if not HASH.match(v):
            raise ValueError("must be 0x followed by 64 hex characters")
        return v

    @field_validator("sealed_with")
    @classmethod
    def _many(cls, v: list[str]) -> list[str]:
        return AnchorIn(hashes=v).hashes


class VerifyOut(BaseModel):
    result: Literal["genuine", "changed", "not_found"]
    network: str | None = None
    sealed_at: datetime | None = None
    explorer_url: str | None = None


@router.post("/verify")
async def verify(body: VerifyIn, request: Request) -> VerifyOut:
    """Public check: works out the seal again and compares it with what the blockchain holds."""
    _limit_reads.check(_who(request))
    if body.hash not in body.sealed_with:
        return VerifyOut(result="changed")
    receipt = await request.app.state.providers.ledger.find(body.transaction_hash)
    if receipt is None:
        return VerifyOut(result="not_found")
    same = receipt.merkle_root == merkle_root(body.sealed_with)
    return VerifyOut(
        result="genuine" if same else "changed",
        network=receipt.network,
        sealed_at=receipt.anchored_at,
        explorer_url=f"https://amoy.polygonscan.com/tx/{body.transaction_hash}"
        if receipt.network == "polygon-amoy"
        else None,
    )
