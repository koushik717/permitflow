# SSRS Setup Guide — PermitStatusSummary.rdl
## SQL Server Reporting Services — Permit Status Summary Report

> **Time required**: ~20 minutes | **Tools needed**: SQL Server Developer + SSRS installer

---

## Step 1: Install SSRS

1. Download **SQL Server Reporting Services** (free, separate installer):
   - https://www.microsoft.com/en-us/download/details.aspx?id=100122
   - File: `SQLServerReportingServices.exe`

2. Run the installer:
   - Choose **Install Reporting Services**
   - Choose **Developer** edition (free)
   - Accept the license agreement
   - Click **Install**

3. When complete, click **Configure Report Server**

---

## Step 2: Configure the Report Server

In the **Reporting Services Configuration Manager**:

1. **Service Account**: Use `Network Service` (default)
2. **Web Service URL**: Click **Apply** → defaults to `http://localhost/ReportServer`
3. **Database**: Click **Change Database** → Create a new database named `ReportServer`
   - Server: `localhost`
   - Authentication: Windows credentials
4. **Web Portal URL**: Click **Apply** → defaults to `http://localhost/Reports`
5. Click **Exit**

Test: Open `http://localhost/Reports` in your browser — you should see the SSRS web portal.

---

## Step 3: Deploy the Data Source

1. Go to `http://localhost/Reports`
2. Click **New** → **Data Source**
3. Configure:
   - **Name**: `PermitFlowDS`
   - **Type**: Microsoft SQL Server
   - **Connection string**: `Data Source=localhost;Initial Catalog=PermitFlowDB;Integrated Security=True;TrustServerCertificate=True`
   - **Credentials**: Windows integrated security
4. Click **OK** (test connection first if you want)

---

## Step 4: Upload the .rdl Report File

1. In the web portal, click **New** → **Paginated Report** 
   - Or use **Upload**: click the **Upload** button and select `reports/PermitStatusSummary.rdl`

2. After upload, the report appears in the portal.

3. Click the report → **Manage** → **Data Sources**:
   - Map `PermitFlowDS` to the data source you created in Step 3

---

## Step 5: Run the Report

1. Click the report name in the portal → it opens and prompts for:
   - **Start Date**: pick 3 months ago
   - **End Date**: today
2. Click **View Report**
3. You should see:
   - 4 KPI cards (Total, Approved, Pending, Avg Processing Days)
   - A grouped table by Permit Type × Status with color-coded status column
   - Subtotal rows per permit type
   - Footer with generation timestamp

---

## Step 6: Export the Report

For your portfolio/GitHub:
1. With the report open, click the **Export** dropdown → **PDF**
2. Save as `reports/PermitStatusSummary-rendered.pdf`
3. Commit to your repo alongside the `.rdl` file

---

## Alternative: Open in Report Builder (Windows only)

1. Download **Report Builder** (free): https://www.microsoft.com/en-us/download/details.aspx?id=53613
2. Open Report Builder → Open → Browse to `reports/PermitStatusSummary.rdl`
3. You can view the full design surface, modify the report, add charts, etc.
4. Report Builder gives you the rich visual designer that matches what you'd use in a real county IT environment

---

## Troubleshooting

| Issue | Fix |
|---|---|
| Port 80 conflict | Change SSRS Web Service URL to port 8088 in Configuration Manager |
| "Access denied" on web portal | Run browser as Administrator or configure SSRS URL ACLs |
| Can't connect to SQL Server | Enable TCP/IP in SQL Server Configuration Manager |
| Report shows no data | Check that you ran the C# API first (auto-seeds 150 permit records) |

---

## What This Proves on Your Resume

> _"Managing and updating SSRS reports"_ — SLO County JD, line item

By deploying this `.rdl` file to a real SSRS Report Server:
- You've authored a real RDL file (industry-standard XML format for paginated reports)
- You've configured a real SSRS server with a real data source
- You've run a real parameterized report against a real SQL Server database
- The workflow (Report Builder → .rdl → Report Server → web portal) is identical to what county IT departments use daily
