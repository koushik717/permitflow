# PermitFlow — Architecture Documentation

## System Overview

PermitFlow is a multi-tier, multi-platform permit/licensing workflow automation system that integrates five distinct technology layers:

1. **Public Portal** — React + TypeScript frontend (citizen-facing)
2. **Backend API** — C# .NET 8 ASP.NET Core (business logic + integration hub)
3. **Database** — SQL Server 2022 (EP&L data persistence)
4. **Power Platform** — Power BI + Power Automate (Microsoft M365)
5. **AI Agent** — Python LangGraph microservice (intelligent intake)

---

## Component Architecture

### C# .NET 8 Web API

```
PermitFlow.Api/
├── Program.cs                  ← Composition root
│                                  EF Core, Serilog, Swagger, CORS
│                                  HttpClient (Power Automate)
│                                  Health checks
│
├── Controllers/
│   ├── PermitsController       ← GET/POST/PUT /api/permits
│   │                              PUT /status → fires Power Automate
│   │                              POST /notify ← called BY Power Automate
│   ├── AssetsController        ← CRUD /api/assets
│   └── ReportsController       ← GET /api/reports/summary + /recent-activity
│
├── Services/
│   ├── PermitService           ← Business logic, EF Core queries
│   ├── ReportService           ← Aggregate calculations
│   └── AssetService            ← Asset CRUD
│
├── Data/
│   ├── PermitFlowDbContext     ← EF Core DbContext
│   └── DataSeeder              ← Bogus faker: 150 permits + logs
│
└── Models/
    ├── Entities/               ← EF Core entities (DB-level)
    └── DTOs/                   ← Request/Response objects (API-level)
```

**Key design decisions:**
- Service layer isolates business logic from controllers (testable with Moq)
- DTOs prevent over-posting and decouple API contract from DB schema
- Soft deletes (`IsDeleted`) preserve audit history
- `ProcessingDays` is a computed column — no duplication between app and DB logic

### Python LangGraph AI Agent

```
ai-agent/
├── main.py
│   ├── POST /classify          ← Single-node classification
│   └── POST /intake            ← Full pipeline invocation
│
├── agent/
│   ├── graph.py                ← LangGraph StateGraph
│   │   ┌─────────────────────────────────────────┐
│   │   │  START                                   │
│   │   │    ↓                                     │
│   │   │  classify_permit                         │
│   │   │  (LLM: gpt-4o-mini or keyword fallback) │
│   │   │    ↓                                     │
│   │   │  check_documents                         │
│   │   │  (required docs checklist per type)      │
│   │   │    ↓                                     │
│   │   │  create_or_update_permit                 │
│   │   │  (httpx → C# API: POST then PUT)         │
│   │   │    ↓                                     │
│   │   │  generate_response                       │
│   │   │  (human-readable summary)                │
│   │   │    ↓                                     │
│   │   │  END                                     │
│   │   └─────────────────────────────────────────┘
│   ├── tools.py                ← Async httpx wrappers for C# API
│   └── prompts.py              ← System prompt + 10 few-shot examples
│
└── tests/                      ← 20 pytest tests
```

**Fallback mode:** When `OPENAI_API_KEY` is unset, `classify_permit` uses a weighted keyword scoring algorithm across permit type vocabulary. Zero cost, works offline.

### React Frontend

```
frontend/src/
├── App.tsx                     ← Router, Nav, Layout
├── pages/
│   ├── HomePage.tsx            ← Hero + live stats + feature cards
│   ├── SubmitPermitPage.tsx    ← 3-step wizard + AI analysis + doc checklist
│   ├── CheckStatusPage.tsx     ← Search + timeline + document status
│   └── StaffDashboardPage.tsx  ← KPIs + Power BI embed + activity feed
├── components/
│   ├── StatusBadge             ← Color-coded permit status
│   ├── PermitCard              ← Reusable permit summary card
│   ├── LoadingSpinner          ← Glassmorphism loading state
│   └── StepIndicator           ← Multi-step form progress
└── api/
    ├── client.ts               ← Typed fetch wrapper
    ├── permits.ts              ← Permit CRUD
    ├── reports.ts              ← Summary + activity
    └── aiAgent.ts              ← Classify + intake
```

