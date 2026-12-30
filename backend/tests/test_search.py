import pytest

from httpx import ASGITransport, AsyncClient
from app.main import app


@pytest.mark.anyio
async def test_search_returns_sources():

    transport = ASGITransport(app=app)

    async with AsyncClient(
        transport=transport,
        base_url="http://testserver"
    ) as client:

        response = await client.post(
            "/api/v1/investigations/search",
            json={
                "query": "Indian semiconductor industry",
                "max_results": 5
            }
        )

    assert response.status_code == 200

    data = response.json()

    assert data["query"] == "Indian semiconductor industry"
    assert data["total_sources"] == 1

    assert data["successful_extractions"] == 1
    assert data["failed_extractions"] == 0

    source = data["sources"][0]

    assert source["provider"] == "mock"
    assert source["extraction_status"] == "success"
    assert source["content_length"] > 0
    assert len(source["content"]) > 0


@pytest.mark.anyio
async def test_search_rejects_short_query():

    transport = ASGITransport(app=app)

    async with AsyncClient(
        transport=transport,
        base_url="http://testserver"
    ) as client:

        response = await client.post(
            "/api/v1/investigations/search",
            json={
                "query": "AI",
                "max_results": 5
            }
        )

    assert response.status_code == 422


@pytest.mark.anyio
async def test_search_rejects_excessive_results():

    transport = ASGITransport(app=app)

    async with AsyncClient(
        transport=transport,
        base_url="http://testserver"
    ) as client:

        response = await client.post(
            "/api/v1/investigations/search",
            json={
                "query": "Indian semiconductor industry",
                "max_results": 100
            }
        )

    assert response.status_code == 422