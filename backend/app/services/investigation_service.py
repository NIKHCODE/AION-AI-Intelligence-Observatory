from app.models.search import Source
from app.services.search_provider import SearchProvider
from app.services.content_processor import normalize_url


class MockContentExtractor:
    """Deterministic extractor for automated tests."""

    async def extract_sources(
        self,
        sources: list[Source]
    ) -> list[Source]:

        return [
            source.model_copy(update={
                "content": (
                    source.content
                    or (
                        source.snippet
                        + " This is mock content used for testing "
                        "the AION source extraction workflow."
                    )
                ),
                "extraction_status": "success",
                "extraction_error": None,
                "content_length": len(
                    source.content or (
                        source.snippet
                        + " This is mock content used for testing "
                        "the AION source extraction workflow."
                    )
                )
            })
            for source in sources
        ]


class InvestigationService:

    def __init__(
        self,
        search_provider: SearchProvider,
        content_extractor
    ):
        self.search_provider = search_provider
        self.content_extractor = content_extractor

    async def collect_sources(
        self,
        query: str,
        max_results: int
    ) -> list[Source]:

        sources = await self.search_provider.search(
            query=query,
            max_results=max_results
        )

        # Deduplicate while preserving the original result order.
        unique_sources = []
        seen_urls = set()

        for source in sources:
            normalized = normalize_url(str(source.url))

            if normalized not in seen_urls:
                seen_urls.add(normalized)
                unique_sources.append(source)

        return unique_sources

    async def extract_sources(
        self,
        sources: list[Source]
    ) -> list[Source]:

        return await self.content_extractor.extract_sources(sources)