**Vite proxy configuration:**
- `/api/*` → `http://localhost:5000` (C# API, no CORS issues in dev)
- `/ai/*` → `http://localhost:8000` (Python agent)

---

## Data Flow

### Permit Submission (AI Path)

```
Applicant (Browser)
  │
  │ 1. Fill form (applicant info + description)
  ▼
React Frontend
  │
  │ 2. POST /ai/classify {description}
  ▼
Python AI Agent → LLM / keyword match
  │
  │ 3. Returns {permit_type, confidence}
  ▼
React Frontend
  │
  │ 4. User confirms, checks document boxes
  │ 5. POST /ai/intake {all fields + documents_provided}
  ▼
Python AI Agent (LangGraph StateGraph)
  │
  ├── classify_permit → permit_type confirmed
  ├── check_documents → missing_documents: ["Energy Compliance"]
  ├── create_or_update_permit → POST /api/permits → permit_id: 151
  │                          → PUT /api/permits/151/status → "DocumentsMissing"
  └── generate_response → "Your Building permit is submitted..."
  │
  │ 6. {permit_id: 151, status: "DocumentsMissing", missing: [...], message}
  ▼
React Frontend → Success screen with permit ID

MEANWHILE in C# API (step 5.5):
  PUT /api/permits/151/status
    → Writes WorkflowLog (AutomatedBy="AIAgent")
    → POST {PowerAutomate WebhookUrl} {permitId, email, newStatus}
    ▼
  Power Automate Cloud Flow (M365 tenant)
    → Condition: status = "DocumentsMissing" → TRUE
    → Send email via Outlook connector to applicant
    → POST http://api:8080/api/permits/151/notify
      → Writes WorkflowLog (AutomatedBy="PowerAutomate") ✓

MEANWHILE in Power BI (continuous):
  SELECT ... FROM PermitApplications, WorkflowLog
  → Automation Rate % ticks up ✓
```

### Status Change (Manual Review Path)

```
Reviewer (Internal Staff Portal)
  │
  │ PUT /api/permits/{id}/status {status: "Approved"}
  ▼
C# PermitService.UpdateStatus()
  │
  ├── Write WorkflowLog (PerformedBy = reviewer name, AutomatedBy = null)
  ├── Update PermitApplication.Status + LastUpdatedDate
  └── POST to Power Automate webhook
      → Flow sends approval email to applicant
      → Flow POSTs /notify → logs AutomatedBy="PowerAutomate"
```

---

## Database Design

### Entity Relationship Diagram

```
PermitApplications (1) ──< PermitDocuments (*)
        │
        └──< WorkflowLog (*)

DepartmentAssets (standalone)
RequiredDocuments (reference/lookup)
```

### Key Design Decisions

| Decision | Rationale |
|---|---|
| `ProcessingDays` computed column | Single source of truth; updates automatically; no sync bug risk |
| `IsDeleted` soft delete | Preserve audit trail; GDPR-compliant; easy restore |
| `AutomatedBy` in `WorkflowLog` | Directly measures automation coverage for Power BI metric |
| `RequiredDocuments` reference table | AI agent and frontend both query this; no hard-coded lists in two places |
| Indexes on `Status`, `PermitType`, `SubmittedDate` | Power BI and API filtered queries are fast even with 100k+ records |

---

## Power Platform Integration

### Power Automate Connection Point

```
C# API (PermitService.UpdateStatus)
    ↓
HttpClient.PostAsJsonAsync(webhookUrl, payload)
    ↓
Power Automate HTTP Request Trigger
    ↓
Condition branches → Outlook email
    ↓
HTTP action → POST /api/permits/{id}/notify
    ↓
WorkflowLog.AutomatedBy = "PowerAutomate"
```

The webhook URL is stored in `appsettings.json → PowerAutomate:WebhookUrl`. If empty, the API logs a warning and skips — the rest of the system functions normally.

### Power BI Connection Point

Power BI Desktop connects directly to SQL Server via the **Import** mode. The 7 named queries (see `reports/powerbi-queries.sql`) are refreshed on demand or on a schedule in Power BI Service. The `ProcessingDays` computed column and `WorkflowLog.AutomatedBy` field feed the core dashboard metrics.

---

## Security Notes

> This is a demo/portfolio project. Production deployments would add:

- **Authentication**: ASP.NET Core Identity or Azure AD B2C for the React portal; Windows Auth or Azure AD for staff dashboard
- **Authorization**: Role-based (Public: submit only; Staff: full CRUD; Admin: delete, reports)
- **Power Automate webhook**: Store SAS URL in Azure Key Vault; use `X-API-Key` header validation
- **SQL Server**: Use a dedicated app user (not SA) with least-privilege grants
- **CORS**: Restrict to specific frontend origins in production
- **Power BI embed**: Use Secure Embed (service principal auth) instead of "Publish to Web" for internal staff dashboards

---

## Performance Characteristics

With 150 seeded records, all queries are instant. At county scale (estimate: 5,000-50,000 active permits/year):

| Query | Expected Performance |
|---|---|
| GET /api/permits (paginated 20) | < 50ms (indexed Status + SubmittedDate) |
| GET /api/reports/summary | < 200ms (aggregation on indexed columns) |
| Power BI refresh (Import mode) | 2-10 seconds (full dataset pull, ~50k rows) |
| LangGraph classify pipeline | ~2-3 seconds (LLM), < 100ms (keyword fallback) |
| Power Automate flow execution | 5-30 seconds (Outlook connector latency) |

---

## Deployment Topology

```
[Docker Host]
├── permitflow-sqlserver  :1433
├── permitflow-api        :5000 → :8080
└── permitflow-ai-agent   :8000

[Developer Machine]
├── Power BI Desktop       (connects to :1433)
├── React Dev Server       :5173 → proxies /api, /ai

[M365 Developer Tenant]
├── Power Automate         (cloud flow, free tier)
└── Outlook                (email connector)

[Power BI Service]
└── Personal Workspace     (published .pbix, Publish to Web)
```
