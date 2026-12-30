import pytest

from app.api.routes.search import investigation_service
from app.services.search_provider import MockSearchProvider
from app.services.investigation_service import MockContentExtractor


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture(autouse=True)
def mock_external_services(monkeypatch):

    monkeypatch.setattr(
        investigation_service,
        "search_provider",
        MockSearchProvider()
    )

    monkeypatch.setattr(
        investigation_service,
        "content_extractor",
        MockContentExtractor()
    )