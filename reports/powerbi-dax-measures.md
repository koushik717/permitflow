# Power BI DAX Measures — PermitFlow Dashboard

## Overview
These DAX measures are created in Power BI Desktop under the `Measures` table.
After loading your queries, go to **Modeling → New Measure** and paste each formula.

---

## Core KPI Measures

### Total Permits
```dax
Total Permits =
COUNTROWS('Query5 - PermitDetail')
```

### Active Permits
```dax
Active Permits =
CALCULATE(
    COUNTROWS('Query5 - PermitDetail'),
    'Query5 - PermitDetail'[PermitStatus] IN {"Submitted", "UnderReview", "DocumentsMissing"}
)
```

### Approved This Period
```dax
Approved This Period =
CALCULATE(
    COUNTROWS('Query5 - PermitDetail'),
    'Query5 - PermitDetail'[PermitStatus] = "Approved",
    DATESINPERIOD(
        'Query5 - PermitDetail'[SubmittedDate],
        LASTDATE('Query5 - PermitDetail'[SubmittedDate]),
        -30,
        DAY
    )
)
```

### Pending Review Count
```dax
Pending Review =
CALCULATE(
    COUNTROWS('Query5 - PermitDetail'),
    'Query5 - PermitDetail'[PermitStatus] IN {"Submitted", "UnderReview"}
)
```

### Documents Missing Count
```dax
Documents Missing =
CALCULATE(
    COUNTROWS('Query5 - PermitDetail'),
    'Query5 - PermitDetail'[PermitStatus] = "DocumentsMissing"
)
```

---

## Processing Time Measures

### Avg Processing Days (All Types)
```dax
Avg Processing Days =
AVERAGEX(
    FILTER(
        'Query3 - AvgProcessingTime',
        'Query3 - AvgProcessingTime'[AvgProcessingDays] <> BLANK()
    ),
    'Query3 - AvgProcessingTime'[AvgProcessingDays]
)
```

### Avg Processing Days (Selected Type)
```dax
Avg Processing Days (Selection) =
CALCULATE(
    AVERAGE('Query5 - PermitDetail'[ProcessingDays]),
    'Query5 - PermitDetail'[ProcessingDays] <> BLANK()
)
```

### SLA Compliance Rate
-- Permits completed within 30 days
```dax
SLA Compliance % =
VAR TotalCompleted =
    CALCULATE(
        COUNTROWS('Query5 - PermitDetail'),
        'Query5 - PermitDetail'[PermitStatus] IN {"Approved", "Rejected", "Closed"}
    )
VAR WithinSLA =
    CALCULATE(
        COUNTROWS('Query5 - PermitDetail'),
        'Query5 - PermitDetail'[PermitStatus] IN {"Approved", "Rejected", "Closed"},
        'Query5 - PermitDetail'[ProcessingDays] <= 30
    )
RETURN
    IF(
        TotalCompleted = 0,
        BLANK(),
        DIVIDE(WithinSLA, TotalCompleted) * 100
    )
```

---

## Automation Measures

### Automation Rate %
```dax
Automation Rate % =
DIVIDE(
    MAXX('Query4 - AutomationRate', 'Query4 - AutomationRate'[AutomatedActions]),
    MAXX('Query4 - AutomationRate', 'Query4 - AutomationRate'[TotalActions])
) * 100
```

### Power Automate Actions
```dax
Power Automate Actions =
MAXX('Query4 - AutomationRate', 'Query4 - AutomationRate'[PowerAutomateActions])
```

### AI Agent Actions
```dax
AI Agent Actions =
MAXX('Query4 - AutomationRate', 'Query4 - AutomationRate'[AIAgentActions])
```

### Manual Actions
```dax
Manual Actions =
MAXX('Query4 - AutomationRate', 'Query4 - AutomationRate'[TotalActions])
- [Power Automate Actions]
- [AI Agent Actions]
```

---

## Week-over-Week Measures

### This Week Submissions
```dax
This Week Submissions =
CALCULATE(
    SUM('Query2 - WeeklyVolume'[Submitted]),
    TOPN(1, 'Query2 - WeeklyVolume', 'Query2 - WeeklyVolume'[WeekStart], DESC)
)
```

### WoW Change %
```dax
WoW Change % =
VAR ThisWeek = [This Week Submissions]
VAR LastWeek =
    CALCULATE(
        SUM('Query2 - WeeklyVolume'[Submitted]),
        TOPN(1,
            FILTER('Query2 - WeeklyVolume',
                'Query2 - WeeklyVolume'[WeekStart] < MAXX('Query2 - WeeklyVolume', 'Query2 - WeeklyVolume'[WeekStart])
            ),
            'Query2 - WeeklyVolume'[WeekStart], DESC
        )
    )
RETURN
    IF(
        LastWeek = 0,
        BLANK(),
        DIVIDE(ThisWeek - LastWeek, LastWeek) * 100
    )
```

---

## Formatting Measures

### Automation Rate Formatted
```dax
Automation Rate Label =
FORMAT([Automation Rate %], "0.0") & "%"
```

### SLA Compliance Label
```dax
SLA Label =
FORMAT([SLA Compliance %], "0.0") & "% within 30 days"
```

### Avg Processing Label
```dax
Avg Days Label =
FORMAT([Avg Processing Days (Selection)], "0.0") & " days"
```

---

## Report Page Setup

### Page 1: Executive Overview
| Visual | Data |
|--------|------|
| Card | Total Permits |
| Card | Active Permits |
| Card | Automation Rate % |
| Card | Avg Processing Days |
| Donut Chart | Query1 - PermitsByStatus [PermitStatus, PermitCount] |
| Line Chart | Query2 - WeeklyVolume [WeekLabel, Submitted] |

### Page 2: Processing Analytics
| Visual | Data |
|--------|------|
| Bar Chart | Query3 - AvgProcessingTime [PermitType, AvgProcessingDays] |
| Gauge | SLA Compliance % (target: 85%) |
| Scatter | ProcessingDays vs PermitType |
| Slicer | PermitType (multi-select) |
| Slicer | Date Range (SubmittedDate) |

### Page 3: Automation Dashboard
| Visual | Data |
|--------|------|
| Card | Automation Rate % |
| Card | Power Automate Actions |
| Card | AI Agent Actions |
| Stacked Bar | AutomatedActions + ManualActions per week |
| Table | Recent actions with AutomatedBy column |

### Page 4: Reviewer Workload
| Visual | Data |
|--------|------|
| Clustered Bar | Query6 - ReviewerWorkload [Reviewer, ActivePermits] |
| Matrix | Reviewer × PermitType, count |
| Card | Pending Review count |
| Card | Documents Missing count |

---

## Slicers to Add (on all pages)
1. **Date Slicer**: SubmittedDate (Between style, last 90 days default)
2. **Permit Type Slicer**: PermitType (Dropdown or List style)
3. **Status Slicer**: PermitStatus (Checkbox style)

## Color Theme
Use these hex colors in your report theme JSON:
- Submitted: `#3B82F6` (blue)
- UnderReview: `#F59E0B` (amber)  
- DocumentsMissing: `#EF4444` (red)
- Approved: `#10B981` (emerald)
- Rejected: `#6B7280` (gray)
- Closed: `#8B5CF6` (purple)

Background: `#0D1B2A` (dark navy)
Card background: `#1a2740`
Text: `#E2E8F0`
