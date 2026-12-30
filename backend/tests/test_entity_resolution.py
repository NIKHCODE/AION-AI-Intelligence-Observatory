
from app.services.entity_resolution import EntityResolver
from app.services.graph_service import GraphService

from app.models.intelligence import (
    Entity,
    Relationship,
    IntelligenceExtraction,
    SourceIntelligence,
    InvestigationAnalysisResponse,
)


def test_company_legal_suffix_normalization():

    resolver = EntityResolver()

    first = resolver.register(
        "Tata Electronics",
        "COMPANY"
    )

    second = resolver.register(
        "Tata Electronics Limited",
        "COMPANY"
    )

    third = resolver.register(
        "Tata Electronics Pvt. Ltd.",
        "COMPANY"
    )

    assert first == second == third


def test_different_entity_types_are_not_merged():

    resolver = EntityResolver()

    company = resolver.register(
        "Apple",
        "COMPANY"
    )

    product = resolver.register(
        "Apple",
        "PRODUCT"
    )

    assert company != product


def test_ambiguous_entity_name_returns_multiple_matches():

    resolver = EntityResolver()

    resolver.register("Apple", "COMPANY")
    resolver.register("Apple", "PRODUCT")

    matches = resolver.resolve("Apple")

    assert len(matches) == 2


def test_non_company_names_are_not_suffix_normalized():

    resolver = EntityResolver()

    first = resolver.register(
        "Example Limited",
        "ORGANIZATION"
    )

    second = resolver.register(
        "Example",
        "ORGANIZATION"
    )

    assert first != second


def test_graph_merges_company_aliases():

    source_one = SourceIntelligence(
        source_title="Article One",
        source_url="https://example.com/one",
        extraction_status="success",
        intelligence=IntelligenceExtraction(
            entities=[
                Entity(
                    name="Tata Electronics",
                    entity_type="COMPANY",
                    description="Electronics manufacturer",
                    source_url="https://example.com/one",
                    evidence="Tata Electronics is expanding."
                ),
                Entity(
                    name="India",
                    entity_type="COUNTRY",
                    description="Country in South Asia",
                    source_url="https://example.com/one",
                    evidence="The expansion is in India."
                )
            ],
            relationships=[
                Relationship(
                    subject="Tata Electronics",
                    predicate="expanding_in",
                    object="India",
                    source_url="https://example.com/one",
                    evidence="Tata Electronics is expanding in India.",
                    confidence=0.90
                )
            ]
        )
    )

    source_two = SourceIntelligence(
        source_title="Article Two",
        source_url="https://example.com/two",
        extraction_status="success",
        intelligence=IntelligenceExtraction(
            entities=[
                Entity(
                    name="Tata Electronics Limited",
                    entity_type="COMPANY",
                    description="Indian electronics manufacturing company",
                    source_url="https://example.com/two",
                    evidence="Tata Electronics Limited announced expansion."
                ),
                Entity(
                    name="India",
                    entity_type="COUNTRY",
                    description="Country in South Asia",
                    source_url="https://example.com/two",
                    evidence="The company is expanding in India."
                )
            ],
            relationships=[
                Relationship(
                    subject="Tata Electronics Limited",
                    predicate="expanding_in",
                    object="India",
                    source_url="https://example.com/two",
                    evidence="Tata Electronics Limited is expanding in India.",
                    confidence=0.95
                )
            ]
        )
    )

    analysis = InvestigationAnalysisResponse(
        query="Tata Electronics expansion",
        total_sources=2,
        successful_analyses=2,
        failed_analyses=0,
        sources=[source_one, source_two]
    )

    graph = GraphService().build_graph(analysis)

    assert graph.total_nodes == 2
    assert graph.total_edges == 1

    company = next(
        node for node in graph.nodes
        if node.entity_type == "COMPANY"
    )

    assert len(company.aliases) == 2
    assert len(company.evidence) == 2

    assert len(graph.edges[0].evidence) == 2

    assert graph.edges[0].confidence == 0.95
