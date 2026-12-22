"""Seals evidence fingerprints on the blockchain. Only hashes are accepted: never files."""

import hashlib
import re

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field, field_validator

from app.core.ratelimit import RateLimiter

router = APIRouter(prefix="/v1/evidence", tags=["evidence"])
_limit = RateLimiter(limit=10, window_seconds=600)
HASH = re.compile(r"^0x[0-9a-f]{64}$")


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
    who = request.headers.get("X-Forwarded-For", "").split(",")[0].strip() or (
        request.client.host if request.client else "?"
    )
    _limit.check(who)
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
