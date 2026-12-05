"""Clean extension interfaces for future Hunter's Shield security modules.

None of these future modules are active yet; they provide typed boundaries so
upcoming capabilities can be added without modifying existing V3 ML inference.
"""

from __future__ import annotations

from typing import Dict, List


FUTURE_MODULES: List[Dict[str, object]] = [
    {
        "id": "money_mule_detection",
        "name": "Money Mule Network Detection",
        "operational": False,
        "planned_integration": "Graph centrality & multi-hop inflow patterns extending V2/V3 account graphs.",
    },
    {
        "id": "transaction_graph_analysis",
        "name": "Transaction Graph Analysis",
        "operational": False,
        "planned_integration": "Cross-recipient fan-in/fan-out graph inspection.",
    },
    {
        "id": "complaint_drafting",
        "name": "Cybercrime Complaint Drafting Assistant",
        "operational": False,
        "planned_integration": "Structured draft generation for user review before manual submission on cybercrime.gov.in / 1930.",
    },
    {
        "id": "gemini_ai_assistant",
        "name": "Google Gemini Multilingual Safety Assistant",
        "operational": False,
        "planned_integration": "Postponed phase; will wrap SafetyAssistantService behind a provider flag while keeping V3 ML scores authoritative.",
    },
    {
        "id": "authorized_payment_rails",
        "name": "Authorised Bank / UPI Provider Integration",
        "operational": False,
        "planned_integration": "Requires formal TSP/PSP licensing and NPCI-compliant partner APIs.",
    },
]
