
from pydantic import BaseModel, Field


class GraphEvidence(BaseModel):
    source_title: str
    source_url: str
    evidence: str


class GraphNode(BaseModel):
    id: str
    name: str
    entity_type: str
    description: str
    aliases: list[str] = Field(default_factory=list)
    evidence: list[GraphEvidence] = Field(default_factory=list)


class GraphEdge(BaseModel):
    id: str
    source: str
    target: str
    predicate: str
    confidence: float
    evidence: list[GraphEvidence] = Field(default_factory=list)


class InvestigationGraph(BaseModel):
    query: str
    total_nodes: int
    total_edges: int
    nodes: list[GraphNode] = Field(default_factory=list)
    edges: list[GraphEdge] = Field(default_factory=list)
    investigation_id: str | None = None
