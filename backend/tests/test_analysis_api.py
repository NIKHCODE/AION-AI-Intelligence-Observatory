import pytest
from unittest.mock import AsyncMock

from httpx import ASGITransport, AsyncClient

from app.main import app
from app.api.routes.search import analysis_service
from app.models.intelligence import IntelligenceExtraction


@pytest.mark.anyio
async def test_analyze_endpoint(monkeypatch):

    mock_extractor = AsyncMock()

    mock_extractor.extract.return_value = IntelligenceExtraction()

    monkeypatch.setattr(
        analysis_service,
        "gemini_extractor",
        mock_extractor
    )

    transport = ASGITransport(app=app)

    async with AsyncClient(
        transport=transport,
        base_url="http://testserver"
    ) as client:

        response = await client.post(
            "/api/v1/investigations/analyze",
            json={
                "query": "Indian semiconductor industry",
                "max_results": 5
            }
        )

    assert response.status_code == 200

    data = response.json()

    assert data["query"] == "Indian semiconductor industry"
    assert data["total_sources"] == 1
    assert data["successful_analyses"] == 1
    assert data["failed_analyses"] == 0

    mock_extractor.extract.assert_awaited_once()