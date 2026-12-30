from app.models.intelligence import (
    IntelligenceExtraction,
    InvestigationAnalysisResponse,
    SourceIntelligence
)


def test_source_intelligence_success():
    result = SourceIntelligence(
        source_title="Example Report",
        source_url="https://example.com/report",
        extraction_status="success",
        intelligence=IntelligenceExtraction()
    )

    assert result.extraction_status == "success"
    assert result.intelligence is not None


def test_source_intelligence_failure():
    result = SourceIntelligence(
        source_title="Example Report",
        source_url="https://example.com/report",
        extraction_status="failed",
        error="Gemini request failed"
    )

    assert result.extraction_status == "failed"
    assert result.intelligence is None


def test_investigation_response():
    response = InvestigationAnalysisResponse(
        query="Indian semiconductor industry",
        total_sources=1,
        successful_analyses=1,
        failed_analyses=0,
        sources=[
            SourceIntelligence(
                source_title="Example Report",
                source_url="https://example.com/report",
                extraction_status="success",
                intelligence=IntelligenceExtraction()
            )
        ]
    )

    assert response.total_sources == 1
    assert response.successful_analyses == 1
    assert len(response.sources) == 1