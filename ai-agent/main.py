"""
PermitFlow AI Agent Microservice — FastAPI entry point.

Endpoints:
  POST /classify  — classify a permit from free-text description
  POST /intake    — run full LangGraph pipeline (classify + doc check + API update)
  GET  /health    — liveness probe

Run with:
  uvicorn main:app --reload
"""

from __future__ import annotations

import logging
import os
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Load .env before importing agent modules (so env vars are available at import time)
load_dotenv()

from agent.graph import (  # noqa: E402
    REQUIRED_DOCUMENTS,
    PermitState,
    _keyword_classify,
    _get_llm,
    permit_graph,
)

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------

LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()
logging.basicConfig(
    level=getattr(logging, LOG_LEVEL, logging.INFO),
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger("permitflow.api")

# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------

app = FastAPI(
    title="PermitFlow AI Agent",
    description=(
        "AI-powered intake assistant for municipal permit/licensing workflows. "
        "Classifies permit types and checks document completeness using LangGraph + GPT-4o-mini."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS — allow all origins in development; tighten for production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Request / Response schemas
# ---------------------------------------------------------------------------


class ClassifyRequest(BaseModel):
    text: str = Field(
        ...,
        min_length=10,
        description="Free-text description of the work requiring a permit.",
        examples=["I want to build a 400 sq ft deck attached to my house."],
    )


class ClassifyResponse(BaseModel):
    permit_type: str = Field(..., description="Classified permit type.")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Classification confidence (0–1).")
    reasoning: str = Field(..., description="Brief explanation of the classification.")
    mode: str = Field(..., description="'llm' or 'keyword' — indicates which classifier was used.")


class IntakeRequest(BaseModel):
    permit_id: Optional[int] = Field(
        default=None,
        description="Existing permit ID to update. Omit or pass null to create a new permit.",
    )
    applicant_name: str = Field(
        ...,
        min_length=2,
        description="Full name of the permit applicant.",
        examples=["Jane Smith"],
    )
    description: str = Field(
        ...,
        min_length=10,
        description="Description of the work requiring a permit.",
        examples=["We want to install a new sprinkler system in our 10,000 sq ft warehouse."],
    )
    documents_provided: list[str] = Field(
        default_factory=list,
        description="List of document names already submitted by the applicant.",
        examples=[["Site Plan", "Architectural Drawings"]],
    )


class IntakeResponse(BaseModel):
    permit_type: str
    status: str
    missing_documents: list[str]
    message: str
    permit_id: Optional[int]
    confidence: float
    reasoning: str
    is_complete: bool
    error: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    version: str
    llm_available: bool
    supported_permit_types: list[str]


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@app.get(
    "/health",
    response_model=HealthResponse,
    summary="Liveness / readiness probe",
    tags=["Monitoring"],
)
async def health() -> HealthResponse:
    """Returns service health status and configuration summary."""
    llm_available = _get_llm() is not None
    return HealthResponse(
        status="healthy",
        version="1.0.0",
        llm_available=llm_available,
        supported_permit_types=list(REQUIRED_DOCUMENTS.keys()),
    )


@app.post(
    "/classify",
    response_model=ClassifyResponse,
    summary="Classify a permit from a text description",
    tags=["Classification"],
    status_code=status.HTTP_200_OK,
)
async def classify(request: ClassifyRequest) -> ClassifyResponse:
    """
    Classify a permit type from a free-text description.

    Uses GPT-4o-mini when OPENAI_API_KEY is configured, otherwise falls back
    to a keyword-based classifier for demo/testing purposes.
    """
    logger.info("POST /classify | text=%.80s…", request.text)

    llm = _get_llm()

    if llm is not None:
        # Run just the classify_permit node via the graph with a minimal state
        try:
            initial_state: PermitState = {
                "description": request.text,
                "applicant_name": "",
                "permit_id": None,
                "documents_provided": [],
                "permit_type": None,
                "confidence": None,
                "reasoning": None,
                "missing_documents": [],
                "is_complete": False,
                "api_permit_id": None,
                "message": None,
                "error": None,
            }
            # Import the node directly to avoid running the full graph
            from agent.graph import classify_permit  # noqa: PLC0415

            result = await classify_permit(initial_state)
            return ClassifyResponse(
                permit_type=result["permit_type"],
                confidence=result["confidence"],
                reasoning=result["reasoning"],
                mode="llm",
            )
        except Exception as exc:
            logger.error("LLM classification failed in /classify endpoint: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Classification failed: {exc}",
            ) from exc
    else:
        # Keyword fallback
        permit_type, confidence, reasoning = _keyword_classify(request.text)
        return ClassifyResponse(
            permit_type=permit_type,
            confidence=confidence,
            reasoning=reasoning,
            mode="keyword",
        )


@app.post(
    "/intake",
    response_model=IntakeResponse,
    summary="Run the full AI permit intake pipeline",
    tags=["Intake"],
    status_code=status.HTTP_200_OK,
)
async def intake(request: IntakeRequest) -> IntakeResponse:
    """
    Run the complete LangGraph intake pipeline:
      1. Classify permit type (LLM or keyword fallback)
      2. Check document completeness against required checklist
      3. Create or update the permit record via the C# API
      4. Generate a human-readable summary message for the applicant

    Returns a comprehensive intake result including status, missing documents,
    and a friendly message for the applicant.
    """
    logger.info(
        "POST /intake | applicant=%s permit_id=%s description=%.80s…",
        request.applicant_name,
        request.permit_id,
        request.description,
    )

    initial_state: PermitState = {
        "description": request.description,
        "applicant_name": request.applicant_name,
        "permit_id": request.permit_id,
        "documents_provided": request.documents_provided,
        "permit_type": None,
        "confidence": None,
        "reasoning": None,
        "missing_documents": [],
        "is_complete": False,
        "api_permit_id": None,
        "message": None,
        "error": None,
    }

    try:
        final_state: PermitState = await permit_graph.ainvoke(initial_state)  # type: ignore[assignment]
    except Exception as exc:
        logger.exception("LangGraph pipeline error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Intake pipeline failed: {exc}",
        ) from exc

    is_complete: bool = final_state.get("is_complete", False)
    determined_status = "UnderReview" if is_complete else "DocumentsMissing"

    return IntakeResponse(
        permit_type=final_state.get("permit_type") or "Unknown",
        status=determined_status,
        missing_documents=final_state.get("missing_documents") or [],
        message=final_state.get("message") or "",
        permit_id=final_state.get("api_permit_id"),
        confidence=final_state.get("confidence") or 0.0,
        reasoning=final_state.get("reasoning") or "",
        is_complete=is_complete,
        error=final_state.get("error"),
    )
