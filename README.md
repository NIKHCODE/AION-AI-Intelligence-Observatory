# AION – AI Intelligence Observatory

**An AI-powered intelligence investigation platform that transforms natural-language queries and unstructured web information into structured, evidence-backed intelligence reports and interactive knowledge graphs.**

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.11%2B-blue?logo=python" alt="Python"/>
  <img src="https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi" alt="FastAPI"/>
  <img src="https://img.shields.io/badge/Next.js-Frontend-black?logo=next.js" alt="Next.js"/>
  <img src="https://img.shields.io/badge/TypeScript-Frontend-blue?logo=typescript" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/Google-Gemini-8E75B2?logo=google" alt="Gemini"/>
  <img src="https://img.shields.io/badge/Testing-Pytest-yellow?logo=pytest" alt="Pytest"/>
</p>

---

## 1. Overview

AION (AI Intelligence Observatory) is a domain-independent intelligence investigation platform designed to help users investigate complex topics by converting natural-language questions into structured intelligence.

Traditional research often involves manually searching multiple websites, reading unstructured documents, identifying relevant organizations and people, connecting information, and preparing reports. AION aims to streamline this process through an integrated AI-assisted investigation pipeline.

A user submits an investigation query. The platform discovers relevant web sources, extracts information using large language models, identifies entities and relationships, resolves duplicate entities, constructs a knowledge graph, and generates a structured intelligence report.

The platform maintains source attribution so that extracted information can be traced back to its supporting evidence.

The initial demonstration focus is strategic technology and semiconductor ecosystem intelligence, while the underlying architecture is designed to support other research and investigation domains.

## 2. Problem Statement

Information relevant to an investigation is often distributed across multiple sources and presented in unstructured formats.

Some of the main challenges include:

- Manually searching and consolidating information from different sources.
- Identifying important entities such as companies, technologies, institutions, and individuals.
- Understanding relationships between entities.
- Detecting duplicate or differently named references to the same entity.
- Maintaining traceability between extracted intelligence and original sources.
- Converting large amounts of collected information into meaningful reports.

AION addresses these challenges by integrating web discovery, LLM-based information extraction, entity resolution, graph construction, persistence, and report generation into one workflow.

## 3. Key Features

### Natural-Language Investigations
Users can submit research and intelligence queries using natural language without manually defining entities or relationships.

### Automated Web Research
Uses Tavily to discover relevant web sources and retrieve information for an investigation.

### LLM-Based Information Extraction
Uses Google's Gemini models to extract structured intelligence, including entities, descriptions, and relationships, from unstructured source content.

### Entity Resolution
Identifies and consolidates duplicate or equivalent entity references to improve consistency across the investigation.

### Knowledge Graph Construction
Uses NetworkX to represent extracted entities as nodes and their relationships as edges.

### Evidence Traceability
Maintains source titles, URLs, and supporting evidence associated with extracted intelligence.

### Intelligence Report Generation
Generates structured reports containing:
- Executive summary
- Key findings
- Identified entities
- Relationships
- Supporting evidence
- Source references
- Investigation limitations

### Persistent Investigation History
Uses SQLite to store investigations, graph data, and generated reports, allowing previously completed investigations to be retrieved.

### Interactive Frontend
Provides dedicated views for investigations, knowledge graphs, intelligence reports, and saved investigation history.

## 4. System Architecture

AION follows a modular client-server architecture. The Next.js frontend communicates with a FastAPI backend through REST APIs.

```mermaid
flowchart TD
    A[User] --> B[Next.js Frontend]
    B --> C[FastAPI REST API]

    C --> D[Investigation Service]
    D --> E[Tavily Search Provider]
    E --> F[Web Sources]

    D --> G[Content Processing]
    G --> H[Gemini Extraction]
    H --> I[Entity Resolution]

    I --> J[Analysis Service]
    J --> K[NetworkX Graph Service]

    K --> L[SQLite Persistence]
    K --> M[Report Generation Service]

    M --> L
    M --> C
    C --> B

    B --> N[Interactive Knowledge Graph]
    B --> O[Intelligence Reports]
    B --> P[Investigation History]
```

