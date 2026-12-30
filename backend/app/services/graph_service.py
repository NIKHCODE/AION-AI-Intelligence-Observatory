
import hashlib

import networkx as nx

from app.models.graph import (
    GraphEvidence,
    GraphNode,
    GraphEdge,
    InvestigationGraph,
)
from app.models.intelligence import InvestigationAnalysisResponse
from app.services.entity_resolution import EntityResolver


def stable_id(value: str) -> str:
    """Generate a deterministic identifier."""
    return hashlib.sha256(
        value.encode("utf-8")
    ).hexdigest()[:16]


class GraphIntegrityError(Exception):
    """Raised when a knowledge graph violates structural rules."""


class GraphService:

    def __init__(self):
        self.entity_resolver = EntityResolver()

    def build_graph(
        self,
        analysis: InvestigationAnalysisResponse
    ) -> InvestigationGraph:

        resolver = EntityResolver()
        graph = nx.MultiDiGraph()

        entities = {}
        relationships = []

        # -----------------------------------------
        # Stage 1: Register and consolidate entities
        # -----------------------------------------

        for source in analysis.sources:

            if (
                source.extraction_status != "success"
                or source.intelligence is None
            ):
                continue

            intelligence = source.intelligence

            for entity in intelligence.entities:

                canonical_key = resolver.register(
                    name=entity.name,
                    entity_type=entity.entity_type
                )

                node_id = stable_id(canonical_key)

                if canonical_key not in entities:
                    entities[canonical_key] = {
                        "id": node_id,
                        "entity_type": entity.entity_type,
                        "description": entity.description,
                        "evidence": {}
                    }

                else:
                    current_description = entities[
                        canonical_key
                    ]["description"]

                    if len(entity.description) > len(
                        current_description
                    ):
                        entities[canonical_key][
                            "description"
                        ] = entity.description

                evidence = GraphEvidence(
                    source_title=source.source_title,
                    source_url=str(entity.source_url),
                    evidence=entity.evidence
                )

                evidence_key = (
                    evidence.source_url,
                    evidence.evidence
                )

                entities[canonical_key]["evidence"][
                    evidence_key
                ] = evidence

            relationships.extend(
                (source, relationship)
                for relationship in intelligence.relationships
            )

        # -----------------------------------------
        # Stage 2: Construct graph nodes
        # -----------------------------------------

        for canonical_key, entity in entities.items():

            node_id = entity["id"]

            graph.add_node(
                node_id,
                name=resolver.get_display_name(canonical_key),
                entity_type=entity["entity_type"],
                description=entity["description"]
            )

        # -----------------------------------------
        # Stage 3: Resolve relationships
        # -----------------------------------------

        edge_data = {}

        for source, relationship in relationships:

            subject_matches = resolver.resolve(
                relationship.subject
            )

            object_matches = resolver.resolve(
                relationship.object
            )

            if (
                len(subject_matches) != 1
                or len(object_matches) != 1
            ):
                continue

            subject_key = next(iter(subject_matches))
            object_key = next(iter(object_matches))

            subject_id = stable_id(subject_key)
            object_id = stable_id(object_key)

            predicate = "_".join(
                relationship.predicate.strip().upper().split()
            )

            if not predicate:
                continue

            edge_identity = (
                f"{subject_id}:{predicate}:{object_id}"
            )

            edge_id = stable_id(edge_identity)

            if edge_id not in edge_data:
                edge_data[edge_id] = {
                    "id": edge_id,
                    "source": subject_id,
                    "target": object_id,
                    "predicate": predicate,
                    "confidence": relationship.confidence,
                    "evidence": {}
                }

            else:
                edge_data[edge_id]["confidence"] = max(
                    edge_data[edge_id]["confidence"],
                    relationship.confidence
                )

            evidence = GraphEvidence(
                source_title=source.source_title,
                source_url=str(relationship.source_url),
                evidence=relationship.evidence
            )

            evidence_key = (
                evidence.source_url,
                evidence.evidence
            )

            edge_data[edge_id]["evidence"][
                evidence_key
            ] = evidence

        # -----------------------------------------
        # Stage 4: Add edges to NetworkX
        # -----------------------------------------

        for edge in edge_data.values():

            graph.add_edge(
                edge["source"],
                edge["target"],
                key=edge["id"],
                predicate=edge["predicate"],
                confidence=edge["confidence"]
            )

        # -----------------------------------------
        # Stage 5: Serialize graph nodes
        # -----------------------------------------

        graph_nodes = []

        for canonical_key, entity in sorted(entities.items()):

            graph_nodes.append(
                GraphNode(
                    id=entity["id"],
                    name=resolver.get_display_name(canonical_key),
                    entity_type=entity["entity_type"],
                    description=entity["description"],
                    aliases=resolver.get_aliases(canonical_key),
                    evidence=list(
                        entity["evidence"].values()
                    )
                )
            )

        # -----------------------------------------
        # Stage 6: Serialize graph edges
        # -----------------------------------------

        graph_edges = [
            GraphEdge(
                id=edge["id"],
                source=edge["source"],
                target=edge["target"],
                predicate=edge["predicate"],
                confidence=edge["confidence"],
                evidence=list(edge["evidence"].values())
            )
            for edge in sorted(
                edge_data.values(),
                key=lambda item: item["id"]
            )
        ]

        result = InvestigationGraph(
            query=analysis.query,
            total_nodes=graph.number_of_nodes(),
            total_edges=graph.number_of_edges(),
            nodes=graph_nodes,
            edges=graph_edges
        )

        # -----------------------------------------
        # Stage 7: Validate graph integrity
        # -----------------------------------------

        self.validate_graph(result)

        return result

    @staticmethod
    def validate_graph(
        graph: InvestigationGraph
    ) -> None:
        """Validate structural and evidence integrity."""

        node_ids = [node.id for node in graph.nodes]
        edge_ids = [edge.id for edge in graph.edges]

        # Check node count.
        if graph.total_nodes != len(graph.nodes):
            raise GraphIntegrityError(
                "Node count does not match the node collection"
            )

        # Check edge count.
        if graph.total_edges != len(graph.edges):
            raise GraphIntegrityError(
                "Edge count does not match the edge collection"
            )

        # Check duplicate node IDs.
        if len(node_ids) != len(set(node_ids)):
            raise GraphIntegrityError(
                "Duplicate node identifiers detected"
            )

        # Check duplicate edge IDs.
        if len(edge_ids) != len(set(edge_ids)):
            raise GraphIntegrityError(
                "Duplicate edge identifiers detected"
            )

        known_node_ids = set(node_ids)

        # Check node evidence.
        for node in graph.nodes:

            if not node.name.strip():
                raise GraphIntegrityError(
                    f"Node {node.id} has an empty name"
                )

            if not node.evidence:
                raise GraphIntegrityError(
                    f"Node {node.id} has no supporting evidence"
                )

        # Check edge integrity.
        for edge in graph.edges:

            if edge.source not in known_node_ids:
                raise GraphIntegrityError(
                    f"Edge {edge.id} references a missing source node"
                )

            if edge.target not in known_node_ids:
                raise GraphIntegrityError(
                    f"Edge {edge.id} references a missing target node"
                )

            if not edge.predicate.strip():
                raise GraphIntegrityError(
                    f"Edge {edge.id} has an empty predicate"
                )

            if not edge.evidence:
                raise GraphIntegrityError(
                    f"Edge {edge.id} has no supporting evidence"
                )

            if not 0.0 <= edge.confidence <= 1.0:
                raise GraphIntegrityError(
                    f"Edge {edge.id} has an invalid confidence score"
                )
