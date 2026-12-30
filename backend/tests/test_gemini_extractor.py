import pytest

from app.services.gemini_extractor import (
    GeminiExtractor,
    GeminiExtractionError
)


def test_gemini_extractor_initialization():
    extractor = GeminiExtractor()

    assert extractor.model
    assert extractor.client is not None


@pytest.mark.anyio
async def test_extractor_rejects_short_content():
    extractor = GeminiExtractor()

    with pytest.raises(ValueError, match="too short"):
        await extractor.extract(
            content="Too short",
            source_url="https://example.com"
        )