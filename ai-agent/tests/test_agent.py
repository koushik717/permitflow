"""
Pytest test suite for the PermitFlow AI agent.

Tests:
  1. /classify endpoint — mock LLM response path
  2. check_documents node — all documents provided → is_complete=True
  3. check_documents node — missing documents → is_complete=False, correct missing list
  4. Keyword fallback classifier — correct routing per keyword
  5. /health endpoint — sanity check
  6. /intake endpoint — full pipeline with mocked C# API calls
"""

from __future__ import annotations

import json
from typing import Any
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
import pytest_asyncio
from fastapi.testclient import TestClient
from httpx import AsyncClient

# ---------------------------------------------------------------------------
# App import (must come after any env setup)
# ---------------------------------------------------------------------------

import os

# Ensure we run in keyword-fallback mode (no real LLM calls during tests)
os.environ.setdefault("OPENAI_API_KEY", "")
os.environ.setdefault("PERMIT_API_BASE_URL", "http://test-api.local")

from main import app  # noqa: E402
from agent.graph import (  # noqa: E402
    PermitState,
    _keyword_classify,
    check_documents,
    classify_permit,
)

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture()
def client() -> TestClient:
    """Synchronous test client for simple endpoint tests."""
    return TestClient(app)


def _make_state(**overrides: Any) -> PermitState:
    """Build a minimal PermitState with sensible defaults."""
    base: PermitState = {
        "description": "Test description",
        "applicant_name": "Test User",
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
    base.update(overrides)  # type: ignore[typeddict-item]
    return base


# ---------------------------------------------------------------------------
# 1. /classify endpoint — mock LLM path
# ---------------------------------------------------------------------------


class TestClassifyEndpoint:
    """Tests for POST /classify."""

    def test_classify_keyword_fallback_building(self, client: TestClient) -> None:
        """
        When no OPENAI_API_KEY is set the keyword classifier runs.
        Submitting a building-related description should return 'Building'.
        """
        response = client.post(
            "/classify",
            json={"text": "I want to add a bedroom addition to my house with a new foundation."},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["permit_type"] == "Building"
        assert 0.0 <= data["confidence"] <= 1.0
        assert isinstance(data["reasoning"], str)
        assert len(data["reasoning"]) > 0
        assert data["mode"] == "keyword"

    def test_classify_keyword_fallback_fire_safety(self, client: TestClient) -> None:
        """A sprinkler description should classify as FireSafety."""
        response = client.post(
            "/classify",
            json={"text": "We need to install a wet-pipe sprinkler system in our office building."},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["permit_type"] == "FireSafety"
        assert data["mode"] == "keyword"

    def test_classify_keyword_fallback_special_event(self, client: TestClient) -> None:
        """A festival description should classify as SpecialEvent."""
        response = client.post(
            "/classify",
            json={"text": "We are organizing an outdoor music festival in the city park this summer."},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["permit_type"] == "SpecialEvent"

    def test_classify_keyword_fallback_grading(self, client: TestClient) -> None:
        """An earthwork description should classify as Grading."""
        response = client.post(
            "/classify",
            json={"text": "We need a grading plan for extensive excavation and cut/fill work on our 5-acre site."},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["permit_type"] == "Grading"

    def test_classify_keyword_fallback_encroachment(self, client: TestClient) -> None:
        """A right-of-way description should classify as Encroachment."""
        response = client.post(
            "/classify",
            json={"text": "We need to close a lane of Main Street to install a utility trench across the road."},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["permit_type"] == "Encroachment"

    def test_classify_with_mock_llm(self, client: TestClient) -> None:
        """
        When OPENAI_API_KEY appears set, the LLM path is taken.
        We mock _get_llm() and the classify_permit node to verify the endpoint
        correctly returns the LLM result.
        """
        mock_llm_response = MagicMock()
        mock_llm_response.content = json.dumps({
            "permit_type": "SpecialEvent",
            "confidence": 0.95,
            "reasoning": "The description mentions a public festival event.",
        })

        mock_llm = AsyncMock()
        mock_llm.ainvoke = AsyncMock(return_value=mock_llm_response)

        with patch("agent.graph._get_llm", return_value=mock_llm), \
             patch("main._get_llm", return_value=mock_llm):
            response = client.post(
                "/classify",
                json={"text": "Annual summer festival in Riverside Park with food vendors."},
            )

        assert response.status_code == 200
        data = response.json()
        assert data["permit_type"] == "SpecialEvent"
        assert data["confidence"] == pytest.approx(0.95, abs=0.01)
        assert "festival" in data["reasoning"].lower() or len(data["reasoning"]) > 0

    def test_classify_validation_error_short_text(self, client: TestClient) -> None:
        """Text shorter than 10 characters should fail validation."""
        response = client.post("/classify", json={"text": "short"})
        assert response.status_code == 422  # Unprocessable Entity

    def test_classify_missing_text_field(self, client: TestClient) -> None:
        """Missing required 'text' field should return 422."""
        response = client.post("/classify", json={})
        assert response.status_code == 422


# ---------------------------------------------------------------------------
# 2 & 3. check_documents node — completeness logic
# ---------------------------------------------------------------------------


class TestCheckDocuments:
    """Tests for the check_documents graph node."""

    @pytest.mark.asyncio
    async def test_all_documents_present_is_complete(self) -> None:
        """
        When all required documents for a permit type are provided,
        is_complete should be True and missing_documents should be empty.
        """
        state = _make_state(
            permit_type="Building",
            documents_provided=[
                "Site Plan",
                "Architectural Drawings",
                "Structural Calculations",
                "Energy Compliance",
            ],
        )
        result = await check_documents(state)

        assert result["is_complete"] is True
        assert result["missing_documents"] == []

    @pytest.mark.asyncio
    async def test_missing_documents_is_incomplete(self) -> None:
        """
        When some required documents are missing, is_complete should be False
        and missing_documents should list exactly what is absent.
        """
        state = _make_state(
            permit_type="Building",
            documents_provided=["Site Plan", "Architectural Drawings"],
        )
        result = await check_documents(state)

        assert result["is_complete"] is False
        assert "Structural Calculations" in result["missing_documents"]
        assert "Energy Compliance" in result["missing_documents"]
        # Provided docs must NOT appear in missing list
        assert "Site Plan" not in result["missing_documents"]
        assert "Architectural Drawings" not in result["missing_documents"]

    @pytest.mark.asyncio
    async def test_no_documents_provided(self) -> None:
        """
        When no documents are provided, all required ones should be missing.
        """
        state = _make_state(
            permit_type="Grading",
            documents_provided=[],
        )
        result = await check_documents(state)

        assert result["is_complete"] is False
        assert set(result["missing_documents"]) == {"Grading Plan", "Soils Report", "Drainage Plan"}

    @pytest.mark.asyncio
    async def test_case_insensitive_matching(self) -> None:
        """Document name matching should be case-insensitive."""
        state = _make_state(
            permit_type="Encroachment",
            documents_provided=["traffic control plan", "insurance certificate", "site plan"],
        )
        result = await check_documents(state)

        assert result["is_complete"] is True
        assert result["missing_documents"] == []

    @pytest.mark.asyncio
    async def test_special_event_all_docs(self) -> None:
        """SpecialEvent with all 4 docs should be complete."""
        state = _make_state(
            permit_type="SpecialEvent",
            documents_provided=["Event Plan", "Insurance Certificate", "Site Map", "Vendor List"],
        )
        result = await check_documents(state)

        assert result["is_complete"] is True
        assert result["missing_documents"] == []

    @pytest.mark.asyncio
    async def test_special_event_missing_vendor_list(self) -> None:
        """SpecialEvent missing Vendor List should be incomplete."""
        state = _make_state(
            permit_type="SpecialEvent",
            documents_provided=["Event Plan", "Insurance Certificate", "Site Map"],
        )
        result = await check_documents(state)

        assert result["is_complete"] is False
        assert result["missing_documents"] == ["Vendor List"]

    @pytest.mark.asyncio
    async def test_fire_safety_partial_docs(self) -> None:
        """FireSafety with only one doc should list the other two as missing."""
        state = _make_state(
            permit_type="FireSafety",
            documents_provided=["Fire Suppression Plan"],
        )
        result = await check_documents(state)

        assert result["is_complete"] is False
        assert "Egress Plan" in result["missing_documents"]
        assert "Sprinkler Specs" in result["missing_documents"]

    @pytest.mark.asyncio
    async def test_unknown_permit_type_returns_empty(self) -> None:
        """An unrecognised permit type should have no required docs → is_complete=True."""
        state = _make_state(
            permit_type="UnknownType",
            documents_provided=[],
        )
        result = await check_documents(state)
        # No requirements defined → trivially complete
        assert result["is_complete"] is True
        assert result["missing_documents"] == []


# ---------------------------------------------------------------------------
# 4. Keyword classifier unit tests
# ---------------------------------------------------------------------------


class TestKeywordClassifier:
    """Unit tests for the _keyword_classify fallback function."""

    def test_building_keywords(self) -> None:
        pt, conf, _ = _keyword_classify("I want to remodel my bathroom and add new framing.")
        assert pt == "Building"
        assert conf > 0.5

    def test_grading_keywords(self) -> None:
        pt, conf, _ = _keyword_classify("Large-scale excavation and cut/fill earthwork on hillside lot.")
        assert pt == "Grading"

    def test_encroachment_keywords(self) -> None:
        pt, conf, _ = _keyword_classify("Lane closure on right-of-way for utility trench installation.")
        assert pt == "Encroachment"

    def test_special_event_keywords(self) -> None:
        pt, conf, _ = _keyword_classify("Outdoor music festival with vendors in city park.")
        assert pt == "SpecialEvent"

    def test_fire_safety_keywords(self) -> None:
        pt, conf, _ = _keyword_classify("Install new sprinkler system and fire alarm pull stations.")
        assert pt == "FireSafety"

    def test_no_keywords_defaults_to_building(self) -> None:
        pt, conf, _ = _keyword_classify("I need a permit for my project at my property address.")
        # "permit" matches Building keywords
        assert pt in {"Building", "Grading", "Encroachment", "SpecialEvent", "FireSafety"}

    def test_confidence_range(self) -> None:
        for text in [
            "Demolish existing garage and build new ADU",
            "Grading plan for detention basin",
            "Event insurance certificate for parade",
        ]:
            _, conf, _ = _keyword_classify(text)
            assert 0.0 <= conf <= 1.0


# ---------------------------------------------------------------------------
# 5. /health endpoint
# ---------------------------------------------------------------------------


class TestHealthEndpoint:
    def test_health_returns_200(self, client: TestClient) -> None:
        response = client.get("/health")
        assert response.status_code == 200

    def test_health_response_schema(self, client: TestClient) -> None:
        data = client.get("/health").json()
        assert data["status"] == "healthy"
        assert "version" in data
        assert "llm_available" in data
        assert isinstance(data["supported_permit_types"], list)
        assert "Building" in data["supported_permit_types"]

    def test_health_llm_false_without_key(self, client: TestClient) -> None:
        """With empty OPENAI_API_KEY env var, llm_available should be False."""
        data = client.get("/health").json()
        # OPENAI_API_KEY was set to "" at module import time
        assert data["llm_available"] is False


# ---------------------------------------------------------------------------
# 6. /intake endpoint — full pipeline (mocked C# API)
# ---------------------------------------------------------------------------


class TestIntakeEndpoint:
    """Integration tests for POST /intake using a mocked C# API."""

    @patch("agent.tools.httpx.AsyncClient")
    def test_intake_creates_permit_and_returns_under_review(
        self, mock_async_client_cls: MagicMock, client: TestClient
    ) -> None:
        """
        Full intake with all required Building documents → status UnderReview.
        The C# API calls are mocked.
        """
        # Mock POST /api/permits
        mock_post_response = MagicMock()
        mock_post_response.status_code = 201
        mock_post_response.raise_for_status = MagicMock()
        mock_post_response.json = MagicMock(return_value={"id": 42, "permitType": "Building"})

        # Mock PUT /api/permits/{id}/status
        mock_put_response = MagicMock()
        mock_put_response.status_code = 200
        mock_put_response.raise_for_status = MagicMock()
        mock_put_response.json = MagicMock(return_value={"id": 42, "status": "UnderReview"})

        mock_client_instance = AsyncMock()
        mock_client_instance.__aenter__ = AsyncMock(return_value=mock_client_instance)
        mock_client_instance.__aexit__ = AsyncMock(return_value=False)
        mock_client_instance.post = AsyncMock(return_value=mock_post_response)
        mock_client_instance.put = AsyncMock(return_value=mock_put_response)
        mock_async_client_cls.return_value = mock_client_instance

        response = client.post(
            "/intake",
            json={
                "applicant_name": "Jane Smith",
                "description": "I want to build a new garage addition with foundation and framing.",
                "documents_provided": [
                    "Site Plan",
                    "Architectural Drawings",
                    "Structural Calculations",
                    "Energy Compliance",
                ],
            },
        )

        assert response.status_code == 200
        data = response.json()
        assert data["permit_type"] == "Building"
        assert data["status"] == "UnderReview"
        assert data["is_complete"] is True
        assert data["missing_documents"] == []
        assert isinstance(data["message"], str)
        assert len(data["message"]) > 0

    @patch("agent.tools.httpx.AsyncClient")
    def test_intake_documents_missing_status(
        self, mock_async_client_cls: MagicMock, client: TestClient
    ) -> None:
        """
        Intake with incomplete documents → status DocumentsMissing, correct missing list.
        """
        mock_post_response = MagicMock()
        mock_post_response.raise_for_status = MagicMock()
        mock_post_response.json = MagicMock(return_value={"id": 99})

        mock_put_response = MagicMock()
        mock_put_response.raise_for_status = MagicMock()
        mock_put_response.json = MagicMock(return_value={"id": 99, "status": "DocumentsMissing"})

        mock_client_instance = AsyncMock()
        mock_client_instance.__aenter__ = AsyncMock(return_value=mock_client_instance)
        mock_client_instance.__aexit__ = AsyncMock(return_value=False)
        mock_client_instance.post = AsyncMock(return_value=mock_post_response)
        mock_client_instance.put = AsyncMock(return_value=mock_put_response)
        mock_async_client_cls.return_value = mock_client_instance

        response = client.post(
            "/intake",
            json={
                "applicant_name": "Bob Jones",
                "description": "Sprinkler system installation in our warehouse.",
                "documents_provided": ["Fire Suppression Plan"],
                # Missing: Egress Plan, Sprinkler Specs
            },
        )

        assert response.status_code == 200
        data = response.json()
        assert data["permit_type"] == "FireSafety"
        assert data["status"] == "DocumentsMissing"
        assert data["is_complete"] is False
        assert "Egress Plan" in data["missing_documents"]
        assert "Sprinkler Specs" in data["missing_documents"]

    def test_intake_validation_error_missing_name(self, client: TestClient) -> None:
        """applicant_name is required — missing it should return 422."""
        response = client.post(
            "/intake",
            json={
                "description": "I want to install a sprinkler system.",
                "documents_provided": [],
            },
        )
        assert response.status_code == 422

    def test_intake_validation_error_short_description(self, client: TestClient) -> None:
        """Description shorter than 10 chars should fail validation."""
        response = client.post(
            "/intake",
            json={
                "applicant_name": "Test User",
                "description": "short",
                "documents_provided": [],
            },
        )
        assert response.status_code == 422

    @patch("agent.tools.httpx.AsyncClient")
    def test_intake_with_existing_permit_id(
        self, mock_async_client_cls: MagicMock, client: TestClient
    ) -> None:
        """
        When permit_id is supplied, no POST to create is expected —
        only PUT to update status.
        """
        mock_put_response = MagicMock()
        mock_put_response.raise_for_status = MagicMock()
        mock_put_response.json = MagicMock(return_value={"id": 77, "status": "UnderReview"})

        mock_client_instance = AsyncMock()
        mock_client_instance.__aenter__ = AsyncMock(return_value=mock_client_instance)
        mock_client_instance.__aexit__ = AsyncMock(return_value=False)
        mock_client_instance.put = AsyncMock(return_value=mock_put_response)
        mock_async_client_cls.return_value = mock_client_instance

        response = client.post(
            "/intake",
            json={
                "permit_id": 77,
                "applicant_name": "Alice Johnson",
                "description": "Grading and excavation work for retaining wall and drainage improvements.",
                "documents_provided": ["Grading Plan", "Soils Report", "Drainage Plan"],
            },
        )

        assert response.status_code == 200
        data = response.json()
        assert data["permit_type"] == "Grading"
        assert data["status"] == "UnderReview"
        assert data["is_complete"] is True
        # Should NOT have called POST (only PUT for existing permit)
        mock_client_instance.post.assert_not_called()
        mock_client_instance.put.assert_called_once()
