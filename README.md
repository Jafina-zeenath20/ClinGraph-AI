# ClinGraph AI — Healthcare Graph RAG Platform

**ClinGraph AI** is a completely free, open-source **Healthcare Graph RAG (Retrieval-Augmented Generation)** platform that connects structured electronic health records (EHR) with unstructured clinical documents using a **Neo4j Knowledge Graph**, local **384-dimensional vector embeddings** (`all-MiniLM-L6-v2`), and **Groq Cloud LLM** inference.

> **Disclaimer:** ClinGraph AI is an investigational clinical decision-support MVP using **synthetic patient data only**. It is not intended for autonomous clinical diagnosis, prescribing, or treatment decisions.

---

## Table of Contents

1. [What Problem Does ClinGraph AI Solve?](#1-what-problem-does-clingraph-ai-solve)
2. [Core Features](#2-core-features)
3. [System Architecture](#3-system-architecture)
4. [Zero-Cost Technology Stack](#4-zero-cost-technology-stack)
5. [Neo4j Knowledge Graph Schema](#5-neo4j-knowledge-graph-schema)
6. [Context Fusion & Clinical Safety Guardrails](#6-context-fusion--clinical-safety-guardrails)
7. [Project Structure](#7-project-structure)
8. [Getting Started](#8-getting-started)
9. [Environment Configuration](#9-environment-configuration)
10. [REST API Reference](#10-rest-api-reference)
11. [Built-In Verification Scenarios](#11-built-in-verification-scenarios)

---

## 1. What Problem Does ClinGraph AI Solve?

Clinical patient information is fragmented across two incompatible worlds:
- **Structured EHR tables:** Diagnoses (ICD-10), active vs. discontinued prescriptions, severe drug allergies, and timestamped laboratory observations (LOINC).
- **Unstructured medical narratives:** Discharge summaries, specialist consultation notes, and lab reports.

Standard vector-only RAG pipelines break down on clinical queries because they:
1. **Confuse historical notes with current prescriptions** (e.g., citing a self-reported medication from a consult note even when the EHR marks it `DISCONTINUED`).
2. **Lose multi-hop clinical relationships** between `Patient -> Condition -> Medication -> Allergy`.
3. **Treat stale laboratory measurements as current** without checking specimen age.
4. **Blend verified EHR facts with unverified narrative text** without clear provenance or page citations.

**ClinGraph AI** solves this by uniting **Neo4j graph traversal** and **cosine vector retrieval** through a dedicated **Context Fusion Engine** before generating an auditable, 9-section clinical response.

---

## 2. Core Features

- **Patient Registry & Clinical Profiles (`PatientManagementView`)**: Register synthetic patients and view verified conditions, active/discontinued medications, allergies, and lab history.
- **Clinical Document Ingestion (`DocumentManagementView`)**: Upload or paste clinical notes/PDF text, automatically split passages into overlapping chunks (~400 chars, 80-char overlap), extract entity mentions, and index 384-dimensional embeddings.
- **Interactive Knowledge Graph Explorer (`KnowledgeGraphExplorer`)**: Visualize each patient's clinical subgraph with **Cytoscape.js**, inspect node metadata, view/download `neo4j/seed_graph.cypher`, and seed a live Neo4j instance.
- **Graph RAG Clinical Assistant (`GraphRagAssistantView`)**:
  - Combines Cypher neighborhood retrieval with configurable cosine-similarity thresholding (`0.10`–`0.25`).
  - Produces a clean **9-section structured clinical output** with zero raw Cypher or vector noise.
  - Includes a separate **Developer Diagnostics** tab (`/api/rag/debug`) exposing parameterized Cypher queries, raw chunk similarity scores, and latency metrics.
- **Google Sheets Synchronization (`GoogleSheetsView`)**: Manual sync workflow reconciling spreadsheet patient records into the graph without duplicating existing entities.
- **Runtime Configuration (`SettingsModal`)**: Configure Groq Cloud model selection, API keys, Neo4j Bolt URI, and Google Sheets ID directly from the UI.

---

## 3. System Architecture

```text
                       ┌──────────────────────────────────────┐
                       │         User Clinical Query          │
                       └──────────────────┬───────────────────┘
                                          │
                  ┌───────────────────────┴───────────────────────┐
                  ▼                                               ▼
 ┌─────────────────────────────────┐             ┌─────────────────────────────────┐
 │ Path A: Structured Graph Search │             │ Path B: Semantic Vector Search  │
 │ - Neo4j / In-Memory Graph       │             │ - 384-dim all-MiniLM-L6-v2      │
 │ - Cypher Patient Subgraph       │             │ - Cosine Similarity Threshold   │
 │ - Verified EHR Entities:        │             │ - Unstructured Document Chunks: │
 │   Conditions, Meds, Allergies,  │             │   Discharge Summaries & Notes   │
 │   Timestamped Lab Observations  │             │   with Source & Page Numbers    │
 └────────────────┬────────────────┘             └────────────────┬────────────────┘
                  └───────────────────────┬───────────────────────┘
                                          ▼
                       ┌──────────────────────────────────────┐
                       │      Context Fusion Safety Layer     │
                       │ - Deduplicates conditions & records  │
                       │ - Separates ACTIVE vs DISCONTINUED   │
                       │ - Flags EHR vs Note contradictions   │
                       │ - Alerts on SEVERE drug allergies    │
                       │ - Flags outdated labs (> 90 days)    │
                       └──────────────────┬───────────────────┘
                                          ▼
                       ┌──────────────────────────────────────┐
                       │   Groq Cloud LLM (max_tokens = 512)  │
                       │   + Grounded Synthesis Fallback      │
                       └──────────────────┬───────────────────┘
                                          ▼
                       ┌──────────────────────────────────────┐
                       │  9-Section Structured Clinical JSON  │
                       └──────────────────────────────────────┘
```

---

## 4. Zero-Cost Technology Stack

| Layer | Technology | License / Tier |
|---|---|---|
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide Icons | Open Source |
| **Graph Visualization** | Cytoscape.js | Open Source |
| **Full-Stack App Server** | Node.js, Express, `tsx`, `neo4j-driver` | Open Source |
| **Python Backend (Docker)** | FastAPI, Pydantic, LangChain (`langchain-groq`, `langchain-neo4j`), PyMuPDF | Open Source |
| **Knowledge Graph & Vector Store** | Neo4j Community Edition (`5.20-community`) + In-Memory Graph Buffer | Open Source |
| **Embeddings** | `sentence-transformers/all-MiniLM-L6-v2` (384-dim, local) | 100% Local / Free |
| **LLM Inference** | Groq Cloud API (`qwen/qwen3.8-27b`, `openai/gpt-oss-120b`, `llama-3.3-70b-versatile`) | Free Tier |
| **Spreadsheet Sync** | Google Sheets API v4 | Free Tier |

No paid vector databases (no Pinecone) or paid LLM APIs (no OpenAI) are required.

---

## 5. Neo4j Knowledge Graph Schema

### Node Labels
- `Patient` (`patient_id`, `name`, `age`, `gender`, `record_status`, `source_record_id`)
- `Condition` (`condition_id`, `patient_id`, `name`, `icd10_code`, `clinical_status`, `verification_status`, `onset_date`)
- `Medication` (`medication_id`, `patient_id`, `name`, `dosage`, `frequency`, `route`, `medication_status`, `prescribed_date`, `prescriber`)
- `Allergy` (`allergy_id`, `patient_id`, `allergen`, `category`, `severity`, `reaction`, `record_status`)
- `Observation` (`observation_id`, `patient_id`, `code`, `analyte_name`, `value`, `unit`, `reference_range`, `interpretation`, `observation_date`)
- `Document` (`document_id`, `patient_id`, `title`, `document_type`, `file_name`, `total_pages`, `total_chunks`)
- `DocumentChunk` (`chunk_id`, `document_id`, `patient_id`, `page_number`, `chunk_index`, `text`, `embedding`, `source_document`, `extraction_status`)

### Relationships
```cypher
(Patient)-[:HAS_CONDITION]->(Condition)
(Patient)-[:HAS_MEDICATION_RECORD]->(Medication)
(Patient)-[:HAS_ALLERGY]->(Allergy)
(Patient)-[:HAS_OBSERVATION]->(Observation)
(Patient)-[:HAS_DOCUMENT]->(Document)
(Document)-[:HAS_CHUNK]->(DocumentChunk)
(DocumentChunk)-[:MENTIONS]->(Condition)
(DocumentChunk)-[:REFERENCES]->(Medication)
```

---

## 6. Context Fusion & Clinical Safety Guardrails

1. **Medication Lifecycle Partitioning**: Strictly separates `ACTIVE` medications from `DISCONTINUED` and `HISTORICAL` prescriptions so stopped drugs are never presented as current therapy.
2. **Contradiction Detection**: Flags discrepancies (e.g., if a clinical document mentions a patient taking `Lisinopril` while the EHR marks `Lisinopril` as `DISCONTINUED`) rather than discarding either source.
3. **Severe Allergy Alerts**: Evaluates patient allergies (e.g., `Penicillin G` anaphylaxis, `Aspirin & NSAIDs` bronchospasm) against retrieved document mentions and surfaces high-severity alerts.
4. **Temporal Lab Validity (`> 90 days`)**: Calculates specimen age and marks older lab findings as `OUTDATED`, advising repeat testing before clinical decisions.
5. **Groq Token Clamping & Explicit Error Handling**:
   - Enforces `max_tokens = 512` across all Groq requests.
   - Never silently replaces LLM API failures with raw retrieval text; returns structured `HTTP 422` JSON diagnostics when credentials fail.
6. **9-Section Structured Clinical Output**:
   1. Clinical Summary
   2. Active Conditions
   3. Medication Records (Active vs. Discontinued)
   4. Allergy Alerts
   5. Laboratory Findings
   6. Relevant Document Evidence (with similarity score & page number)
   7. Clinical Considerations & Safety Alerts
   8. Evidence Limitations & Gaps
   9. Supporting Sources & Citations

---

## 7. Project Structure

```text
.
├── server.ts                          # Full-stack Express server, Context Fusion, Vector Search, & Vite middleware
├── src/
│   ├── App.tsx                        # Main React application shell & tab router
│   ├── types/clinical.ts              # TypeScript interfaces for graph nodes & 9-section RAG response
│   └── components/
│       ├── DashboardView.tsx          # System KPI overview & architecture telemetry
│       ├── PatientManagementView.tsx  # Patient registration & EHR profile inspector
│       ├── DocumentManagementView.tsx # Document ingestion, chunking, & embedding viewer
│       ├── KnowledgeGraphExplorer.tsx # Interactive Cytoscape.js graph & Cypher seeder
│       ├── GraphRagAssistantView.tsx  # 9-section clinical chat, 8 test scenarios, & diagnostics tab
│       ├── GoogleSheetsView.tsx       # Google Sheets sync & reconciliation log
│       ├── Header.tsx                 # Top navigation bar
│       └── SettingsModal.tsx          # Groq, Neo4j, and Google Sheets configuration modal
├── backend/                           # Python FastAPI + LangChain microservice
│   ├── main.py                        # FastAPI entrypoint
│   ├── requirements.txt               # Python dependencies
│   ├── Dockerfile                     # Backend container image
│   └── app/
│       ├── api/endpoints.py           # FastAPI routes
│       ├── core/config.py             # Pydantic settings (GROQ_MAX_TOKENS=512, MiniLM-L6-v2)
│       ├── database/neo4j_client.py   # Neo4j driver wrapper
│       ├── graph/                     # Schema models, ingestion, and Cypher queries
│       ├── integrations/google_sheets/# Google Sheets API client
│       └── rag/                       # Context fusion, prompts, retrievers, and hybrid chain
├── neo4j/
│   ├── constraints.cypher             # Uniqueness constraints
│   ├── indexes.cypher                 # Property & 384-dim cosine vector indexes
│   └── seed_graph.cypher              # Master synthetic clinical seed script
├── data/
│   ├── documents/sample_discharge_summary.txt
│   └── synthetic/                     # Synthetic patient JSON & CSV records
├── scripts/
│   ├── seed_data.py                   # Seed Neo4j database via Python
│   └── sync_sheets.py                 # CLI Google Sheets sync utility
├── docker-compose.yml                 # Neo4j 5.20 Community + FastAPI backend stack
├── package.json                       # Node scripts & dependencies
└── .env.example                       # Environment template (no secrets)
```

---

## 8. Getting Started

### Option A: Full-Stack Web App (Node.js + Vite on Port 3000)

The Express server (`server.ts`) runs both the Graph RAG API and the React frontend, using an in-memory clinical graph buffer by default and optionally connecting to a live Neo4j instance when available.

#### Prerequisites
- Node.js 20+
- Optional: Free Groq Cloud API key from [console.groq.com](https://console.groq.com/keys) *(if omitted, deterministic grounded synthesis is used)*

#### Installation & Run
```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Edit .env to add GROQ_API_KEY and optional NEO4J_URI / NEO4J_PASSWORD

# 3. Start development server (Express + Vite on port 3000)
npm run dev
```

Open `http://localhost:3000` in your browser.

#### Production Build
```bash
npm run lint
npm run build
NODE_ENV=production npm start
```

---

### Option B: Neo4j Community + Python FastAPI Backend (Docker Compose)

#### Prerequisites
- Docker & Docker Compose

#### Steps
```bash
# 1. Create environment file
cp .env.example .env

# 2. Start Neo4j Community Edition & FastAPI backend
docker-compose up -d

# 3. Seed synthetic patients, conditions, meds, allergies, labs, & chunks
docker-compose exec backend python scripts/seed_data.py
```

Access:
- **Neo4j Browser**: `http://localhost:7474` (User: `neo4j`, Password: `password`)
- **FastAPI OpenAPI Docs**: `http://localhost:8000/docs`
- **Web App**: `http://localhost:3000` (runs `npm run dev` and connects to `bolt://localhost:7687`)

---

## 9. Environment Configuration

Copy `.env.example` to `.env` (never commit `.env` or put live secrets in `.env.example`):

```ini
# Groq Cloud API (Free Tier)
GROQ_API_KEY="gsk_your_groq_api_key_here"
GROQ_MODEL="qwen/qwen3.8-27b"

# Neo4j Community Edition
NEO4J_URI="bolt://localhost:7687"
NEO4J_USERNAME="neo4j"
NEO4J_PASSWORD="password"

# Google Sheets Sync (Optional)
GOOGLE_SHEETS_SPREADSHEET_ID=""
GOOGLE_APPLICATION_CREDENTIALS=""
```

> **Note on Groq Models:** Different Groq accounts have different active model entitlements (such as `qwen/qwen3.8-27b`, `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `llama-3.3-70b-versatile`, or `llama-3.1-8b-instant`). If a requested model is unavailable on a valid key, ClinGraph AI automatically resolves an enabled chat model on your account while preserving `max_tokens = 512`.

---

## 10. REST API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Server health check, active port, and configured model |
| `GET` | `/api/stats` | Node/relationship counts and active embedding/LLM info |
| `GET` | `/api/patients` | List all registered patients |
| `GET` | `/api/patients/:id` | Full clinical profile (conditions, meds, allergies, labs, documents) |
| `POST` | `/api/patients` | Register a new synthetic patient |
| `GET` | `/api/documents` | List ingested documents and embedded chunks |
| `POST` | `/api/documents/upload` | Ingest, chunk, extract mentions, and embed a clinical document |
| `GET` | `/api/graph/:patientId` | Return Cytoscape.js `{ nodes, edges }` for the patient subgraph |
| `POST` | `/api/rag/chat` | Execute Context Fusion + Groq LLM and return the 9-section clinical JSON |
| `POST` | `/api/rag/debug` | Developer diagnostics: parameterized Cypher, latency, and raw vector scores |
| `POST` | `/api/rag/query` | Backwards-compatible Graph RAG endpoint with citations & relationships |
| `POST` | `/api/sheets/sync` | Trigger Google Sheets synchronization audit |
| `GET` / `POST` | `/api/settings` | Read or update Groq, Neo4j, and Google Sheets runtime settings |
| `GET` | `/api/neo4j/status` | Check live Neo4j Bolt connectivity and node counts |
| `GET` / `POST` | `/api/neo4j/script` & `/seed` | Fetch or execute `neo4j/seed_graph.cypher` |

---

## 11. Built-In Verification Scenarios

In the **Graph RAG Assistant** tab, 8 pre-configured scenario buttons validate clinical safety behavior:

1. **Active Medications (`PT-1001`)**: Verifies Metformin & Lisinopril active regimens.
2. **Discontinued Meds (`PT-1002`)**: Confirms stopped Lisinopril is separated from current therapy.
3. **Severe Allergy Alert (`PT-1001`)**: Highlights Penicillin G anaphylaxis & beta-lactam risk.
4. **Outdated Labs >90d (`PT-1001`)**: Flags historical lab results requiring repeat testing.
5. **Conflicting Records (`PT-1002`)**: Surfaces contradiction between Cardiology Consult note and EHR `DISCONTINUED` status.
6. **No Relevant Chunks (`PT-1003`)**: Tests cosine similarity threshold filtering (`>= 0.15`–`0.25`) on unrelated topics.
7. **Groq Failure Test (`PT-1001`)**: Sends an invalid key to verify `HTTP 422` error surfacing with no silent fallback.
8. **Graph RAG Diagnostics (`PT-1002`)**: Inspects parameterized Cypher queries and 384-dim cosine chunk scores.
