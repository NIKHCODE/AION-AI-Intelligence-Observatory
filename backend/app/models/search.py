from datetime import datetime, timezone

from pydantic import BaseModel, Field, HttpUrl


class SearchRequest(BaseModel):
    query: str = Field(min_length=3, max_length=500)
    max_results: int = Field(default=5, ge=1, le=10)


class Source(BaseModel):
    title: str
    url: HttpUrl
    snippet: str
    content: str = ""
    provider: str

    retrieved_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    score: float | None = None
    published_date: str | None = None

    extraction_status: str = "pending"
    extraction_error: str | None = None
    content_length: int = 0


class SearchResponse(BaseModel):
    query: str
    total_sources: int
    successful_extractions: int = 0
    failed_extractions: int = 0
    sources: list[Source]