
from typing import Literal

from pydantic import BaseModel, Field, HttpUrl


class Entity(BaseModel):
    name: str = Field(min_length=2)

    entity_type: Literal[
        "PERSON",
        "ORGANIZATION",
        "COMPANY",
        "COUNTRY",
        "LOCATION",
        "TECHNOLOGY",
        "PRODUCT",
        "GOVERNMENT_BODY",
        "OTHER"
    ]

    description: str
    source_url: HttpUrl
    evidence: str = Field(min_length=10)


class Relationship(BaseModel):
    subject: str
    predicate: str
    object: str
    source_url: HttpUrl
    evidence: str = Field(min_length=10)
    confidence: float = Field(ge=0.0, le=1.0)


class Event(BaseModel):
    title: str

    event_type: Literal[
        "INVESTMENT",
        "PARTNERSHIP",
        "ACQUISITION",
        "PRODUCT_LAUNCH",
        "POLICY_CHANGE",
        "RESEARCH_DEVELOPMENT",
        "EXPANSION",
        "OTHER"
    ]

    date: str | None = None
    entities_involved: list[str] = Field(default_factory=list)
    source_url: HttpUrl
    evidence: str = Field(min_length=10)


class IntelligenceExtraction(BaseModel):
    entities: list[Entity] = Field(default_factory=list)
    relationships: list[Relationship] = Field(default_factory=list)
    events: list[Event] = Field(default_factory=list)


class SourceIntelligence(BaseModel):
    source_title: str
    source_url: HttpUrl
    extraction_status: Literal["success", "failed"]
    intelligence: IntelligenceExtraction | None = None
    error: str | None = None


class InvestigationAnalysisResponse(BaseModel):
    query: str
    total_sources: int
    successful_analyses: int
    failed_analyses: int
    sources: list[SourceIntelligence] = Field(default_factory=list)
