
from app.models.intelligence import (
    Entity,
    Relationship,
    IntelligenceExtraction,
    SourceIntelligence,
    InvestigationAnalysisResponse,
)
from app.services.graph_service import GraphService


def make_source(title, url, include_relationship=True):
    entities = [
        Entity(
            name="Tata Electronics",
            entity_type="COMPANY",
            description="Indian electronics manufacturing company",
            source_url=url,
            evidence="Tata Electronics is expanding its operations."
        ),
        Entity(
            name="India",
            entity_type="COUNTRY",
            description="Country in South Asia",
            source_url=url,
            evidence="The expansion is taking place in India."
        )
    ]

    relationships = []

    if include_relationship:
        relationships.append(
            Relationship(
                subject="Tata Electronics",
                predicate="expanding_in",
                object="India",
                source_url=url,
                evidence="Tata Electronics is expanding in India.",
                confidence=0.95
            )
        )

    return SourceIntelligence(
        source_title=title,
        source_url=url,
        extraction_status="success",
        intelligence=IntelligenceExtraction(
            entities=entities,
            relationships=relationships
        )
    )


def test_graph_merges_duplicate_entities():
    analysis = InvestigationAnalysisResponse(
        query="Indian semiconductor industry",
        total_sources=2,
        successful_analyses=2,
        failed_analyses=0,
        sources=[
            make_source(
                "Article One",
                "https://example.com/article-one"
            ),
            make_source(
                "Article Two",
                "https://example.com/article-two"
            )
        ]
    )

    graph = GraphService().build_graph(analysis)

    assert graph.total_nodes == 2
    assert graph.total_edges == 1


def test_graph_preserves_evidence_from_multiple_sources():
    analysis = InvestigationAnalysisResponse(
        query="Indian semiconductor industry",
        total_sources=2,
        successful_analyses=2,
        failed_analyses=0,
        sources=[
            make_source(
                "Article One",
                "https://example.com/article-one"
            ),
            make_source(
                "Article Two",
                "https://example.com/article-two"
            )
        ]
    )

    graph = GraphService().build_graph(analysis)

    tata = next(
        node for node in graph.nodes
        if node.name == "Tata Electronics"
    )

    relationship = graph.edges[0]

    assert len(tata.evidence) == 2
    assert len(relationship.evidence) == 2


def test_graph_skips_relationships_with_missing_entities():
    source = make_source(
        "Article One",
        "https://example.com/article-one",
        include_relationship=False
    )

    source.intelligence.relationships.append(
        Relationship(
            subject="Unknown Company",
            predicate="investing_in",
            object="India",
            source_url="https://example.com/article-one",
            evidence="An unknown company is investing in India.",
            confidence=0.8
        )
    )

    analysis = InvestigationAnalysisResponse(
        query="Test investigation",
        total_sources=1,
        successful_analyses=1,
        failed_analyses=0,
        sources=[source]
    )

    graph = GraphService().build_graph(analysis)

    assert graph.total_nodes == 2
    assert graph.total_edges == 0


def test_graph_returns_empty_graph_for_no_sources():
    analysis = InvestigationAnalysisResponse(
        query="Empty investigation",
        total_sources=0,
        successful_analyses=0,
        failed_analyses=0,
        sources=[]
    )

    graph = GraphService().build_graph(analysis)

    assert graph.total_nodes == 0
    assert graph.total_edges == 0
    assert graph.nodes == []
    assert graph.edges == []
