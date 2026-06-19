"""
LangGraph StateGraph for the PermitFlow AI intake pipeline.

Graph topology:
  START → classify_permit → check_documents → create_or_update_permit
        → generate_response → END

Fallback mode: if OPENAI_API_KEY is not set, keyword-based classification
is used so the service is fully functional for demos without an API key.
"""

from __future__ import annotations

import json
import logging
import os
import re
from typing import Any, Optional

import httpx
from langchain_core.messages import HumanMessage, SystemMessage
from langgraph.graph import END, START, StateGraph
from typing_extensions import TypedDict

from agent.prompts import (
    CLASSIFICATION_HUMAN_TEMPLATE,
    CLASSIFICATION_SYSTEM_PROMPT,
    RESPONSE_GENERATION_HUMAN_TEMPLATE,
    RESPONSE_GENERATION_SYSTEM_PROMPT,
)
from agent.tools import create_permit, update_permit_status

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Permit document checklists
# ---------------------------------------------------------------------------

REQUIRED_DOCUMENTS: dict[str, list[str]] = {
    "Building": [
        "Site Plan",
        "Architectural Drawings",
        "Structural Calculations",
        "Energy Compliance",
    ],
    "Grading": [
        "Grading Plan",
        "Soils Report",
        "Drainage Plan",
    ],
    "Encroachment": [
        "Traffic Control Plan",
        "Insurance Certificate",
        "Site Plan",
    ],
    "SpecialEvent": [
        "Event Plan",
        "Insurance Certificate",
        "Site Map",
        "Vendor List",
    ],
    "FireSafety": [
        "Fire Suppression Plan",
        "Egress Plan",
        "Sprinkler Specs",
    ],
}

VALID_PERMIT_TYPES = set(REQUIRED_DOCUMENTS.keys())

# ---------------------------------------------------------------------------
# State schema
# ---------------------------------------------------------------------------


class PermitState(TypedDict):
    description: str
    applicant_name: str
    permit_id: Optional[int]
    documents_provided: list[str]
    permit_type: Optional[str]
    confidence: Optional[float]
    reasoning: Optional[str]
    missing_documents: list[str]
    is_complete: bool
    api_permit_id: Optional[int]
    message: Optional[str]
    error: Optional[str]


# ---------------------------------------------------------------------------
# Keyword-based fallback classifier (no API key required)
# ---------------------------------------------------------------------------

_KEYWORD_MAP: list[tuple[str, list[str]]] = [
    (
        "FireSafety",
        [
            "sprinkler", "fire suppression", "fire alarm", "egress",
            "suppression hood", "hazardous material", "fire safety",
            "smoke detector", "pull station", "fire protection",
        ],
    ),
    (
        "SpecialEvent",
        [
            "festival", "concert", "parade", "block party", "farmers market",
            "race", "marathon", "outdoor event", "public gathering", "movie shoot",
            "special event", "vendor", "temporary event",
        ],
    ),
    (
        "Encroachment",
        [
            "right-of-way", "right of way", "street closure", "lane closure",
            "driveway apron", "curb cut", "sidewalk", "utility trench",
            "encroachment", "scaffolding", "crane over", "public road",
            "pavement", "road closure",
        ],
    ),
    (
        "Grading",
        [
            "grading", "excavation", "earthwork", "cut and fill", "cut/fill",
            "soils report", "drainage plan", "retaining wall", "slope",
            "fill", "grading plan", "detention basin", "land development",
        ],
    ),
    (
        "Building",
        [
            "construction", "addition", "remodel", "renovation", "building",
            "structural", "demolition", "tenant improvement", "roofing",
            "foundation", "framing", "adu", "accessory dwelling", "garage",
            "bedroom", "bathroom", "window", "door", "permit",
        ],
    ),
]


def _keyword_classify(description: str) -> tuple[str, float, str]:
    """
    Classify a permit description using keyword matching.

    Returns (permit_type, confidence, reasoning).
    Used as a fallback when no OPENAI_API_KEY is configured.
    """
    lower = description.lower()
    scores: dict[str, int] = {}

    for permit_type, keywords in _KEYWORD_MAP:
        count = sum(1 for kw in keywords if kw in lower)
        scores[permit_type] = count

    best_type = max(scores, key=lambda t: scores[t])
    best_score = scores[best_type]
    total_keywords = sum(len(kws) for _, kws in _KEYWORD_MAP)

    if best_score == 0:
        # Default to Building if nothing matched
        return (
            "Building",
            0.40,
            "No strong keyword signals found; defaulting to Building permit as the most common type.",
        )

    # Normalise to a rough confidence — capped at 0.88 to signal it's heuristic
    confidence = min(0.50 + (best_score * 0.08), 0.88)
    matched_kws = [kw for kw in dict(_KEYWORD_MAP)[best_type] if kw in lower]
    reasoning = (
        f"Keyword-based classification (no LLM). "
        f"Matched {best_score} signal(s) for {best_type}: {matched_kws[:4]}."
    )
    return best_type, round(confidence, 2), reasoning


