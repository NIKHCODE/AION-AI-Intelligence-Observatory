
import pytest

from app.models.graph import (
    GraphEvidence,
    GraphNode,
    GraphEdge,
    InvestigationGraph,
)

from app.services.graph_service import (
    GraphService,
    GraphIntegrityError,
)


def make_evidence():
    return GraphEvidence(
        source_title="Test Article",
        source_url="https://example.com/article",
        evidence="The article explicitly supports this statement."
    )


def make_node(node_id, name):
    return GraphNode(
        id=node_id,
        name=name,
        entity_type="COMPANY",
        description="Test company",
        aliases=[name],
        evidence=[make_evidence()]
    )


def make_edge(
    edge_id,
    source,
    target
):
    return GraphEdge(
        id=edge_id,
        source=source,
        target=target,
        predicate="PARTNERED_WITH",
        confidence=0.95,
        evidence=[make_evidence()]
    )


def make_graph(nodes, edges):
    return InvestigationGraph(
        query="Graph integrity test",
        total_nodes=len(nodes),
        total_edges=len(edges),
        nodes=nodes,
        edges=edges
    )


def test_valid_graph_passes_integrity_validation():

    graph = make_graph(
        nodes=[
            make_node("node1", "Company A"),
            make_node("node2", "Company B")
        ],
        edges=[
            make_edge("edge1", "node1", "node2")
        ]
    )

    GraphService.validate_graph(graph)


def test_graph_rejects_missing_source_node():

    graph = make_graph(
        nodes=[
            make_node("node1", "Company A")
        ],
        edges=[
            make_edge("edge1", "missing", "node1")
        ]
    )

    with pytest.raises(
        GraphIntegrityError,
        match="missing source node"
    ):
        GraphService.validate_graph(graph)


def test_graph_rejects_duplicate_node_ids():

    graph = make_graph(
        nodes=[
            make_node("node1", "Company A"),
            make_node("node1", "Company B")
        ],
        edges=[]
    )

    with pytest.raises(
        GraphIntegrityError,
        match="Duplicate node identifiers"
    ):
        GraphService.validate_graph(graph)


def test_graph_rejects_duplicate_edge_ids():

    graph = make_graph(
        nodes=[
            make_node("node1", "Company A"),
            make_node("node2", "Company B")
        ],
        edges=[
            make_edge("edge1", "node1", "node2"),
            make_edge("edge1", "node2", "node1")
        ]
    )

    with pytest.raises(
        GraphIntegrityError,
        match="Duplicate edge identifiers"
    ):
        GraphService.validate_graph(graph)


def test_graph_rejects_nodes_without_evidence():

    node = GraphNode(
        id="node1",
        name="Company A",
        entity_type="COMPANY",
        description="Test company",
        aliases=["Company A"],
        evidence=[]
    )

    graph = make_graph(
        nodes=[node],
        edges=[]
    )

    with pytest.raises(
        GraphIntegrityError,
        match="no supporting evidence"
    ):
        GraphService.validate_graph(graph)


def test_graph_rejects_edges_without_evidence():

    edge = GraphEdge(
        id="edge1",
        source="node1",
        target="node2",
        predicate="PARTNERED_WITH",
        confidence=0.95,
        evidence=[]
    )

    graph = make_graph(
        nodes=[
            make_node("node1", "Company A"),
            make_node("node2", "Company B")
        ],
        edges=[edge]
    )

    with pytest.raises(
        GraphIntegrityError,
        match="no supporting evidence"
    ):
        GraphService.validate_graph(graph)


def test_graph_rejects_incorrect_node_count():

    graph = InvestigationGraph(
        query="Graph integrity test",
        total_nodes=5,
        total_edges=0,
        nodes=[make_node("node1", "Company A")],
        edges=[]
    )

    with pytest.raises(
        GraphIntegrityError,
        match="Node count"
    ):
        GraphService.validate_graph(graph)
