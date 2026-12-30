import pytest
from pydantic import ValidationError

from app.models.intelligence import (
    Entity,
    Relationship,
    Event,
    IntelligenceExtraction
)


def test_valid_entity():
    entity = Entity(
        name="Tata Electronics",
        entity_type="COMPANY",
        description="An Indian electronics manufacturer",
        source_url="https://example.com/article",
        evidence="The article identifies Tata Electronics as the manufacturer."
    )

    assert entity.name == "Tata Electronics"
    assert entity.entity_type == "COMPANY"


def test_invalid_entity_type():
    with pytest.raises(ValidationError):
        Entity(
            name="Tata Electronics",
            entity_type="BUSINESS_THING",
            description="An electronics manufacturer",
            source_url="https://example.com/article",
            evidence="The article identifies the company."
        )


def test_relationship_confidence_must_be_valid():
    with pytest.raises(ValidationError):
        Relationship(
            subject="Tata Electronics",
            predicate="INVESTED_IN",
            object="Semiconductor facility",
            source_url="https://example.com/article",
            evidence="The company invested in the facility.",
            confidence=1.5
        )


def test_extraction_allows_empty_results():
    extraction = IntelligenceExtraction()

    assert extraction.entities == []
    assert extraction.relationships == []
    assert extraction.events == []


def test_valid_event():
    event = Event(
        title="Semiconductor facility investment",
        event_type="INVESTMENT",
        date="2026-01-15",
        entities_involved=["Tata Electronics"],
        source_url="https://example.com/article",
        evidence="The company announced a new investment."
    )

    assert event.event_type == "INVESTMENT"