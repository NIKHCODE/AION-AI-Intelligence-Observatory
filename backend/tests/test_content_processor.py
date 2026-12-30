from app.services.content_processor import (
    normalize_url,
    normalize_content,
    is_valid_content
)


def test_normalize_url_removes_tracking_parameters():

    url = (
        "https://example.com/report"
        "?utm_source=google&fbclid=123"
    )

    result = normalize_url(url)

    assert result == "https://example.com/report"


def test_normalize_url_preserves_meaningful_parameters():

    url = "https://example.com/report?id=123&utm_medium=email"

    result = normalize_url(url)

    assert result == "https://example.com/report?id=123"


def test_normalize_content_cleans_whitespace():

    content = "  Hello   world  \r\n\r\n\r\n  AION  "

    result = normalize_content(content)

    assert result == "Hello world\n\nAION"


def test_valid_content():

    content = "AION intelligence research. " * 10

    assert is_valid_content(content) is True


def test_invalid_content():

    assert is_valid_content("Too short") is False