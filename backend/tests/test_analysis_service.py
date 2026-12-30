
import pytest
from unittest.mock import AsyncMock

from app.models.search import Source
from app.models.intelligence import (
    IntelligenceExtraction,
    InvestigationAnalysisResponse
)

from app.services.analysis_service import AnalysisService
from app.services.gemini_extractor import GeminiExtractionError


@pytest.fixture
def sample_source():
    return Source(
        title="Semiconductor Report",
        url="https://example.com/report",
        snippet="Indian semiconductor industry report",
        content="This is sample semiconductor content. " * 10,
        provider="mock",
        extraction_status="success",
        content_length=380
    )


@pytest.mark.anyio
async def test_analysis_service_success(sample_source):
    investigation = AsyncMock()
    investigation.collect_sources.return_value = [sample_source]
    investigation.extract_sources.return_value = [sample_source]

    gemini = AsyncMock()
    gemini.extract.return_value = IntelligenceExtraction()

    service = AnalysisService(investigation, gemini)

    result = await service.analyze(
        query="Indian semiconductor industry",
        max_results=5
    )

    assert isinstance(result, InvestigationAnalysisResponse)
    assert result.total_sources == 1
    assert result.successful_analyses == 1
    assert result.failed_analyses == 0

    gemini.extract.assert_awaited_once()


@pytest.mark.anyio
async def test_analysis_service_handles_gemini_failure(sample_source):
    investigation = AsyncMock()
    investigation.collect_sources.return_value = [sample_source]
    investigation.extract_sources.return_value = [sample_source]

    gemini = AsyncMock()
    gemini.extract.side_effect = GeminiExtractionError(
        "Gemini request failed"
    )

    service = AnalysisService(investigation, gemini)

    result = await service.analyze(
        query="Indian semiconductor industry"
    )

    assert result.total_sources == 1
    assert result.successful_analyses == 0
    assert result.failed_analyses == 1
    assert result.sources[0].error == "Gemini request failed"


@pytest.mark.anyio
async def test_analysis_service_skips_failed_content_extraction(
    sample_source
):
    failed_source = sample_source.model_copy(
        update={
            "extraction_status": "failed",
            "extraction_error": "Page extraction failed"
        }
    )

    investigation = AsyncMock()
    investigation.collect_sources.return_value = [failed_source]
    investigation.extract_sources.return_value = [failed_source]

    gemini = AsyncMock()

    service = AnalysisService(investigation, gemini)

    result = await service.analyze(
        query="Indian semiconductor industry"
    )

    assert result.total_sources == 1
    assert result.failed_analyses == 1

    gemini.extract.assert_not_awaited()
