import httpx

from app.models.search import Source


class SearchProviderError(Exception):
    """Raised when an external search provider fails."""


class TavilySearchProvider:

    API_URL = "https://api.tavily.com/search"

    def __init__(self, api_key: str):
        if not api_key:
            raise ValueError("Tavily API key is missing")

        self.api_key = api_key

    async def search(
        self,
        query: str,
        max_results: int
    ) -> list[Source]:

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        payload = {
            "query": query,
            "max_results": max_results,
            "search_depth": "basic",
            "topic": "general"
        }

        try:
            async with httpx.AsyncClient(timeout=25.0) as client:
                response = await client.post(
                    self.API_URL,
                    headers=headers,
                    json=payload
                )

                response.raise_for_status()
                data = response.json()

        except httpx.TimeoutException as exc:
            raise SearchProviderError(
                "Tavily search timed out"
            ) from exc

        except httpx.HTTPStatusError as exc:
            raise SearchProviderError(
                f"Tavily returned HTTP {exc.response.status_code}"
            ) from exc

        except httpx.RequestError as exc:
            raise SearchProviderError(
                "Unable to connect to Tavily"
            ) from exc

        results = data.get("results", [])

        sources = []

        for item in results:
            if not item.get("url"):
                continue

            sources.append(
                Source(
                    title=item.get("title") or item["url"],
                    url=item["url"],
                    snippet=item.get("content", ""),
                    content="",
                    provider="tavily",
                    score=item.get("score"),
                    published_date=item.get("published_date")
                )
            )

        return sources