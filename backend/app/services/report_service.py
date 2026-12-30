
from datetime import datetime, timezone
from urllib.parse import urlparse

from app.models.report import (
    InvestigationReport,
    ReportEntity,
    ReportEvidence,
    ReportRelationship,
)


class ReportGenerationError(ValueError):
    """Raised when an investigation graph cannot be converted into a report."""


def _valid_http_url(value: str) -> bool:
    try:
        parsed = urlparse(value)
        return (
            parsed.scheme in {"http", "https"}
            and bool(parsed.netloc)
        )
    except (TypeError, ValueError):
        return False


def _evidence_items(items: list[dict]) -> list[ReportEvidence]:
    result: list[ReportEvidence] = []
    seen: set[tuple[str, str, str]] = set()

    for item in items:
        if not isinstance(item, dict):
            continue

        title = str(item.get("source_title", "Unknown source")).strip()
        url = str(item.get("source_url", "")).strip()
        quote = str(item.get("evidence", "")).strip()

        if not url or not _valid_http_url(url) or not quote:
            continue

        key = (title, url, quote)

        if key in seen:
            continue

        seen.add(key)

        result.append(
            ReportEvidence(
                source_title=title,
                source_url=url,
                evidence=quote,
            )
        )

    return result


class ReportService:
    """Builds a traceable report from graph facts without inferring new facts."""

    def generate(self, graph: dict) -> InvestigationReport:
        if not isinstance(graph, dict):
            raise ReportGenerationError("Graph data must be an object.")

        query = str(graph.get("query", "")).strip()
        nodes = graph.get("nodes", [])
        edges = graph.get("edges", [])

        if len(query) < 3:
            raise ReportGenerationError(
                "A valid investigation query is required."
            )

        if not isinstance(nodes, list) or not isinstance(edges, list):
            raise ReportGenerationError(
                "Graph nodes and edges must be lists."
            )

        # Map graph node IDs to their entity names.
        node_names = {}

        for node in nodes:
            if not isinstance(node, dict):
                continue

            node_id = str(node.get("id", "")).strip()
            node_name = str(node.get("name", "")).strip()

            if node_id and node_name:
                node_names[node_id] = node_name

        entities: list[ReportEntity] = []
        all_evidence: list[ReportEvidence] = []

        # Convert graph nodes into report entities.
        for node in nodes:
            if not isinstance(node, dict):
                continue

            evidence = _evidence_items(
                node.get("evidence") or []
            )

            all_evidence.extend(evidence)

            entities.append(
                ReportEntity(
                    name=str(
                        node.get("name", "Unknown entity")
                    ),
                    entity_type=str(
                        node.get("entity_type", "OTHER")
                    ),
                    description=str(
                        node.get("description", "")
                    ),
                    evidence_count=len(evidence),
                    sources=evidence,
                )
            )

        relationships: list[ReportRelationship] = []

        # Convert graph edges into report relationships.
        for edge in edges:
            if not isinstance(edge, dict):
                continue

            source_id = str(edge.get("source", ""))
            target_id = str(edge.get("target", ""))

            # Ignore relationships whose endpoints are missing.
            if (
                source_id not in node_names
                or target_id not in node_names
            ):
                continue

            evidence = _evidence_items(
                edge.get("evidence") or []
            )

            all_evidence.extend(evidence)

            try:
                confidence = float(
                    edge.get("confidence", 0.0)
                )
            except (TypeError, ValueError):
                confidence = 0.0

            confidence = max(0.0, min(1.0, confidence))

            relationships.append(
                ReportRelationship(
                    subject=node_names[source_id],
                    predicate=str(
                        edge.get("predicate", "related to")
                    ),
                    object=node_names[target_id],
                    confidence=confidence,
                    evidence=evidence,
                )
            )

        # Deduplicate sources by title and URL.
        unique_sources: list[ReportEvidence] = []
        seen_sources: set[tuple[str, str]] = set()

        for item in all_evidence:
            key = (item.source_title, item.source_url)

            if key in seen_sources:
                continue

            seen_sources.add(key)

            unique_sources.append(
                ReportEvidence(
                    source_title=item.source_title,
                    source_url=item.source_url,
                    evidence=item.evidence,
                )
            )

        # Generate findings using graph statistics only.
        findings: list[str] = []

        if entities:
            type_counts: dict[str, int] = {}

            for entity in entities:
                type_counts[entity.entity_type] = (
                    type_counts.get(entity.entity_type, 0) + 1
                )

            dominant = sorted(
                type_counts.items(),
                key=lambda pair: (-pair[1], pair[0]),
            )[:3]

            mix = ", ".join(
                f"{count} {kind.lower()}"
                for kind, count in dominant
            )

            findings.append(
                f"The investigation graph contains {len(entities)} "
                f"entities. The largest entity groups are {mix}."
            )

        if relationships:
            findings.append(
                f"The graph contains {len(relationships)} "
                "mapped relationships between identified entities."
            )

            strongest = sorted(
                relationships,
                key=lambda item: item.confidence,
                reverse=True,
            )[:3]

            for relation in strongest:
                findings.append(
                    f"{relation.subject} —{relation.predicate}→ "
                    f"{relation.object} "
                    f"(recorded confidence: "
                    f"{relation.confidence:.2f})."
                )

        if unique_sources:
            findings.append(
                f"The report references {len(unique_sources)} "
                "distinct source URLs represented in graph evidence."
            )

        if not findings:
            findings.append(
                "The investigation graph contains no reportable "
                "entities or relationships."
            )

        # Generate the executive summary.
        summary = (
            f"This report summarizes the AION investigation '{query}'. "
            f"The graph contains {len(entities)} entities, "
            f"{len(relationships)} relationships, and "
            f"{len(unique_sources)} distinct evidence sources. "
            "Statements below are derived from the graph and its "
            "attached evidence; they are not independent verification "
            "of the underlying sources."
        )

        # Explicitly document the limitations of this report version.
        limitations = [
            "This first report version is deterministic and does not "
            "generate new conclusions with an LLM.",
            "Only evidence attached to graph nodes and edges is included.",
            "Events are omitted because the current graph response "
            "does not expose event records.",
            "Confidence values are reproduced from the graph and "
            "should not be interpreted as calibrated probabilities.",
        ]

        if not unique_sources:
            limitations.append(
                "No valid HTTP(S) evidence URLs were attached to "
                "the graph; source traceability is therefore limited."
            )

        return InvestigationReport(
            title=f"Intelligence Report: {query}",
            query=query,
            generated_at=datetime.now(timezone.utc).isoformat(),
            executive_summary=summary,
            key_findings=findings,
            entities=entities,
            relationships=relationships,
            events=[],
            sources=unique_sources,
            limitations=limitations,
        )
