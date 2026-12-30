# Architecture Decision Records

## ADR-001: Modular Monolith

Status: Accepted

### Context
The application requires multiple components:
search, extraction, LLM integration, graph generation,
report generation and persistence.

### Alternatives
1. Modular monolith
2. Microservices

### Decision
Use a modular monolith.

### Rationale
- Simpler development and deployment.
- Lower infrastructure overhead.
- Easier local debugging.
- Supports clear module boundaries.
- Suitable for the expected MVP workload.

### Trade-offs
- Modules share one deployment lifecycle.
- Scaling individual components independently is harder.

### Consequences
Each component must have a clearly defined responsibility
and communicate through explicit interfaces.

## ADR-002: Search Provider Abstraction

Status: Accepted

### Context
The application needs external search capabilities.
Provider-specific implementations should not be coupled
to the investigation workflow.

### Alternatives
1. Direct provider integration in API routes.
2. Provider abstraction with interchangeable adapters.

### Decision
Use a SearchProvider protocol and provider adapters.

### Rationale
- Reduces coupling.
- Supports provider replacement.
- Enables mock-based testing.
- Makes the investigation service independent
  of external search implementation.

### Trade-offs
- Introduces an additional abstraction layer.
- Requires consistent data normalisation.

### Testing
A mock provider is used to verify the search workflow
without requiring external API credentials.