
import pytest
from unittest.mock import AsyncMock

from httpx import ASGITransport, AsyncClient

from app.main import app
from app.api.routes.search import analysis_service

from app.models.intelligence import (
    Entity,
    Relationship,
    IntelligenceExtraction
)


@pytest.mark.anyio
async def test_graph_endpoint(monkeypatch):

    mock_extractor = AsyncMock()

    mock_extractor.extract.return_value = IntelligenceExtraction(
        entities=[
            Entity(
                name="Tata Electronics",
                entity_type="COMPANY",
                description="Indian electronics company",
                source_url="https://example.com/article",
                evidence="Tata Electronics is expanding its operations."
            ),
            Entity(
                name="India",
                entity_type="COUNTRY",
                description="Country in South Asia",
                source_url="https://example.com/article",
                evidence="The expansion is taking place in India."
            )
        ],
        relationships=[
            Relationship(
                subject="Tata Electronics",
                predicate="expanding_in",
                object="India",
                source_url="https://example.com/article",
                evidence="Tata Electronics is expanding in India.",
                confidence=0.95
            )
        ]
    )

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
            "/api/v1/investigations/graph",
            json={
                "query": "Indian semiconductor industry",
                "max_results": 5
            }
        )

    assert response.status_code == 200

    data = response.json()

    assert data["query"] == "Indian semiconductor industry"
    assert data["total_nodes"] == 2
    assert data["total_edges"] == 1

    assert len(data["nodes"]) == 2
    assert len(data["edges"]) == 1

    assert len(data["edges"][0]["evidence"]) == 1

    mock_extractor.extract.assert_awaited_once()
