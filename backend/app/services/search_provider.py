from typing import Protocol
from app.models.search import Source


class SearchProvider(Protocol):

    async def search(
        self,
        query: str,
        max_results: int
    ) -> list[Source]:
        ...


class MockSearchProvider:

    async def search(
        self,
        query: str,
        max_results: int
    ) -> list[Source]:

        sources = [
            Source(
                title="Example Semiconductor Industry Report",
                url="https://example.com/semiconductor-report",
                snippet=f"Example search result for: {query}",
                content=(
                    "This is demonstration content. "
                    "It is not a real retrieved source."
                ),
                provider="mock"
            )
        ]

        return sources[:max_results]