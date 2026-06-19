"""
Async HTTP helper functions for communicating with the PermitFlow C# backend API.

These are plain async functions (not LangGraph tools) used by graph nodes.
"""

import os
import logging
from typing import Any

import httpx

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

def get_permit_api_base() -> str:
    """Return the base URL for the C# Permit API, defaulting to localhost:5000."""
    return os.getenv("PERMIT_API_BASE_URL", "http://localhost:5000").rstrip("/")


# ---------------------------------------------------------------------------
# API helpers
# ---------------------------------------------------------------------------

async def create_permit(
    applicant_name: str,
    permit_type: str,
    description: str,
) -> dict[str, Any]:
    """
    POST /api/permits to create a new permit record.

    Returns the response JSON from the C# API (expected to include at minimum
    an ``id`` field for the newly-created permit).

    Raises:
        httpx.HTTPStatusError: if the API returns a 4xx/5xx response.
        httpx.RequestError: on network-level failures.
    """
    base = get_permit_api_base()
    url = f"{base}/api/permits"
    payload: dict[str, Any] = {
        "applicantName": applicant_name,
        "permitType": permit_type,
        "description": description,
        "status": "Pending",
    }

    logger.info("Creating permit via API: POST %s | payload=%s", url, payload)

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(url, json=payload)
        response.raise_for_status()
        data: dict[str, Any] = response.json()
        logger.info("Permit created successfully: %s", data)
        return data


async def update_permit_status(
    permit_id: int,
    status: str,
    notes: str = "",
) -> dict[str, Any]:
    """
    PUT /api/permits/{permit_id}/status to update the status of an existing permit.

    Args:
        permit_id: The integer permit ID in the C# database.
        status:    One of "Pending", "UnderReview", "DocumentsMissing",
                   "Approved", "Rejected".
        notes:     Optional free-text notes to attach to the status change.

    Returns:
        The response JSON from the C# API.

    Raises:
        httpx.HTTPStatusError: if the API returns a 4xx/5xx response.
        httpx.RequestError: on network-level failures.
    """
    base = get_permit_api_base()
    url = f"{base}/api/permits/{permit_id}/status"
    payload: dict[str, Any] = {
        "status": status,
        "notes": notes,
    }

    logger.info(
        "Updating permit status: PUT %s | payload=%s", url, payload
    )

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.put(url, json=payload)
        response.raise_for_status()
        data: dict[str, Any] = response.json()
        logger.info("Permit status updated successfully: %s", data)
        return data


async def get_permit(permit_id: int) -> dict[str, Any]:
    """
    GET /api/permits/{permit_id} — fetch a permit record by ID.

    Returns:
        The permit JSON from the C# API.
    """
    base = get_permit_api_base()
    url = f"{base}/api/permits/{permit_id}"
    logger.info("Fetching permit: GET %s", url)

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.get(url)
        response.raise_for_status()
        data: dict[str, Any] = response.json()
        return data