### Backend Architecture

The backend is organized into separate modules according to responsibility.

| Module | Responsibility |
|---|---|
| `api/routes/` | REST API endpoints and request handling |
| `core/` | Application configuration and settings |
| `models/` | Pydantic data models and validation |
| `services/` | Investigation, extraction, analysis, graph, persistence, and report logic |
| `tests/` | Automated backend tests |

### Frontend Architecture

The frontend is built with Next.js and TypeScript. It provides the user interface for submitting investigations, exploring graph data, viewing generated reports, and accessing saved investigations.

## 5. Investigation Pipeline

AION processes an investigation through the following stages:

**Stage 1 – Query Submission**

The user enters a natural-language investigation query through the frontend.

**Stage 2 – Source Discovery**

The backend uses the Tavily search provider to discover relevant web sources.

**Stage 3 – Content Processing**

Retrieved source content is processed and prepared for structured information extraction.

**Stage 4 – Intelligence Extraction**

Gemini analyzes the source content and extracts structured entities, descriptions, and relationships.

**Stage 5 – Entity Resolution**

The entity resolution component identifies duplicate or equivalent entities and consolidates references where appropriate.

**Stage 6 – Graph Construction**

NetworkX constructs a knowledge graph from the processed entities and relationships.

**Stage 7 – Persistence**

The resulting investigation and graph data are stored in SQLite.

**Stage 8 – Intelligence Report Generation**

The report service produces a structured report using the investigation graph and its supporting evidence.

**Stage 9 – Visualization**

The frontend displays the knowledge graph, report, sources, and investigation history.

## 6. Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend development and data processing |
| FastAPI | REST API and backend application framework |
| Pydantic | Data validation and structured data models |
| Google Gemini | LLM-based entity and relationship extraction |
| Tavily | Web search and source discovery |
| NetworkX | Knowledge graph construction and graph processing |
| SQLite | Persistent investigation and report storage |
| Next.js | Frontend application framework |
| React | Component-based user interface |
| TypeScript | Type-safe frontend development |
| Tailwind CSS | Frontend styling |
| React Flow | Interactive graph visualization |
| Pytest | Backend automated testing |
| HTTPX | API testing and HTTP client support |
| Git and GitHub | Version control and source code management |

## 7. Software Engineering Principles

AION is developed using software engineering principles to improve maintainability, modularity, reliability, and testability.

### 7.1 Separation of Concerns

Different responsibilities are implemented in separate modules.

For example:
- Search provider handles source discovery.
- Content processor handles retrieved content.
- Gemini extractor handles LLM-based extraction.
- Entity resolution handles entity consolidation.
- Graph service handles graph construction.
- Persistence service handles database operations.
- Report service handles report generation.

This prevents the application from becoming a single large component with tightly coupled responsibilities.

### 7.2 Modularity

The backend is divided into independently maintainable services and components.

Each service exposes a defined interface and can be modified without unnecessarily changing unrelated components.

For example, the search provider and LLM extraction components are separated, making it easier to modify or extend provider integrations.

### 7.3 Abstraction

External integrations and complex operations are accessed through service-level interfaces.

The investigation pipeline does not need to implement the internal details of web searching, LLM communication, or database operations itself.

This reduces dependency between application logic and external technologies.

### 7.4 Encapsulation

Each service manages its own implementation details and exposes only the functionality required by other components.

For example, database operations are handled by the persistence service instead of being duplicated across API routes.

### 7.5 Reusability

Common functionality is implemented in reusable services and models.

Pydantic models define consistent structures for graph data, investigation information, and report objects. These structures can be reused across API routes and processing components.

### 7.6 Data Validation

