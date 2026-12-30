# Software Requirements Specification
## AION — AI Intelligence Observatory

## 1. Introduction

### 1.1 Purpose

This document defines the functional and non-functional
requirements of AION.

### 1.2 Product Scope

AION enables users to investigate topics through
AI-assisted web retrieval, structured information extraction,
knowledge graph generation and report generation.

## 2. Functional Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-01 | Users shall be able to submit investigation queries. | High |
| FR-02 | System shall retrieve relevant web sources. | High |
| FR-03 | System shall extract entities and relationships. | High |
| FR-04 | System shall construct a knowledge graph. | High |
| FR-05 | System shall generate evidence-backed reports. | High |
| FR-06 | Users shall be able to ask investigation-specific questions. | High |
| FR-07 | System shall maintain investigation history. | Medium |
| FR-08 | System shall display source metadata and references. | High |

## 3. Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| NFR-01 | API credentials shall never be exposed to the frontend. |
| NFR-02 | Backend modules shall be independently testable. |
| NFR-03 | External service failures shall be handled gracefully. |
| NFR-04 | Generated claims shall be traceable to source evidence. |
| NFR-05 | APIs shall validate incoming requests. |
| NFR-06 | The application shall provide clear error messages. |
| NFR-07 | The interface shall support desktop and mobile screens. |
| NFR-08 | Application configuration shall be environment-based. |

## 4. Constraints

- Initial backend: Python and FastAPI.
- Initial frontend: Next.js and TypeScript.
- Initial LLM provider: Google Gemini.
- Initial search provider: Tavily.
- Initial database: SQLite.
- Initial graph engine: NetworkX.

## 5. Assumptions

- Users provide legitimate investigation queries.
- External APIs may impose usage limits.
- Retrieved web content may be incomplete or unreliable.
- LLM-generated information requires evidence validation.

## 6. Acceptance Criteria

The MVP must complete an investigation workflow
and provide structured outputs with source references.

All critical requirements must have corresponding
test cases before release.