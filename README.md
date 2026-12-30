<div align="center">
AION
AI Intelligence Observatory
Turn open-web research into structured, evidence-backed intelligence.
An AI-powered investigation platform that discovers relevant sources, extracts entities and relationships, builds interactive knowledge graphs, and generates structured intelligence reports.
</div>
---
Overview
AION is a full-stack intelligence investigation platform designed to help users explore complex topics through connected evidence rather than isolated search results.
A user submits an investigation query. AION gathers relevant web sources, extracts structured information from their content, resolves entities and relationships, and represents the resulting intelligence as an interactive knowledge graph. The investigation can then be revisited through persistent history and converted into a structured report.
The platform is domain-independent. Its current development and demonstration focus includes strategic technology and the semiconductor ecosystem.
Core capabilities
Natural-language investigations — initiate research using a topic or question.
Web-source discovery — retrieve relevant sources through the configured search provider.
AI-assisted information extraction — use Google Gemini to identify entities, relationships, and supporting evidence from source content.
Knowledge graph construction — represent entities as nodes and their relationships as edges.
Evidence traceability — retain source attribution for extracted entities and relationships.
Interactive graph exploration — inspect graph nodes and relationships in the web interface.
Intelligence reports — generate structured reports containing an executive summary, findings, entities, relationships, sources, and limitations.
Persistent investigation history — store investigations and generated reports in a local SQLite database, then retrieve or delete saved investigations.
Product workflow
```text
Investigation Query
        |
        v
Web Search and Source Collection
        |
        v
Content Extraction
        |
        v
AI-Assisted Intelligence Extraction
        |
        v
Entity and Relationship Processing
        |
        v
Knowledge Graph Construction
        |
        +----------------------+
        |                      |
        v                      v
Interactive Graph       Intelligence Report
        |                      |
        +----------+-----------+
                   |
                   v
          Persistent Storage
```
Technology stack
Layer	Technologies
Frontend	Next.js, React, TypeScript
UI styling	Tailwind CSS
Graph visualization	React Flow (`@xyflow/react`)
Backend	Python, FastAPI, Pydantic
LLM / extraction	Google Gemini
Web search and content retrieval	Tavily
Graph processing	NetworkX
Persistence	SQLite
Testing	Pytest, HTTPX
Architecture
AION uses a modular client-server architecture.
```text
+------------------------------------------------------+
|                    FRONTEND                          |
|                 Next.js / React                      |
|                                                      |
|  Investigations | Knowledge Graph | Reports | Sources|
+---------------------------+--------------------------+
                            |
                       REST / JSON
                            |
+---------------------------v--------------------------+
|                     BACKEND                          |
|                    FastAPI                           |
|                                                      |
|  API Routes                                          |
|      |                                               |
|  Investigation Service                               |
|      |                                               |
|  Search Provider ---- Content Extractor              |
|      |                       |                       |
|      +-----------+-----------+                       |
|                  |                                   |
|          Gemini Extraction                           |
|                  |                                   |
|          Analysis Service                            |
|                  |                                   |
|          Graph Service                               |
|                  |                                   |
|       Report and Persistence Services                |
+---------------------------+--------------------------+
                            |
+---------------------------v--------------------------+
|                    DATA LAYER                        |
|                                                      |
|              SQLite Investigation DB                 |
|       Graph snapshots | Generated reports            |
+------------------------------------------------------+
```
Investigation pipeline
The frontend sends an investigation query to the FastAPI backend.
The backend collects relevant web sources using the configured search provider.
Source content is extracted for downstream analysis.
Gemini processes the extracted content to identify structured intelligence.
The analysis and graph services organize entities, relationships, and evidence into a knowledge graph.
The graph is returned to the frontend and the investigation is persisted in SQLite.
A report can be generated from the graph and saved against the corresponding investigation.
The report generator currently produces a structured report from the available graph evidence. It is designed to keep findings connected to the extracted evidence rather than presenting unsupported conclusions.
Repository structure
```text
AION/
|
+-- backend/
|   +-- app/
|   |   +-- api/
|   |   |   +-- routes/
|   |   |       +-- search.py
|   |   |       +-- investigations.py
|   |   |       +-- reports.py
|   |   +-- core/
|   |   +-- models/
|   |   +-- services/
|   |   +-- main.py
|   +-- tests/
|   +-- requirements.txt
|   +-- .env.example
|
+-- frontend/
|   +-- src/
|   |   +-- app/
|   |       +-- page.tsx
|   +-- package.json
|
+-- README.md
```
The tree highlights the main application areas; individual modules and filenames may evolve as development continues.
Getting started
Prerequisites
Install the following:
Python 3.11 or later
Node.js 20.9 or later and npm
Git
Google Gemini API key
Tavily API key
1. Clone the repository
```bash
git clone https://github.com/<your-username>/AION.git
cd AION
```
Replace the repository URL with the URL of your GitHub repository.
2. Configure the backend
Open a terminal in the backend directory:
```powershell
cd backend
```
Create and activate a virtual environment:
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```
Install the backend dependencies:
```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```
Create a `.env` file in the backend directory. Add your own credentials:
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
Use model identifiers supported by your Google Gemini account. Keep all credentials private.
> **Security:** Never commit `.env`, API keys, tokens, or other secrets to GitHub. The SQLite database file is local application data and should normally remain out of version control.
3. Start the backend
From the `backend` directory, with the virtual environment activated:
```powershell
uvicorn app.main:app --reload
```
The backend should be available at:
API base: `http://127.0.0.1:8000`
Health check: `http://127.0.0.1:8000/health`
Interactive API documentation: `http://127.0.0.1:8000/docs`
The SQLite database is created locally according to `DATABASE_URL`.
4. Configure and start the frontend
Open a second terminal:
```powershell
cd frontend
npm install
```
Create `frontend/.env.local` if it does not already exist:
```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```
Start the Next.js development server:
```powershell
npm run dev
```
Open:
```text
http://localhost:3000
```
Keep both the backend and frontend development servers running while using the application.
API overview
The backend exposes REST endpoints for investigation, history, and report operations.
Method	Endpoint	Purpose
`GET`	`/health`	Check backend health
`POST`	`/api/v1/investigations/search`	Search for investigation sources
`POST`	`/api/v1/investigations/analyze`	Analyze collected source information
`POST`	`/api/v1/investigations/graph`	Build and return an investigation knowledge graph
`GET`	`/api/v1/investigations`	List saved investigations
`GET`	`/api/v1/investigations/{investigation_id}`	Retrieve a saved investigation
`DELETE`	`/api/v1/investigations/{investigation_id}`	Delete a saved investigation
`POST`	`/api/v1/reports/generate`	Generate an intelligence report
The interactive Swagger documentation at `/docs` is the source of truth for the running backend's request and response schemas.
Testing
Backend tests are written with Pytest.
From the `backend` directory:
```powershell
python -m pytest tests/ -v
```
Run a specific test module when debugging:
```powershell
python -m pytest tests/test_persistence_service.py -v
```
The project has passed its backend test suite during development, including tests covering the investigation and persistence work. Run the commands above against your current checkout to verify the exact version you are using.
Current development status
AION is under active development.
Implemented
Investigation query workflow
Web search and source-content extraction
Gemini-based intelligence extraction
Entity and relationship processing
Knowledge graph generation
Evidence references associated with graph data
Interactive knowledge graph interface
Structured intelligence report generation
SQLite persistence for investigations and reports
Investigation history retrieval and deletion endpoints
Backend automated tests
Planned next
Event extraction and chronological intelligence timelines
Stronger entity resolution and graph exploration
Source credibility and duplicate-source analysis
Investigation-level trends and temporal analytics
Further frontend refinement
Deployment and production-readiness improvements
Features listed under Planned next are not represented as completed functionality.
Configuration and security notes
Store API credentials in local environment files.
Do not commit `.env` or `.env.local`.
Do not expose API keys in frontend code or public repositories.
Treat extracted web content as untrusted input.
Review source material before relying on generated intelligence.
The current setup is intended for local development; production deployment requires additional security, access-control, monitoring, and operational configuration.
Contributing
AION is currently being developed as an evolving project. For changes:
Create a feature branch.
Make a focused change.
Add or update tests where appropriate.
Run the backend test suite.
Review the frontend and backend together.
Commit with a descriptive message and open a pull request.
License
No license has been specified yet. Unless a license is added to this repository, all rights are reserved by the copyright holder. Add a `LICENSE` file before inviting reuse or redistribution.
---
<div align="center">
AION — From information to connected intelligence.
</div>