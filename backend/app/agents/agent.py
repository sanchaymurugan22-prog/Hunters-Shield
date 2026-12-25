"""The Guardian agent: an AI that looks things up with tools before it speaks.

The model says which tools it wants, this code runs them (after the action guardrail), and the results
go back to the model. All tools only read. The steps are returned so the person can see what was checked.
"""

from collections.abc import Awaitable, Callable
from typing import Any

from pydantic import BaseModel

from app.agents import guardrails
from app.providers.base import AiModel
from app.rag import search

MAX_ROUNDS = 2
AskAi = Callable[[AiModel | None, str, str], Awaitable[dict[str, Any] | None]]


class Step(BaseModel):
    """One thing the agent checked. The app words it in the person's language from `tool` and `value`."""

    tool: str
    value: float | None = None
    detail: str | None = None


class Facts(BaseModel):
    amount: float
    score: int
    reasons: list[str]
    reports: int
    times_paid: int
    usual_amount: float | None
    unusual: int | None


def run_tool(name: str, facts: Facts, query: str = "") -> tuple[Step, str]:
    """Returns the step to show and the finding to tell the AI."""
    if name == "check_scam_list":
        found = f"{facts.reports} people reported this receiver" if facts.reports else "no reports yet"
        return Step(tool=name, value=facts.reports), f"check_scam_list: {found}"
    if name == "compare_with_usual":
        times = round(facts.amount / facts.usual_amount, 1) if facts.usual_amount else None
        text = f"{times} times the usual payment" if times else "usual payment not known yet"
        text += f"; paid this receiver {facts.times_paid} times before"
        if facts.unusual is not None:
            text += f"; unusual-behaviour detector {facts.unusual}/100"
        return Step(tool=name, value=times), f"compare_with_usual: {text}"
    if name == "explain_score":
        return (
            Step(tool=name, value=len(facts.reasons)),
            f"explain_score: warning signs {', '.join(facts.reasons) or 'none'}",
        )
    hits = search.word_search(query)[:2]
    detail = hits[0][0].publisher if hits else None
    text = " ".join(p.text for p, _ in hits) or "nothing official found"
    return Step(tool=name, value=len(hits), detail=detail), f"search_safety_guide: {text}"


async def run(
    ai: AiModel, system: str, prompt: str, facts: Facts, ask: AskAi
) -> tuple[dict[str, Any] | None, list[Step], str]:
    steps: list[Step] = []
    learned: list[str] = []
    done: set[str] = set()
    for round_no in range(MAX_ROUNDS + 1):
        last = round_no == MAX_ROUNDS
        notes = f"\n\nTool results:\n{chr(10).join(learned)}" if learned else ""
        ending = "\n\nGive the final JSON now." if last else ""
        data = await ask(ai, system, prompt + notes + ending)
        wanted = data.get("use") if data else None
        if not isinstance(wanted, list) or last:
            return data, steps, "\n".join(learned)
        for name in [str(w) for w in wanted][:4]:
            if name in done or not guardrails.check_tool(name):
                continue
            done.add(name)
            query = guardrails.check_input(str(data.get("query", "") if data else "")[:300]).text
            step, finding = run_tool(name, facts, query)
            steps.append(step)
            learned.append(finding)
    return None, steps, "\n".join(learned)
