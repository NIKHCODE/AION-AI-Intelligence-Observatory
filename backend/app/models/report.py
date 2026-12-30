
from pydantic import BaseModel, Field


class ReportEvidence(BaseModel):
    source_title: str
    source_url: str
    evidence: str


class ReportEntity(BaseModel):
    name: str
    entity_type: str
    description: str = ""
    evidence_count: int = 0
    sources: list[ReportEvidence] = Field(default_factory=list)


class ReportRelationship(BaseModel):
    subject: str
    predicate: str
    object: str
    confidence: float
    evidence: list[ReportEvidence] = Field(default_factory=list)


class ReportEvent(BaseModel):
    title: str
    event_type: str = "OTHER"
    date: str | None = None
    entities_involved: list[str] = Field(default_factory=list)
    source_url: str
    evidence: str


class InvestigationReport(BaseModel):
    title: str
    query: str
    generated_at: str
    executive_summary: str
    key_findings: list[str] = Field(default_factory=list)
    entities: list[ReportEntity] = Field(default_factory=list)
    relationships: list[ReportRelationship] = Field(default_factory=list)
    events: list[ReportEvent] = Field(default_factory=list)
    sources: list[ReportEvidence] = Field(default_factory=list)
    limitations: list[str] = Field(default_factory=list)


class ReportRequest(BaseModel):
    query: str = Field(min_length=3, max_length=500)
    total_nodes: int = Field(ge=0)
    total_edges: int = Field(ge=0)
    nodes: list[dict] = Field(default_factory=list)
    edges: list[dict] = Field(default_factory=list)
    investigation_id: str | None = None
