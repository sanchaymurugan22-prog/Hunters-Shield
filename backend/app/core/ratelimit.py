"""A simple per-person limit on AI requests, so nobody can run up the AI bill or quota.
Kept in memory: fine for one server; a shared store is needed when there are several."""

import time
from collections import defaultdict, deque

from app.core.errors import AppError


class RateLimiter:
    def __init__(self, limit: int, window_seconds: int) -> None:
        self.limit = limit
        self.window = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str) -> None:
        now = time.monotonic()
        hits = self._hits[key]
        while hits and now - hits[0] > self.window:
            hits.popleft()
        if len(hits) >= self.limit:
            raise AppError("rate_limited", "Too many requests. Please wait a minute and try again.", 429)
        hits.append(now)
