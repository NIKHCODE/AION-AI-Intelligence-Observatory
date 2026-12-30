
from app.models.intelligence import (
    SourceIntelligence,
    InvestigationAnalysisResponse
)

from app.services.gemini_extractor import (
    GeminiExtractor,
    GeminiExtractionError,
    GeminiQuotaExceededError
)

from app.services.investigation_service import InvestigationService


class AnalysisService:

    def __init__(
        self,
        investigation_service: InvestigationService,
        gemini_extractor: GeminiExtractor
    ):
        self.investigation_service = investigation_service
        self.gemini_extractor = gemini_extractor

    async def analyze(
        self,
        query: str,
        max_results: int = 5
    ) -> InvestigationAnalysisResponse:

        # Stage 1: Search for relevant sources
        sources = await self.investigation_service.collect_sources(
            query=query,
            max_results=max_results
        )

        # Stage 2: Extract source content
        sources = await self.investigation_service.extract_sources(
            sources
        )

        analyzed_sources = []

        # Stage 3: Analyze each source using Gemini
        for source in sources:

            if source.extraction_status != "success":
                analyzed_sources.append(
                    SourceIntelligence(
                        source_title=source.title,
                        source_url=source.url,
                        extraction_status="failed",
                        error=(
                            source.extraction_error
                            or "Source content extraction failed"
                        )
                    )
                )
                continue

            try:
                intelligence = await self.gemini_extractor.extract(
                    content=source.content,
                    source_url=str(source.url)
                )

                analyzed_sources.append(
                    SourceIntelligence(
                        source_title=source.title,
                        source_url=source.url,
                        extraction_status="success",
                        intelligence=intelligence
                    )
                )

            except GeminiQuotaExceededError:
                # Stop immediately instead of wasting requests
                # when the Gemini quota has been exhausted.
                raise

            except (GeminiExtractionError, ValueError) as exc:
                analyzed_sources.append(
                    SourceIntelligence(
                        source_title=source.title,
                        source_url=source.url,
                        extraction_status="failed",
                        error=str(exc)
                    )
                )

        successful = sum(
            item.extraction_status == "success"
            for item in analyzed_sources
        )

        failed = len(analyzed_sources) - successful

        return InvestigationAnalysisResponse(
            query=query,
            total_sources=len(analyzed_sources),
            successful_analyses=successful,
            failed_analyses=failed,
            sources=analyzed_sources
        )