Pydantic models validate incoming request data and define expected output structures.

This helps enforce consistent data formats and reduces invalid data flowing through the application.

### 7.7 Error Handling and Reliability

The backend uses structured exception handling and appropriate HTTP status codes to handle failures.

Examples include:
- Invalid investigation requests.
- Missing saved investigations.
- Report generation failures.
- External provider and model errors.

The Gemini extraction component also supports model fallback handling when a configured model cannot successfully complete a request.

### 7.8 Test-Driven and Test-Assisted Development

The backend includes automated tests for individual services, data models, graph integrity, and API behavior.

Pytest and HTTPX are used to validate application functionality and catch regressions during development.

Tests are maintained separately from application code under the `backend/tests/` directory.

### 7.9 Persistence and State Management

SQLite provides persistent storage for investigation records, graph data, and generated reports.

This allows users to retrieve previous investigations rather than relying exclusively on temporary in-memory application state.

### 7.10 Maintainability and Documentation

The project uses a structured directory layout, modular services, configuration through environment variables, and technical documentation.

Project requirements and design decisions are documented under the `docs/` directory.

## 8. Project Structure

```text
AION-AI-Intelligence-Observatory/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/
│   │   │       ├── investigations.py
│   │   │       ├── reports.py
│   │   │       └── search.py
│   │   │
│   │   ├── core/
│   │   │   └── config.py
│   │   │
│   │   ├── models/
│   │   │   ├── graph.py
│   │   │   ├── intelligence.py
│   │   │   ├── report.py
│   │   │   └── search.py
│   │   │
│   │   ├── services/
│   │   │   ├── analysis_service.py
│   │   │   ├── content_processor.py
│   │   │   ├── entity_resolution.py
│   │   │   ├── gemini_extractor.py
│   │   │   ├── graph_service.py
│   │   │   ├── investigation_service.py
│   │   │   ├── persistence_service.py
│   │   │   ├── report_service.py
│   │   │   ├── search_provider.py
│   │   │   ├── tavily_extractor.py
│   │   │   └── tavily_provider.py
│   │   │
│   │   └── main.py
│   │
│   ├── tests/
│   ├── requirements.txt
│   └── gemini_live_check.py
│
├── docs/
│   ├── 01-project-charter.md
│   ├── 02-srs.md
│   └── 04-design-decisions.md
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   └── app/
│   ├── package.json
│   ├── package-lock.json
│   └── next.config.ts
│
├── .env.example
├── .gitignore
└── README.md
```

*The structure above highlights the main application components; individual files may evolve as development continues.*

## 9. Installation and Setup

### Prerequisites

Install the following:

- Python 3.11 or later
- Node.js 20.9 or later
- npm
- Git
- Google Gemini API key
- Tavily API key

### Step 1 – Clone the Repository

```bash
git clone https://github.com/NIKHCODE/AION-AI-Intelligence-Observatory.git
cd AION-AI-Intelligence-Observatory
```

### Step 2 – Configure the Backend

```powershell
cd backend

python -m venv .venv

.\.venv\Scripts\Activate.ps1

python -m pip install --upgrade pip

pip install -r requirements.txt
```

Create a `.env` file inside the `backend/` directory and configure the required environment variables.

```env
APP_NAME=AION
APP_ENV=development
DEBUG=True

SEARCH_PROVIDER=tavily

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_supported_gemini_model
GEMINI_FALLBACK_MODELS=your_fallback_model_1,your_fallback_model_2

TAVILY_API_KEY=your_tavily_api_key

DATABASE_URL=sqlite:///./aion.db
```

Use the actual setting names and supported model identifiers from the backend configuration. Never commit real API keys.

Start the backend:

```powershell
uvicorn app.main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### Step 3 – Configure the Frontend

Open a second terminal:

```powershell
cd frontend

