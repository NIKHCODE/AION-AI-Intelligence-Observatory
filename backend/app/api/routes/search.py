
from fastapi import APIRouter, HTTPException

from app.core.config import settings

from app.models.search import SearchRequest, SearchResponse
from app.models.intelligence import InvestigationAnalysisResponse
from app.models.graph import InvestigationGraph

from app.services.search_provider import MockSearchProvider
from app.services.tavily_provider import (
    TavilySearchProvider,
    SearchProviderError,
)

from app.services.investigation_service import (
    InvestigationService,
    MockContentExtractor,
)

from app.services.tavily_extractor import TavilyContentExtractor

from app.services.analysis_service import AnalysisService

from app.services.gemini_extractor import (
    GeminiExtractor,
    GeminiExtractionError,
    GeminiQuotaExceededError,
)

from app.services.graph_service import GraphService
from app.services.persistence_service import PersistenceService


router = APIRouter()


# --------------------------------------------------
# Service initialization
# --------------------------------------------------

def create_search_provider():
    provider = settings.SEARCH_PROVIDER.lower()

    if provider == "tavily":
        return TavilySearchProvider(
            api_key=settings.TAVILY_API_KEY
        )

    if provider == "mock":
        return MockSearchProvider()

    raise ValueError(
        f"Unsupported search provider: {provider}"
    )


def create_content_extractor():
    provider = settings.SEARCH_PROVIDER.lower()

    if provider == "tavily":
        return TavilyContentExtractor(
            api_key=settings.TAVILY_API_KEY
        )

    if provider == "mock":
        return MockContentExtractor()

    raise ValueError(
        f"Unsupported extraction provider: {provider}"
    )


investigation_service = InvestigationService(
    search_provider=create_search_provider(),
    content_extractor=create_content_extractor(),
)

gemini_extractor = GeminiExtractor()

analysis_service = AnalysisService(
    investigation_service=investigation_service,
    gemini_extractor=gemini_extractor,
)

graph_service = GraphService()

persistence_service = PersistenceService()


# --------------------------------------------------
# Search endpoint
# --------------------------------------------------

@router.post(
    "/search",
    response_model=SearchResponse,
)
async def search_sources(request: SearchRequest):

    try:
        sources = await investigation_service.collect_sources(
            query=request.query,
            max_results=request.max_results,
        )

        sources = await investigation_service.extract_sources(
            sources
        )

    except SearchProviderError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc),
        ) from exc

    successful = sum(
        source.extraction_status == "success"
        for source in sources
    )

    failed = sum(
        source.extraction_status == "failed"
        for source in sources
    )

    return SearchResponse(
        query=request.query,
        total_sources=len(sources),
        successful_extractions=successful,
        failed_extractions=failed,
        sources=sources,
    )


# --------------------------------------------------
# Investigation analysis endpoint
# --------------------------------------------------

@router.post(
    "/analyze",
    response_model=InvestigationAnalysisResponse,
)
async def analyze_investigation(request: SearchRequest):

    try:
        return await analysis_service.analyze(
            query=request.query,
            max_results=request.max_results,
        )

    except GeminiQuotaExceededError as exc:
        raise HTTPException(
            status_code=429,
            detail=str(exc),
        ) from exc

    except SearchProviderError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc),
        ) from exc

    except GeminiExtractionError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Investigation analysis failed",
        ) from exc


# --------------------------------------------------
# Knowledge graph generation endpoint
# --------------------------------------------------

@router.post(
    "/graph",
    response_model=InvestigationGraph,
)
async def generate_investigation_graph(request: SearchRequest):

    try:
        # Step 1: Perform investigation and extract intelligence.
        analysis = await analysis_service.analyze(
            query=request.query,
            max_results=request.max_results,
        )

        # Step 2: Build the knowledge graph.
        graph = graph_service.build_graph(analysis)

        # Step 3: Save the graph in SQLite and obtain its UUID.
        investigation_id = persistence_service.save_investigation(
            graph.model_dump(mode="json")
        )

        # Step 4: Attach the database ID to the graph response.
        graph = graph.model_copy(
            update={
                "investigation_id": investigation_id
            }
        )

        # Step 5: Return the graph with its investigation ID.
        return graph

    except GeminiQuotaExceededError as exc:
        raise HTTPException(
            status_code=429,
            detail=str(exc),
        ) from exc

    except SearchProviderError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc),
        ) from exc

    except GeminiExtractionError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Knowledge graph generation failed",
        ) from exc
