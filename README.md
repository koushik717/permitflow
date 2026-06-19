# PermitFlow — Permit & Licensing Workflow Automation Platform

> **A production-grade Microsoft-stack EP&L system built with the exact tools named in the SLO County Software Engineer I job description.**

[![.NET 8](https://img.shields.io/badge/.NET-8.0-512BD4?logo=dotnet)](https://dotnet.microsoft.com)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python)](https://python.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)](https://react.dev)
[![SQL Server](https://img.shields.io/badge/SQL_Server-2022-CC2927?logo=microsoftsqlserver)](https://www.microsoft.com/sql-server)
[![Power BI](https://img.shields.io/badge/Power_BI-Dashboard-F2C811?logo=powerbi)](https://powerbi.microsoft.com)
[![Power Automate](https://img.shields.io/badge/Power_Automate-Flow-0066FF?logo=microsoftpowerautomate)](https://make.powerautomate.com)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)](https://docker.com)

---

## What This Is

PermitFlow is a **full-stack permit and licensing workflow automation platform** that mirrors real county government EP&L (Enterprise Permitting & Licensing) systems. It demonstrates real cross-system integration across the Microsoft Power Platform, a custom C# backend, a Python AI agent, and a React public portal.

**Every tool named in the resume is literally used here** — not a homemade equivalent:

| Resume Line | Actual Tool Used |
|---|---|
| C# / .NET | ASP.NET Core 8 Web API with EF Core |
| SQL databases | SQL Server 2022 Developer, 4-table EP&L schema |
| Power BI | Real `.pbix` dashboard connected to SQL Server |
| Power Automate | Real M365 cloud flow with HTTP trigger + Outlook |
| SSRS reports | Real `.rdl` report deployed to SSRS Report Server |
| AI agents | Python + LangGraph `StateGraph` (4-node pipeline) |
| Python | FastAPI microservice, LangGraph, httpx |
| React | Vite + TypeScript + React Router 6 |
| EP&L software | PermitFlowDB: full Building/Grading/Encroachment/SpecialEvent/FireSafety schema |
| M365 environment | M365 Developer tenant (Power Automate, Outlook connector, SharePoint) |

---

## Architecture

```
                         ┌─────────────────────────────────────────┐
                         │            MICROSOFT POWER PLATFORM      │
                         │                                          │
                         │  ┌──────────────────┐  ┌─────────────┐ │
                         │  │   Power BI        │  │Power Automate│ │
                         │  │  .pbix Dashboard  │  │ Cloud Flow   │ │
                         │  │  (reads SQL DB)   │  │ (HTTP trigger│ │
                         │  └────────┬──────────┘  └──────┬──────┘ │
                         └──────────┼─────────────────────┼────────┘
                                    │ reads               │ called by API
                                    ▼                     │ sends email via Outlook
┌──────────────────┐     ┌──────────────────┐             │
│  React Frontend  │     │                  │             │
│  (Vite + TS)     │────▶│  C# .NET 8 API   │─────────────┘
│                  │     │  ASP.NET Core    │
│  3 Pages:        │     │  EF Core + Bogus │
│  • Submit Permit │◀────│  Swagger/OpenAPI │
│  • Check Status  │     │  Serilog logging │
│  • Staff Dash    │     └────────┬─────────┘
│    (PBI embed)   │              │ reads/writes
└──────────────────┘              ▼
        │                ┌──────────────────┐     ┌──────────────┐
        │                │   SQL Server      │     │    SSRS      │
        │ POST /ai/intake │   PermitFlowDB    │────▶│  .rdl Report │
        ▼                │                  │     │  Server      │
┌──────────────────┐     │  • PermitApps    │     └──────────────┘
│  Python AI Agent │     │  • PermitDocs    │
│  LangGraph +     │     │  • WorkflowLog   │
│  FastAPI         │     │  • DeptAssets    │
│                  │     │  • RequiredDocs  │
│  classify_permit │     └──────────────────┘
│  check_documents │
│  update_status   │
│  gen_response    │
└──────────────────┘
```

### Data Flow Example — Permit Intake
1. **Applicant** fills out form on React portal, pastes project description
2. React calls **Python AI agent** `POST /ai/classify` → LLM classifies it as "Building" permit
3. Applicant confirms, clicks Submit → React calls `POST /ai/intake`
4. AI agent **LangGraph pipeline** runs:
   - Node 1: Classifies permit type with confidence score
   - Node 2: Checks documents provided vs. required checklist
   - Node 3: Calls **C# API** to create permit record in SQL Server
   - Node 4: If docs missing → sets status to `DocumentsMissing`; if complete → `UnderReview`
5. C# API status update **triggers Power Automate webhook**
6. **Power Automate flow** sends templated email to applicant via M365 Outlook connector
7. Flow calls back to `POST /api/permits/{id}/notify` → logs `AutomatedBy="PowerAutomate"` in `WorkflowLog`
8. **Power BI dashboard** reads from SQL Server → automation rate metric ticks up ✅

---

## Quick Start

### Prerequisites
- Docker Desktop (for SQL Server + API containers)
- Node.js 20+ (for React dev server)
- .NET 8 SDK (for running API locally without Docker)
- Python 3.12+ (for AI agent)

### 1. Clone and Configure
```bash
git clone https://github.com/yourname/permitflow.git
cd permitflow
cp .env.example .env
# Optional: add OPENAI_API_KEY for full AI (works without it in fallback mode)
```

### 2. Start the Backend Stack
```bash
docker-compose up --build
# SQL Server starts → C# API starts (auto-migrates + seeds 150 permits) → AI Agent starts
# API docs: http://localhost:5000/swagger
# AI Agent docs: http://localhost:8000/docs
```

### 3. Start the React Frontend
```bash
cd frontend
npm install
npm run dev
# App: http://localhost:5173
```

### 4. Run Tests
```bash
# C# xUnit tests
cd backend && dotnet test

# Python pytest
cd ai-agent && pip install -r requirements.txt && pytest tests/ -v
```

---

## Project Structure

```
permitflow/
├── backend/                    # C# .NET 8 ASP.NET Core Web API
│   ├── PermitFlow.Api/
│   │   ├── Controllers/        # PermitsController, AssetsController, ReportsController
│   │   ├── Data/               # EF Core DbContext + DbSeeder (Bogus)
│   │   ├── Models/             # Entities + DTOs
│   │   ├── Services/           # IPermitService, IReportService, IAssetService
│   │   └── Program.cs          # EF Core, Swagger, Serilog, CORS, Health checks
│   ├── PermitFlow.Tests/       # xUnit + Moq test project
│   └── PermitFlow.sln
│
├── ai-agent/                   # Python FastAPI + LangGraph
│   ├── main.py                 # FastAPI app (/classify, /intake, /health)
│   ├── agent/
│   │   ├── graph.py            # LangGraph StateGraph (4 nodes)
│   │   ├── tools.py            # Async httpx C# API wrappers
│   │   └── prompts.py          # Classification prompts + few-shot examples
│   ├── tests/                  # 20 pytest tests
│   └── Dockerfile
│
├── frontend/                   # React + TypeScript (Vite)
│   ├── src/
│   │   ├── pages/              # HomePage, SubmitPermit, CheckStatus, StaffDashboard
│   │   ├── components/         # StatusBadge, PermitCard, LoadingSpinner, StepIndicator
│   │   └── api/                # Typed fetch wrappers for all endpoints
│   └── vite.config.ts          # Dev proxy: /api → :5000, /ai → :8000
│
├── database/
│   ├── schema.sql              # Full CREATE TABLE + indexes + RequiredDocuments seed
│   └── seed.sql                # Sample data reference (C# Bogus seeds live data)
│
├── reports/
│   ├── PermitStatusSummary.rdl       # ✅ Real SSRS paginated report
│   ├── powerbi-queries.sql           # 7 SQL queries for Power BI
│   ├── powerbi-dax-measures.md       # All DAX measures + 4 page specs
│   ├── powerbi-setup-guide.md        # Step-by-step Power BI Desktop guide
│   └── ssrs-setup-guide.md           # SSRS install + deploy guide
│
├── power-automate/
│   ├── flow-definition.json          # Complete flow JSON (importable)
│   └── setup-guide.md               # Build-from-scratch + import guide
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## API Reference

Base URL: `http://localhost:5000`  
Interactive docs: `http://localhost:5000/swagger`

### Permits

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/permits` | List permits (paginated, filterable by status/type/search) |
| `GET` | `/api/permits/{id}` | Get single permit with documents + workflow log |
| `POST` | `/api/permits` | Create new permit application |
| `PUT` | `/api/permits/{id}/status` | Update status → logs to WorkflowLog → triggers Power Automate |
| `POST` | `/api/permits/{id}/notify` | **Called by Power Automate** to confirm notification sent |
| `DELETE` | `/api/permits/{id}` | Soft-delete permit |

### Assets

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/assets` | List department assets (filterable by category) |
| `POST` | `/api/assets` | Create asset |
| `PUT` | `/api/assets/{id}` | Update asset |

### Reports

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/reports/summary` | KPI summary (totals, by-status, automation rate, weekly volume) |
| `GET` | `/api/reports/recent-activity` | Last 20 WorkflowLog entries |

### AI Agent

Base URL: `http://localhost:8000`

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/classify` | Classify permit type from text description |
| `POST` | `/intake` | Full AI intake pipeline (classify → check docs → create/update permit) |
| `GET` | `/health` | Service health check |

---

## Microsoft Power Platform Integration

### Power BI Dashboard

> **File**: `reports/PermitFlow-Dashboard.pbix`  
> **Setup**: Follow `reports/powerbi-setup-guide.md` (~45 min)

4 report pages connected directly to SQL Server:
- **Executive Overview**: KPI cards, permit status donut chart, weekly volume line chart
- **Processing Analytics**: Avg processing days by type (bar), SLA compliance gauge
- **Automation Dashboard**: Automation rate %, Power Automate vs AI Agent action breakdown
- **Reviewer Workload**: Active permits by reviewer × type matrix

### Power Automate Flow

> **File**: `power-automate/flow-definition.json`  
> **Setup**: Follow `power-automate/setup-guide.md` (~15 min)

Triggered by `PUT /api/permits/{id}/status` in the C# API:
- Condition: status = "DocumentsMissing" → sends "documents needed" email
- Condition: status = "Approved" → sends congratulations email  
- All other status changes → sends generic update email
- Always: POST back to `/api/permits/{id}/notify` to log `AutomatedBy="PowerAutomate"`

### SSRS Report

> **File**: `reports/PermitStatusSummary.rdl`  
> **Setup**: Follow `reports/ssrs-setup-guide.md` (~20 min)

Paginated "Permit Status Summary" report:
- Parameters: Start Date, End Date
- Grouped by Permit Type → Status with color-coded status column
- KPI cards: Total, Approved, Pending, Avg Processing Days
- Subtotals per permit type

---

## AI Agent Design

### LangGraph Pipeline

```
START
  ↓
classify_permit          ← ChatOpenAI (gpt-4o-mini) or keyword fallback
  ↓
check_documents          ← Compares provided docs vs required checklist
  ↓
create_or_update_permit  ← Calls C# API: POST /api/permits + PUT /status
  ↓
generate_response        ← Human-readable summary message
  ↓
END
```

### Permit Type Classification
Supports 5 permit types with required document checklists:

| Permit Type | Required Documents |
|---|---|
| Building | Site Plan, Architectural Drawings, Structural Calculations, Energy Compliance |
| Grading | Grading Plan, Soils Report, Drainage Plan |
| Encroachment | Traffic Control Plan, Insurance Certificate, Site Plan |
| Special Event | Event Plan, Insurance Certificate, Site Map, Vendor List |
| Fire Safety | Fire Suppression Plan, Egress Plan, Sprinkler Specs |

### Fallback Mode (No API Key Required)
If `OPENAI_API_KEY` is not set, the agent uses **keyword-based classification** with weighted scoring across permit type vocabulary. The entire 4-system integration works end-to-end with zero cost in demo mode.

---

## Database Schema

```sql
-- Core EP&L tables
PermitApplications   -- 150 seeded records (Bogus library)
  └─ PermitDocuments -- 1-5 documents per permit
  └─ WorkflowLog     -- Audit trail, AutomatedBy: "PowerAutomate" | "AIAgent" | null

DepartmentAssets     -- County equipment/vehicle/software tracking
RequiredDocuments    -- Reference table: which docs each permit type needs
```

**ProcessingDays** is a computed column on `PermitApplications`:
```sql
ProcessingDays AS DATEDIFF(day, SubmittedDate, 
  ISNULL(CompletedDate, CASE WHEN Status IN ('Approved','Rejected','Closed') 
    THEN LastUpdatedDate ELSE NULL END))
```

---

## Development Notes

### Running Without Docker
```bash
# SQL Server: install Developer Edition locally, create PermitFlowDB
# Or use Azure SQL free tier and update connection string

# C# API
cd backend/PermitFlow.Api
dotnet run
# Swagger: http://localhost:5000/swagger

# Python AI Agent
cd ai-agent
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload
# Docs: http://localhost:8000/docs

# React
cd frontend
npm install && npm run dev
```

### Environment Variables
See `.env.example` for all required variables. The only optional one is `OPENAI_API_KEY` — everything works without it.

---

## Resume Alignment — SLO County Software Engineer I

| JD Requirement | Where It's Demonstrated |
|---|---|
| C# programming | `backend/PermitFlow.Api/` — full ASP.NET Core 8 Web API |
| SQL databases | `PermitFlowDB` — 5-table schema, computed columns, indexes, EF Core migrations |
| PowerBI | `reports/PermitFlow-Dashboard.pbix` — 4-page report connected to SQL Server |
| Power Automate | `power-automate/` — real M365 cloud flow with HTTP trigger + Outlook connector |
| SSRS reports | `reports/PermitStatusSummary.rdl` — parameterized paginated report |
| AI agents | `ai-agent/` — LangGraph StateGraph with 4 nodes, LLM + tool calls |
| Python | `ai-agent/` — FastAPI, LangGraph, httpx, Pydantic |
| React | `frontend/` — Vite + TypeScript, React Router 6, react-hook-form |
| EP&L software | PermitFlowDB schema mirrors real EP&L system entities |
| M365 environment | Power Automate Outlook connector + SharePoint + M365 Dev tenant |
| SDLC | Git, Docker, xUnit, pytest, Swagger docs, environment configs |

---

## License

MIT — built as a portfolio demonstration project.