# ---------------------------------------------------------------------------
# LLM helper
# ---------------------------------------------------------------------------


def _get_llm() -> Any | None:
    """
    Return a ChatOpenAI instance if OPENAI_API_KEY is set, else None.
    """
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key or api_key in ("your-key-here", "your-openai-api-key-here"):
        logger.warning(
            "OPENAI_API_KEY not configured — using keyword fallback classifier."
        )
        return None

    try:
        from langchain_openai import ChatOpenAI  # noqa: PLC0415

        model_name = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
        return ChatOpenAI(
            model=model_name,
            temperature=0.0,  # Deterministic classification
            api_key=api_key,
        )
    except Exception as exc:  # pragma: no cover
        logger.error("Failed to initialise ChatOpenAI: %s", exc)
        return None


# ---------------------------------------------------------------------------
# Graph nodes
# ---------------------------------------------------------------------------


async def classify_permit(state: PermitState) -> dict[str, Any]:
    """
    Node 1 — Classify the permit type from the applicant's description.

    Tries the OpenAI LLM first; falls back to keyword matching if unavailable.
    """
    description = state["description"]
    logger.info("classify_permit | description=%.120s…", description)

    llm = _get_llm()

    if llm is not None:
        # ---------- LLM path ----------
        messages = [
            SystemMessage(content=CLASSIFICATION_SYSTEM_PROMPT),
            HumanMessage(
                content=CLASSIFICATION_HUMAN_TEMPLATE.format(
                    description=description
                )
            ),
        ]
        try:
            response = await llm.ainvoke(messages)
            raw = response.content.strip()

            # Strip markdown code fences if the model wrapped the JSON
            raw = re.sub(r"^```(?:json)?\s*", "", raw)
            raw = re.sub(r"\s*```$", "", raw)

            parsed: dict[str, Any] = json.loads(raw)
            permit_type: str = parsed.get("permit_type", "Building")
            confidence: float = float(parsed.get("confidence", 0.5))
            reasoning: str = parsed.get("reasoning", "")

            # Safety guard — map unknown types to Building
            if permit_type not in VALID_PERMIT_TYPES:
                logger.warning(
                    "LLM returned unknown permit_type '%s'; defaulting to Building.",
                    permit_type,
                )
                permit_type = "Building"
                confidence = max(0.0, confidence - 0.2)

            logger.info(
                "LLM classification: type=%s confidence=%.2f", permit_type, confidence
            )
            return {
                "permit_type": permit_type,
                "confidence": round(confidence, 4),
                "reasoning": reasoning,
                "error": None,
            }

        except json.JSONDecodeError as exc:
            logger.error("Failed to parse LLM JSON response: %s | raw=%s", exc, raw)
            # Fall through to keyword fallback
        except Exception as exc:
            logger.error("LLM call failed: %s — falling back to keyword classifier.", exc)

    # ---------- Keyword fallback ----------
    permit_type, confidence, reasoning = _keyword_classify(description)
    logger.info(
        "Keyword classification: type=%s confidence=%.2f", permit_type, confidence
    )
    return {
        "permit_type": permit_type,
        "confidence": confidence,
        "reasoning": reasoning,
        "error": None,
    }


async def check_documents(state: PermitState) -> dict[str, Any]:
    """
    Node 2 — Compare submitted documents against the required checklist.

    Uses case-insensitive, whitespace-normalised matching so that minor
    formatting differences don't cause false negatives.
    """
    permit_type: str = state.get("permit_type") or "Building"
    documents_provided: list[str] = state.get("documents_provided") or []

    required: list[str] = REQUIRED_DOCUMENTS.get(permit_type, [])

    # Normalise for comparison
    def _normalise(s: str) -> str:
        return re.sub(r"\s+", " ", s.strip().lower())

    provided_normalised = {_normalise(d) for d in documents_provided}
    missing: list[str] = [
        req for req in required if _normalise(req) not in provided_normalised
    ]
    is_complete = len(missing) == 0

    logger.info(
        "check_documents | permit_type=%s required=%s missing=%s is_complete=%s",
        permit_type,
        required,
        missing,
        is_complete,
    )
    return {
        "missing_documents": missing,
        "is_complete": is_complete,
    }