npm install
```

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Start the frontend:

```powershell
npm run dev
```

Frontend URL:

```text
http://localhost:3000
```

## 10. API Overview

The backend exposes REST API endpoints for investigation processing and report generation.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check backend health |
| POST | `/api/v1/investigations/search` | Search for investigation sources |
| POST | `/api/v1/investigations/analyze` | Analyze retrieved information |
| POST | `/api/v1/investigations/graph` | Build and persist an investigation graph |
| GET | `/api/v1/investigations` | Retrieve saved investigations |
| GET | `/api/v1/investigations/{investigation_id}` | Retrieve a saved investigation |
| DELETE | `/api/v1/investigations/{investigation_id}` | Delete a saved investigation |
| POST | `/api/v1/reports/generate` | Generate an intelligence report |

For exact request and response schemas, refer to the FastAPI documentation at `/docs`.

## 11. Testing

Automated backend tests are implemented using Pytest.

Run the complete backend test suite:

```powershell
cd backend

.\.venv\Scripts\Activate.ps1

python -m pytest tests/ -v
```

Run an individual test file:

```powershell
python -m pytest tests/test_graph_service.py -v
```

Run tests with coverage if the coverage package is installed:

```powershell
python -m pytest tests/ --cov=app --cov-report=term-missing
```

The test suite covers important areas including:

- API endpoint behavior.
- Investigation and analysis services.
- Content processing.
- Entity resolution.
- Gemini extraction behavior.
- Graph construction and integrity.
- Data model validation.
- Health endpoint behavior.

Live integration tests that require external API credentials should be configured and run separately from isolated tests.

## 12. Security and Configuration

AION uses environment variables to manage external API credentials and application configuration.

Security practices include:

- Keeping API credentials outside source code.
- Excluding `.env` and `.env.local` files through `.gitignore`.
- Using `.env.example` for placeholder configuration.
- Separating application configuration from business logic.
- Validating API inputs through Pydantic models.
- Avoiding exposure of sensitive provider credentials in frontend code.

**Never place Gemini or Tavily secret API keys in frontend environment variables prefixed with `NEXT_PUBLIC_`.**

## 13. Current Development Status

### Implemented

- Natural-language investigation workflow.
- Tavily-based source discovery.
- Gemini-based structured intelligence extraction.
- Entity resolution.
- Knowledge graph construction using NetworkX.
- Evidence and source attribution.
- Structured intelligence report generation.
- SQLite investigation persistence.
- Investigation history retrieval and deletion APIs.
- Backend automated tests.
- Next.js frontend and graph/report views.

### Planned Enhancements

- Event extraction and temporal intelligence.
- Interactive chronological investigation timeline.
- More advanced entity resolution.
- Source credibility and evidence quality scoring.
- Investigation analytics and comparative intelligence.
- Expanded graph exploration capabilities.
- Additional integration and deployment improvements.

These are planned enhancements, not claims of currently implemented functionality.

## 14. Future Scope

AION is intended to evolve into a more comprehensive intelligence investigation platform.

Potential future improvements include temporal event extraction, cross-investigation entity linking, source reliability assessment, automated change detection, and richer intelligence analytics.

The modular architecture provides a foundation for extending the platform without requiring a complete redesign of the existing application.

## 15. Software Development Approach

The project follows an iterative development approach:

1. Requirement identification and project planning.
2. System architecture and design decisions.
3. Modular backend and frontend implementation.
4. Integration of external search and LLM services.
5. Data modeling and persistence implementation.
6. Unit and API testing.
7. Integration testing and debugging.
8. Documentation and incremental feature development.

This approach supports incremental delivery, early validation, and maintainable implementation.

## 16. Author and Repository

**Project:** AION – AI Intelligence Observatory

**Repository:** [NIKHCODE/AION-AI-Intelligence-Observatory](https://github.com/NIKHCODE/AION-AI-Intelligence-Observatory)

**Developer:** Nikhil

---

*Built to transform unstructured information into structured, traceable intelligence.*