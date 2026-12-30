import re
from urllib.parse import (
    urlsplit,
    urlunsplit,
    parse_qsl,
    urlencode
)


TRACKING_PARAMS = {
    "fbclid",
    "gclid",
    "dclid",
    "msclkid",
    "ref",
    "source"
}


def normalize_url(url: str) -> str:
    """
    Normalize a URL and remove common tracking parameters.
    """

    parts = urlsplit(url)

    hostname = (parts.hostname or "").lower()

    port = parts.port
    if port and not (
        (parts.scheme == "https" and port == 443)
        or (parts.scheme == "http" and port == 80)
    ):
        hostname = f"{hostname}:{port}"

    query_params = []

    for key, value in parse_qsl(
        parts.query,
        keep_blank_values=True
    ):
        if key.lower() in TRACKING_PARAMS:
            continue

        if key.lower().startswith("utm_"):
            continue

        query_params.append((key, value))

    normalized_query = urlencode(query_params)

    path = parts.path.rstrip("/") or "/"

    return urlunsplit((
        parts.scheme.lower(),
        hostname,
        path,
        normalized_query,
        ""
    ))


def normalize_content(content: str) -> str:
    """
    Clean extracted text while preserving Markdown structure.
    """

    if not content:
        return ""

    content = content.replace("\x00", "")
    content = content.replace("\r\n", "\n")
    content = content.replace("\r", "\n")

    cleaned_lines = []

    for line in content.split("\n"):
        line = re.sub(r"[ \t]+", " ", line)
        cleaned_lines.append(line.strip())

    content = "\n".join(cleaned_lines)

    content = re.sub(r"\n{3,}", "\n\n", content)

    return content.strip()


def is_valid_content(content: str) -> bool:
    """
    Basic quality check for extracted webpage content.
    """

    if not content:
        return False

    return len(content.strip()) >= 100