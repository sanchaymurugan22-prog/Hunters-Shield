"""Runs the same Shield model the app uses (exported by the ML System) on the server."""

import json
import math
from functools import lru_cache
from pathlib import Path
from typing import Any

MODEL_FILE = Path(__file__).with_name("shield-model.json")


@lru_cache(maxsize=1)
def load() -> dict[str, Any]:
    model: dict[str, Any] = json.loads(MODEL_FILE.read_text())
    # Expected value at each node, so each signal's push on the score can be explained.
    for tree in model["trees"]:
        expected = [0.0] * len(tree["f"])

        def visit(i: int, t: dict[str, list[float]] = tree, e: list[float] = expected) -> float:
            if t["f"][i] == -1:
                e[i] = t["v"][i]
                return e[i]
            left, right = int(t["l"][i]), int(t["r"][i])
            lv, rv = visit(left), visit(right)
            cl, cr = t["c"][left] or 1, t["c"][right] or 1
            e[i] = (cl * lv + cr * rv) / (cl + cr)
            return e[i]

        visit(0)
        tree["e"] = expected
    return model


def predict(x: list[float]) -> tuple[float, dict[str, float]]:
    model = load()
    margin = float(model["base_margin"])
    contrib = [0.0] * len(model["features"])
    for t in model["trees"]:
        i = 0
        while t["f"][i] != -1:
            f = int(t["f"][i])
            nxt = int(t["l"][i]) if x[f] < t["t"][i] else int(t["r"][i])
            contrib[f] += t["e"][nxt] - t["e"][i]
            i = nxt
        margin += t["v"][i]
    probability = 1 / (1 + math.exp(-margin))
    return probability, dict(zip(model["features"], contrib, strict=True))
