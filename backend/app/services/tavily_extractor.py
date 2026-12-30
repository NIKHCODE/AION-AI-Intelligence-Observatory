import httpx

from app.models.search import Source
from app.services.content_processor import (
    normalize_url,
    normalize_content
)


class TavilyContentExtractor:

    API_URL = "https://api.tavily.com/extract"

    def __init__(self, api_key: str):
        if not api_key:
            raise ValueError("Tavily API key is missing")

        self.api_key = api_key

    async def extract_sources(
        self,
        sources: list[Source]
    ) -> list[Source]:

        if not sources:
            return []

        extracted_sources = []

        # Tavily supports up to 20 URLs per request.
        batch_size = 20

        async with httpx.AsyncClient(timeout=35.0) as client:

            for start in range(0, len(sources), batch_size):

                batch = sources[start:start + batch_size]

                urls = [str(source.url) for source in batch]

                headers = {
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json"
                }

                payload = {
                    "urls": urls,
                    "extract_depth": "basic",
                    "format": "markdown",
                    "include_published_date": True
                }

                try:
                    response = await client.post(
                        self.API_URL,
                        headers=headers,
                        json=payload
                    )

                    response.raise_for_status()
                    data = response.json()

                except httpx.TimeoutException:
                    extracted_sources.extend([
                        source.model_copy(update={
                            "extraction_status": "failed",
                            "extraction_error": "Extraction timed out"
                        })
                        for source in batch
                    ])
                    continue

                except httpx.HTTPStatusError as exc:
                    error = (
                        f"Tavily extraction failed: "
                        f"HTTP {exc.response.status_code}"
                    )

                    extracted_sources.extend([
                        source.model_copy(update={
                            "extraction_status": "failed",
                            "extraction_error": error
                        })
                        for source in batch
                    ])
                    continue

                except (httpx.RequestError, ValueError):
                    extracted_sources.extend([
                        source.model_copy(update={
                            "extraction_status": "failed",
                            "extraction_error": "Unable to process extraction response"
                        })
                        for source in batch
                    ])
                    continue

                results = {
                    normalize_url(item["url"]): item
                    for item in data.get("results", [])
                    if item.get("url")
                }

                failures = {
                    normalize_url(item["url"]): item
                    for item in data.get("failed_results", [])
                    if item.get("url")
                }

                for source in batch:

                    key = normalize_url(str(source.url))

                    if key in results:

                        raw_content = results[key].get(
                            "raw_content", ""
                        )

                        content = normalize_content(raw_content)

                        if len(content) < 100:
                            extracted_sources.append(
                                source.model_copy(update={
                                    "content": content,
                                    "content_length": len(content),
                                    "extraction_status": "failed",
                                    "extraction_error": (
                                        "Extracted content is too short"
                                    )
                                })
                            )
                        else:
                            extracted_sources.append(
                                source.model_copy(update={
                                    "content": content,
                                    "content_length": len(content),
                                    "extraction_status": "success",
                                    "extraction_error": None,
                                    "published_date": (
                                        results[key].get("published_date")
                                        or source.published_date
                                    )
                                })
                            )

                    elif key in failures:

                        extracted_sources.append(
                            source.model_copy(update={
                                "extraction_status": "failed",
                                "extraction_error": failures[key].get(
                                    "error",
                                    "Unknown extraction error"
                                )
                            })
                        )

                    else:

                        extracted_sources.append(
                            source.model_copy(update={
                                "extraction_status": "failed",
                                "extraction_error": (
                                    "Source was not returned by Tavily"
                                )
                            })
                        )

        return extracted_sources