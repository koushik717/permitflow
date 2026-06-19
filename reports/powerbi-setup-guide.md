# Power BI Desktop Setup Guide
## PermitFlow EP&L Dashboard — Step-by-Step

> **Time required**: ~45 minutes to build all 4 report pages

---

## Prerequisites
- [ ] SQL Server Developer Edition running locally (or Azure SQL connection string)
- [ ] PermitFlowDB database created and seeded (run `database/schema.sql` then start the C# API to auto-seed)
- [ ] Power BI Desktop installed (free): https://powerbi.microsoft.com/desktop

---

## Step 1: Connect to SQL Server

1. Open **Power BI Desktop**
2. Click **Get Data** → **SQL Server**
3. Server: `localhost` (or your Azure SQL server name)
4. Database: `PermitFlowDB`
5. Data Connectivity mode: **Import** (not DirectQuery — avoids latency for this demo)
6. Authentication: **Windows** (local) or **Database** with SA credentials
7. Click **OK**

---

## Step 2: Load the 7 Named Queries

In the Navigator dialog, click **Transform Data** (do NOT click Load directly).

In **Power Query Editor**, for each query below:
1. Click **New Source** → **Blank Query**
2. Click **Advanced Editor**
3. Paste the SQL from `reports/powerbi-queries.sql`
4. Rename the query in the sidebar

| Query Name | SQL Query from File |
|---|---|
| `Permits by Status` | Query 1 |
| `Weekly Volume` | Query 2 |
| `Avg Processing Time` | Query 3 |
| `Automation Rate` | Query 4 |
| `Permit Detail` | Query 5 |
| `Reviewer Workload` | Query 6 |
| `Monthly Trend` | Query 7 |

5. Click **Close & Apply**

---

## Step 3: Create DAX Measures

1. In the **Data** view (left sidebar), click on `Permit Detail` table
2. Click **Modeling** → **New Measure**
3. Copy-paste each measure from `reports/powerbi-dax-measures.md`

**Must-have measures (create these first):**
- `Total Permits`
- `Active Permits`
- `Automation Rate %`
- `Avg Processing Days (Selection)`
- `SLA Compliance %`

---

## Step 4: Build Report Page 1 — Executive Overview

1. Rename Page 1 to **"Executive Overview"**
2. Set canvas background: dark navy (`#0D1B2A`) via Format → Canvas background

### Add KPI Cards (top row)
For each card:
- Insert → **Card** visual
- Drag measure into **Fields** well

| Card | Measure | Position |
|---|---|---|
| Total Permits | `Total Permits` | Top-left |
| Active | `Active Permits` | Top-center-left |
| Automation Rate | `Automation Rate %` | Top-center-right |
| Avg Processing | `Avg Processing Days (Selection)` | Top-right |

Format each card: Font color White, Background color rgba card style

### Add Donut Chart — Permit Status Distribution
- Insert → **Donut chart**
- Legend: `Permits by Status[PermitStatus]`
- Values: `Permits by Status[PermitCount]`
- Data colors:
  - Submitted → `#3B82F6`
  - UnderReview → `#F59E0B`
  - DocumentsMissing → `#EF4444`
  - Approved → `#10B981`
  - Rejected → `#6B7280`
  - Closed → `#8B5CF6`

### Add Line Chart — Weekly Volume
- Insert → **Line chart**
- X-axis: `Weekly Volume[WeekLabel]`
- Y-axis: `Weekly Volume[Submitted]`
- Secondary Y: `Weekly Volume[Approved]`
- Enable **Markers**
- Line color Submitted: `#3B82F6`, Approved: `#10B981`

---

## Step 5: Build Report Page 2 — Processing Analytics

1. Add page, name it **"Processing Analytics"**

### Bar Chart — Avg Processing Days by Type
- Insert → **Clustered bar chart**
- Y-axis: `Avg Processing Time[PermitType]`
- X-axis: `Avg Processing Time[AvgProcessingDays]`
- Tooltips: add `MinDays`, `MaxDays`

### Gauge — SLA Compliance
- Insert → **Gauge**
- Value: `SLA Compliance %`
- Target: `85` (hardcode in Modeling → New Table → `Targets = {85}`)
- Min: `0`, Max: `100`

### Slicers
- Insert two **Slicer** visuals:
  - Slicer 1: `Permit Detail[PermitType]` → Style: Dropdown
  - Slicer 2: `Permit Detail[SubmittedDate]` → Style: Between (date range)

---

## Step 6: Build Report Page 3 — Automation Dashboard

1. Add page, name it **"Automation"**

### Card Row — Automation Metrics
- Card 1: `Automation Rate %`
- Card 2: `Power Automate Actions`
- Card 3: `AI Agent Actions`

### Stacked Bar — Actions by Source per Week
- Clustered bar: X = `Weekly Volume[WeekLabel]`
- Values: Automated (from `Automation Rate[AutomatedActions]`) vs Manual
- Use `#7C3AED` for automated, `#6B7280` for manual

---

## Step 7: Build Report Page 4 — Reviewer Workload

1. Add page, name it **"Workload"**

### Clustered Bar — Active Permits by Reviewer
- Y-axis: `Reviewer Workload[Reviewer]`
- X-axis: `Reviewer Workload[ActivePermits]`
- Legend: `Reviewer Workload[PermitType]`

### Matrix Table
- Rows: `Reviewer Workload[Reviewer]`
- Columns: `Reviewer Workload[PermitType]`
- Values: `Reviewer Workload[ActivePermits]`

---

## Step 8: Apply the Dark Theme

1. **View → Themes → Browse for themes**
2. Create a file `permitflow-theme.json`:
```json
{
  "name": "PermitFlow Dark",
  "dataColors": ["#3B82F6","#10B981","#F59E0B","#EF4444","#8B5CF6","#6B7280","#EC4899","#14B8A6"],
  "background": "#0D1B2A",
  "foreground": "#E2E8F0",
  "tableAccent": "#3B82F6",
  "textClasses": {
    "callout": {"fontFace": "Inter", "fontSize": 45, "fontColor": "#E2E8F0"},
    "title": {"fontFace": "Inter", "fontSize": 14, "fontColor": "#E2E8F0"},
    "header": {"fontFace": "Inter", "fontSize": 12, "fontColor": "#94A3B8"},
    "label": {"fontFace": "Inter", "fontSize": 10, "fontColor": "#94A3B8"}
  }
}
```
3. Load this theme file

---

## Step 9: Publish to Power BI Service

1. Click **Publish** (Home tab) → Sign in with your M365 Developer account
2. Select **My workspace**
3. After publishing: go to app.powerbi.com → My workspace → find your report
4. Click **File → Embed report → Publish to web (public)**
5. Copy the embed URL (format: `https://app.powerbi.com/view?r=...`)
6. Paste this URL into your React app's `.env`: `VITE_POWERBI_EMBED_URL=<your-url>`

---

## Step 10: Save the .pbix File

1. **File → Save As** → save as `PermitFlow-Dashboard.pbix`
2. Move the file to `reports/PermitFlow-Dashboard.pbix` in your project repo
3. Git add and commit

> **Note**: The .pbix is a binary file — it won't diff nicely, but having it in the repo lets anyone open it in Power BI Desktop and see your real work.
