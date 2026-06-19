-- ============================================================
-- Power BI Dashboard — SQL Queries
-- PermitFlow Enterprise Permitting & Licensing System
-- Use these queries in Power BI Desktop:
--   Get Data → SQL Server → Advanced Options → paste each query
-- ============================================================

-- ============================================================
-- Query 1: Permits by Status
-- Used for: Donut chart — "Permit Status Distribution"
-- ============================================================
SELECT
    [Status]                    AS PermitStatus,
    COUNT(*)                    AS PermitCount,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) AS Percentage
FROM dbo.PermitApplications
WHERE IsDeleted = 0
GROUP BY [Status]
ORDER BY PermitCount DESC;


-- ============================================================
-- Query 2: Weekly Permit Volume (Last 12 Weeks)
-- Used for: Line chart — "Permits Submitted Per Week"
-- ============================================================
WITH WeekSeries AS (
    SELECT TOP 12
        DATEADD(week, -ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) + 1, CAST(GETUTCDATE() AS DATE)) AS WeekStart
    FROM sys.objects
),
WeeklyCounts AS (
    SELECT
        DATEADD(week, DATEDIFF(week, 0, SubmittedDate), 0)    AS WeekStart,
        COUNT(*)                                                AS Submitted,
        SUM(CASE WHEN [Status] = 'Approved' THEN 1 ELSE 0 END) AS Approved,
        SUM(CASE WHEN [Status] = 'Rejected' THEN 1 ELSE 0 END) AS Rejected
    FROM dbo.PermitApplications
    WHERE IsDeleted = 0
      AND SubmittedDate >= DATEADD(week, -12, GETUTCDATE())
    GROUP BY DATEADD(week, DATEDIFF(week, 0, SubmittedDate), 0)
)
SELECT
    FORMAT(wc.WeekStart, 'MMM dd') AS WeekLabel,
    wc.WeekStart,
    ISNULL(wc.Submitted, 0)  AS Submitted,
    ISNULL(wc.Approved, 0)   AS Approved,
    ISNULL(wc.Rejected, 0)   AS Rejected
FROM WeeklyCounts wc
ORDER BY WeekStart;


-- ============================================================
-- Query 3: Average Processing Time by Permit Type
-- Used for: Bar chart — "Avg Processing Days by Type"
-- ============================================================
SELECT
    PermitType,
    COUNT(*)                                            AS TotalPermits,
    AVG(CAST(ProcessingDays AS FLOAT))                  AS AvgProcessingDays,
    MIN(ProcessingDays)                                 AS MinDays,
    MAX(ProcessingDays)                                 AS MaxDays,
    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY ProcessingDays)
        OVER (PARTITION BY PermitType)                 AS MedianDays
FROM dbo.PermitApplications
WHERE IsDeleted = 0
  AND ProcessingDays IS NOT NULL
  AND [Status] IN ('Approved', 'Rejected', 'Closed')
GROUP BY PermitType;


-- ============================================================
-- Query 4: Automation Rate
-- Used for: Card visual — "Automation Rate"
-- Measures what % of workflow actions were automated
-- ============================================================
SELECT
    COUNT(*)                                                    AS TotalActions,
    SUM(CASE WHEN AutomatedBy IS NOT NULL THEN 1 ELSE 0 END)   AS AutomatedActions,
    SUM(CASE WHEN AutomatedBy = 'PowerAutomate' THEN 1 ELSE 0 END) AS PowerAutomateActions,
    SUM(CASE WHEN AutomatedBy = 'AIAgent' THEN 1 ELSE 0 END)   AS AIAgentActions,
    ROUND(
        SUM(CASE WHEN AutomatedBy IS NOT NULL THEN 1.0 ELSE 0.0 END)
        / NULLIF(COUNT(*), 0) * 100,
        1
    )                                                           AS AutomationRatePct
FROM dbo.WorkflowLog;


-- ============================================================
-- Query 5: Full Permit Detail (for table/drill-through)
-- Used for: Table visual — detailed permit list
-- ============================================================
SELECT
    pa.Id                       AS PermitId,
    pa.ApplicantName,
    pa.ApplicantEmail,
    pa.PermitType,
    pa.[Status]                 AS PermitStatus,
    pa.SubmittedDate,
    pa.LastUpdatedDate,
    pa.AssignedReviewer,
    pa.ProjectAddress,
    pa.ProcessingDays,
    pa.EstimatedCompletionDate,
    -- Document completeness
    doc_total.TotalDocuments,
    doc_uploaded.UploadedDocuments,
    CASE
        WHEN doc_total.TotalDocuments = 0 THEN NULL
        ELSE ROUND(doc_uploaded.UploadedDocuments * 100.0 / doc_total.TotalDocuments, 0)
    END                         AS DocumentCompletionPct,
    -- Last action
    last_log.Action             AS LastAction,
    last_log.[Timestamp]        AS LastActionTime,
    last_log.AutomatedBy        AS LastActionBy
FROM dbo.PermitApplications pa
LEFT JOIN (
    SELECT PermitId, COUNT(*) AS TotalDocuments
    FROM dbo.PermitDocuments GROUP BY PermitId
) doc_total ON doc_total.PermitId = pa.Id
LEFT JOIN (
    SELECT PermitId, COUNT(*) AS UploadedDocuments
    FROM dbo.PermitDocuments WHERE Uploaded = 1 GROUP BY PermitId
) doc_uploaded ON doc_uploaded.PermitId = pa.Id
OUTER APPLY (
    SELECT TOP 1 Action, [Timestamp], AutomatedBy
    FROM dbo.WorkflowLog
    WHERE PermitId = pa.Id
    ORDER BY [Timestamp] DESC
) last_log
WHERE pa.IsDeleted = 0
ORDER BY pa.SubmittedDate DESC;


-- ============================================================
-- Query 6: Reviewer Workload
-- Used for: Stacked bar — "Active Permits by Reviewer"
-- ============================================================
SELECT
    ISNULL(AssignedReviewer, 'Unassigned') AS Reviewer,
    PermitType,
    COUNT(*)                               AS ActivePermits
FROM dbo.PermitApplications
WHERE IsDeleted = 0
  AND [Status] IN ('Submitted', 'UnderReview', 'DocumentsMissing')
GROUP BY AssignedReviewer, PermitType
ORDER BY ActivePermits DESC;


-- ============================================================
-- Query 7: Monthly Trend (Last 6 Months)
-- Used for: Area chart — YTD submission trend
-- ============================================================
SELECT
    FORMAT(SubmittedDate, 'yyyy-MM')       AS MonthKey,
    FORMAT(SubmittedDate, 'MMM yyyy')      AS MonthLabel,
    PermitType,
    COUNT(*)                               AS Submitted,
    SUM(CASE WHEN [Status] = 'Approved' THEN 1 ELSE 0 END) AS Approved
FROM dbo.PermitApplications
WHERE IsDeleted = 0
  AND SubmittedDate >= DATEADD(month, -6, GETUTCDATE())
GROUP BY FORMAT(SubmittedDate, 'yyyy-MM'), FORMAT(SubmittedDate, 'MMM yyyy'), PermitType
ORDER BY MonthKey, PermitType;
