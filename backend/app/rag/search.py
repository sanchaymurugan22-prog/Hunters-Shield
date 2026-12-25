"""RAG (Retrieval-Augmented Generation): finds the official advice that answers a question.

The knowledge base is a small set of passages written from RBI, NPCI, SEBI, TRAI and Government of India
pages, each with its link. Two searches run and their rankings are joined:
  * word search (BM25), which works offline and in the app's languages, and
  * meaning search (Gemini embeddings), only when the server has a Gemini key.
The AI may answer only from the passages found here, so every answer has a source people can open.
"""

import json
import logging
import math
import re
from collections import Counter
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from app.providers.base import AiModel

log = logging.getLogger(__name__)

# \w leaves out the vowel signs of Indian scripts, so their whole range is added.
_WORD = re.compile(r"[\w\u0900-\u0dff]+")
_STOP = frozenset(
    re.split(
        r"\s+",
        "a an the is are was be to of in on for and or i me my you your it this that do does did can how what "
        "when who why should if they he she with from at by am have has will not no so we us as under",
    )
)
_VERY_COMMON = frozenset(
    {
        "money",
        "phone",
        "won",
        "want",
        "best",
        "match",
        "today",
        "bank",
        "call",
        "message",
        "number",
        "someone",
        "asking",
        "asked",
    }
)
MIN_SCORE = 2.2


@dataclass(frozen=True)
class Passage:
    id: str
    publisher: str
    title: str
    url: str
    text: str
    words: str


def tokens(text: str) -> list[str]:
    out = []
    for w in _WORD.findall(text.lower()):
        if w in _STOP:
            continue
        if w.isascii() and len(w) > 4:
            w = re.sub(r"(?:ing|ed|es|s)$", "", w)
        out.append(w)
    return out


@lru_cache
def passages() -> tuple[Passage, ...]:
    data = json.loads((Path(__file__).parent / "knowledge.json").read_text(encoding="utf-8"))
    return tuple(Passage(**p) for p in data["passages"])


@lru_cache
def _index() -> tuple[list[Counter[str]], dict[str, float], float]:
    # The search words count three times: they are how people really ask.
    docs = [Counter(tokens(f"{p.title} {p.text}") + tokens(p.words) * 3) for p in passages()]
    seen: Counter[str] = Counter()
    for d in docs:
        seen.update(d.keys())
    idf = {w: math.log(1 + (len(docs) - n + 0.5) / (n + 0.5)) for w, n in seen.items()}
    return docs, idf, sum(sum(d.values()) for d in docs) / len(docs)


def _closest(word: str, idf: dict[str, float]) -> str | None:
    """'arested' still finds 'arrest': the known word that shares most letter pairs."""
    if word in idf or len(word) < 5:
        return word if word in idf else None
    pairs = {word[i : i + 2] for i in range(len(word) - 1)}
    best, best_score = None, 0.75
    for known in idf:
        if abs(len(known) - len(word)) > 3 or len(known) < 4:
            continue
        other = {known[i : i + 2] for i in range(len(known) - 1)}
        score = 2 * len(pairs & other) / (len(pairs) + len(other))
        if score > best_score:
            best, best_score = known, score
    return best


def word_search(question: str) -> list[tuple[Passage, float]]:
    docs, idf, average = _index()
    asked = {w for t in tokens(question) if (w := _closest(t, idf))}
    results = []
    for p, d in zip(passages(), docs, strict=True):
        length = sum(d.values())
        score = 0.0
        for w in asked:
            n = d.get(w, 0)
            if n:
                weight = 0.35 if w in _VERY_COMMON else 1.0
                score += weight * idf[w] * n * 2.5 / (n + 1.5 * (0.25 + 0.75 * length / average))
        if score >= MIN_SCORE:
            results.append((p, score))
    results.sort(key=lambda r: -r[1])
    # A weak match beside a strong one only distracts the AI.
    return [r for r in results if r[1] >= results[0][1] * 0.4]


_vectors: dict[int, list[list[float]]] = {}


async def warm(ai: AiModel) -> None:
    """Reads the whole guide once at start-up. If it fails, the first question tries again."""
    try:
        _vectors[id(ai)] = await ai.embed([f"title: {p.title} | text: {p.text}" for p in passages()])
    except Exception:
        log.info("the safety guide will be prepared with the first question")


async def meaning_search(ai: AiModel | None, question: str) -> list[tuple[Passage, float]]:
    """Ranks by meaning. Empty when there is no embedding model or it fails: word search still answers."""
    if ai is None:
        return []
    try:
        if id(ai) not in _vectors:
            _vectors[id(ai)] = await ai.embed([f"title: {p.title} | text: {p.text}" for p in passages()])
        [q] = await ai.embed([f"task: question answering | query: {question}"])
    except Exception:
        log.info("meaning search is off; using word search only")
        return []
    norm = math.sqrt(sum(x * x for x in q)) or 1.0
    scored = []
    for p, v in zip(passages(), _vectors[id(ai)], strict=True):
        size = math.sqrt(sum(x * x for x in v)) or 1.0
        scored.append((p, sum(a * b for a, b in zip(q, v, strict=True)) / (norm * size)))
    return sorted(scored, key=lambda r: -r[1])[:4]


async def find(ai: AiModel | None, question: str, size: int = 3) -> list[Passage]:
    """The best passages for a question, or none when nothing official fits."""
    by_word = word_search(question)[:5]
    by_meaning = await meaning_search(ai, question)
    # Reciprocal rank fusion: a passage high in either list rises, one high in both wins.
    joined: dict[str, float] = {}
    for ranking in (by_word, by_meaning):
        for place, (p, _) in enumerate(ranking):
            joined[p.id] = joined.get(p.id, 0) + 1 / (10 + place)
    by_id = {p.id: p for p in passages()}
    return [by_id[i] for i in sorted(joined, key=lambda i: -joined[i])[:size]]