async def create_or_update_permit(state: PermitState) -> dict[str, Any]:
    """
    Node 3 — Persist the permit to the C# API.

    • If permit_id is None → POST /api/permits to create a new record.
    • Then → PUT /api/permits/{id}/status to set status based on completeness.
    """
    permit_id: Optional[int] = state.get("permit_id")
    permit_type: str = state.get("permit_type") or "Building"
    is_complete: bool = state.get("is_complete", False)
    missing_documents: list[str] = state.get("missing_documents") or []
    applicant_name: str = state.get("applicant_name", "Unknown Applicant")
    description: str = state.get("description", "")
    reasoning: str = state.get("reasoning") or ""

    target_status = "UnderReview" if is_complete else "DocumentsMissing"
    api_permit_id: Optional[int] = permit_id

    try:
        if permit_id is None:
            # Create a new permit record
            created = await create_permit(
                applicant_name=applicant_name,
                permit_type=permit_type,
                description=description,
            )
            # Support both camelCase and snake_case from the API
            api_permit_id = created.get("id") or created.get("permitId") or created.get("permit_id")
            if api_permit_id is not None:
                api_permit_id = int(api_permit_id)
            logger.info("New permit created with API ID: %s", api_permit_id)

        # Update status
        notes = (
            f"AI Classification: {permit_type} (confidence={state.get('confidence', 0):.0%}). "
            f"Reasoning: {reasoning}. "
        )
        if missing_documents:
            notes += f"Missing documents: {', '.join(missing_documents)}."

        if api_permit_id is not None:
            await update_permit_status(
                permit_id=api_permit_id,
                status=target_status,
                notes=notes,
            )
            logger.info(
                "Permit %s status set to %s", api_permit_id, target_status
            )
        else:
            logger.warning(
                "Could not determine permit ID from API response; status not updated."
            )

        return {
            "api_permit_id": api_permit_id,
            "error": None,
        }

    except httpx.HTTPStatusError as exc:
        msg = f"C# API HTTP error {exc.response.status_code}: {exc.response.text}"
        logger.error("create_or_update_permit | %s", msg)
        return {"api_permit_id": api_permit_id, "error": msg}

    except httpx.RequestError as exc:
        msg = f"C# API connection error: {exc}"
        logger.error("create_or_update_permit | %s", msg)
        return {"api_permit_id": api_permit_id, "error": msg}

    except Exception as exc:
        msg = f"Unexpected error calling C# API: {exc}"
        logger.error("create_or_update_permit | %s", msg)
        return {"api_permit_id": api_permit_id, "error": msg}


async def generate_response(state: PermitState) -> dict[str, Any]:
    """
    Node 4 — Generate a friendly human-readable summary for the applicant.

    Falls back to a template-based message if the LLM is unavailable.
    """
    permit_type: str = state.get("permit_type") or "Building"
    confidence: float = state.get("confidence") or 0.0
    is_complete: bool = state.get("is_complete", False)
    missing_documents: list[str] = state.get("missing_documents") or []
    api_permit_id: Optional[int] = state.get("api_permit_id")
    applicant_name: str = state.get("applicant_name", "Applicant")
    documents_provided: list[str] = state.get("documents_provided") or []
    status = "UnderReview" if is_complete else "DocumentsMissing"

    llm = _get_llm()

    if llm is not None:
        try:
            messages = [
                SystemMessage(content=RESPONSE_GENERATION_SYSTEM_PROMPT),
                HumanMessage(
                    content=RESPONSE_GENERATION_HUMAN_TEMPLATE.format(
                        applicant_name=applicant_name,
                        permit_type=permit_type,
                        confidence=confidence,
                        documents_provided=documents_provided or ["(none)"],
                        missing_documents=missing_documents or ["(none — all documents received)"],
                        status=status,
                        permit_id=api_permit_id or "pending assignment",
                    )
                ),
            ]
            response = await llm.ainvoke(messages)
            message = response.content.strip()
            logger.info("LLM generated applicant message.")
            return {"message": message}
        except Exception as exc:
            logger.error("generate_response LLM call failed: %s", exc)
            # Fall through to template

    # ---------- Template fallback ----------
    permit_id_str = f"#{api_permit_id}" if api_permit_id else "(ID pending)"
    if is_complete:
        message = (
            f"Hello {applicant_name}, thank you for your {permit_type} permit application "
            f"{permit_id_str}. We have received all required documents and your application "
            f"is now Under Review. Our staff will contact you with the next steps."
        )
    else:
        missing_str = ", ".join(f'"{d}"' for d in missing_documents)
        message = (
            f"Hello {applicant_name}, thank you for starting your {permit_type} permit application "
            f"{permit_id_str}. To proceed, please submit the following missing document(s): "
            f"{missing_str}. Once received, your application will move to Under Review."
        )

    logger.info("Template-based applicant message generated.")
    return {"message": message}


# ---------------------------------------------------------------------------
# Graph assembly
# ---------------------------------------------------------------------------


def build_graph() -> StateGraph:
    """Assemble and compile the PermitFlow LangGraph StateGraph."""
    builder = StateGraph(PermitState)

    builder.add_node("classify_permit", classify_permit)
    builder.add_node("check_documents", check_documents)
    builder.add_node("create_or_update_permit", create_or_update_permit)
    builder.add_node("generate_response", generate_response)

    builder.add_edge(START, "classify_permit")
    builder.add_edge("classify_permit", "check_documents")
    builder.add_edge("check_documents", "create_or_update_permit")
    builder.add_edge("create_or_update_permit", "generate_response")
    builder.add_edge("generate_response", END)

    return builder.compile()


# Singleton compiled graph — imported by main.py
permit_graph = build_graph()
