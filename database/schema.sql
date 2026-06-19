-- ============================================================
-- PermitFlow Database Schema
-- Enterprise Permitting & Licensing (EP&L) System
-- SQL Server 2022 / Azure SQL
-- ============================================================

USE master;
GO

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'PermitFlowDB')
BEGIN
    CREATE DATABASE PermitFlowDB;
END
GO

USE PermitFlowDB;
GO

-- ============================================================
-- Table: PermitApplications
-- Core permit/licensing application records
-- ============================================================
IF OBJECT_ID('dbo.PermitApplications', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.PermitApplications (
        Id                      INT IDENTITY(1,1)   NOT NULL,
        ApplicantName           NVARCHAR(200)        NOT NULL,
        ApplicantEmail          NVARCHAR(320)        NOT NULL,
        ApplicantPhone          NVARCHAR(30)         NULL,
        ApplicantOrganization   NVARCHAR(200)        NULL,
        PermitType              NVARCHAR(50)         NOT NULL,
            CONSTRAINT CK_PermitApplications_PermitType
                CHECK (PermitType IN ('Building', 'Grading', 'Encroachment', 'SpecialEvent', 'FireSafety')),
        [Status]                NVARCHAR(50)         NOT NULL DEFAULT 'Submitted',
            CONSTRAINT CK_PermitApplications_Status
                CHECK ([Status] IN ('Submitted', 'UnderReview', 'DocumentsMissing', 'Approved', 'Rejected', 'Closed')),
        SubmittedDate           DATETIME2            NOT NULL DEFAULT SYSUTCDATETIME(),
        LastUpdatedDate         DATETIME2            NOT NULL DEFAULT SYSUTCDATETIME(),
        EstimatedCompletionDate DATETIME2            NULL,
        CompletedDate           DATETIME2            NULL,
        AssignedReviewer        NVARCHAR(200)        NULL,
        ProjectAddress          NVARCHAR(500)        NULL,
        Description             NVARCHAR(MAX)        NULL,
        Notes                   NVARCHAR(MAX)        NULL,
        IsDeleted               BIT                  NOT NULL DEFAULT 0,

        -- Computed: days from submission to completion (NULL if not completed)
        ProcessingDays          AS DATEDIFF(day, SubmittedDate, ISNULL(CompletedDate, CASE WHEN [Status] IN ('Approved','Rejected','Closed') THEN LastUpdatedDate ELSE NULL END)),

        CONSTRAINT PK_PermitApplications PRIMARY KEY CLUSTERED (Id ASC)
    );

    -- Indexes for common query patterns
    CREATE INDEX IX_PermitApplications_Status       ON dbo.PermitApplications ([Status]) WHERE IsDeleted = 0;
    CREATE INDEX IX_PermitApplications_PermitType   ON dbo.PermitApplications (PermitType) WHERE IsDeleted = 0;
    CREATE INDEX IX_PermitApplications_SubmittedDate ON dbo.PermitApplications (SubmittedDate DESC);
    CREATE INDEX IX_PermitApplications_AssignedReviewer ON dbo.PermitApplications (AssignedReviewer) WHERE AssignedReviewer IS NOT NULL;
END
GO

-- ============================================================
-- Table: PermitDocuments
-- Documents attached to permit applications
-- ============================================================
IF OBJECT_ID('dbo.PermitDocuments', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.PermitDocuments (
        Id              INT IDENTITY(1,1)   NOT NULL,
        PermitId        INT                  NOT NULL,
        DocumentType    NVARCHAR(200)        NOT NULL,
        Uploaded        BIT                  NOT NULL DEFAULT 0,
        FilePath        NVARCHAR(1000)       NULL,
        UploadedAt      DATETIME2            NULL,
        FileSize        BIGINT               NULL,   -- bytes
        UploadedBy      NVARCHAR(200)        NULL,

        CONSTRAINT PK_PermitDocuments PRIMARY KEY CLUSTERED (Id ASC),
        CONSTRAINT FK_PermitDocuments_PermitApplications
            FOREIGN KEY (PermitId) REFERENCES dbo.PermitApplications(Id)
            ON DELETE CASCADE
    );

    CREATE INDEX IX_PermitDocuments_PermitId ON dbo.PermitDocuments (PermitId);
    CREATE INDEX IX_PermitDocuments_Uploaded ON dbo.PermitDocuments (PermitId, Uploaded);
END
GO

-- ============================================================
-- Table: WorkflowLog
-- Immutable audit log of all actions on permits
-- Both manual and automated (PowerAutomate, AIAgent)
-- ============================================================
IF OBJECT_ID('dbo.WorkflowLog', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.WorkflowLog (
        Id          INT IDENTITY(1,1)   NOT NULL,
        PermitId    INT                  NOT NULL,
        Action      NVARCHAR(200)        NOT NULL,
        [Timestamp] DATETIME2            NOT NULL DEFAULT SYSUTCDATETIME(),
        AutomatedBy NVARCHAR(100)        NULL,   -- 'PowerAutomate', 'AIAgent', NULL = manual
        Details     NVARCHAR(MAX)        NULL,
        PerformedBy NVARCHAR(200)        NULL,   -- user or service name

        CONSTRAINT PK_WorkflowLog PRIMARY KEY CLUSTERED (Id ASC),
        CONSTRAINT FK_WorkflowLog_PermitApplications
            FOREIGN KEY (PermitId) REFERENCES dbo.PermitApplications(Id)
            ON DELETE CASCADE
    );

    CREATE INDEX IX_WorkflowLog_PermitId   ON dbo.WorkflowLog (PermitId, [Timestamp] DESC);
    CREATE INDEX IX_WorkflowLog_AutomatedBy ON dbo.WorkflowLog (AutomatedBy) WHERE AutomatedBy IS NOT NULL;
    CREATE INDEX IX_WorkflowLog_Timestamp  ON dbo.WorkflowLog ([Timestamp] DESC);
END
GO

-- ============================================================
-- Table: DepartmentAssets
-- County department equipment, vehicles, and software assets
-- ============================================================
IF OBJECT_ID('dbo.DepartmentAssets', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.DepartmentAssets (
        Id              INT IDENTITY(1,1)   NOT NULL,
        AssetName       NVARCHAR(200)        NOT NULL,
        AssetTag        NVARCHAR(50)         NULL UNIQUE,
        Category        NVARCHAR(100)        NOT NULL,
            CONSTRAINT CK_DepartmentAssets_Category
                CHECK (Category IN ('Vehicle', 'Equipment', 'Software', 'Facility', 'IT Hardware')),
        AssignedTo      NVARCHAR(200)        NULL,
        [Status]        NVARCHAR(50)         NOT NULL DEFAULT 'Active',
            CONSTRAINT CK_DepartmentAssets_Status
                CHECK ([Status] IN ('Active', 'InMaintenance', 'Retired', 'Pending')),
        Department      NVARCHAR(200)        NULL,
        PurchaseDate    DATE                 NULL,
        PurchaseCost    DECIMAL(12,2)        NULL,
        LastUpdated     DATETIME2            NOT NULL DEFAULT SYSUTCDATETIME(),
        Notes           NVARCHAR(MAX)        NULL,

        CONSTRAINT PK_DepartmentAssets PRIMARY KEY CLUSTERED (Id ASC)
    );

    CREATE INDEX IX_DepartmentAssets_Category ON dbo.DepartmentAssets (Category);
    CREATE INDEX IX_DepartmentAssets_Status   ON dbo.DepartmentAssets ([Status]);
END
GO

-- ============================================================
-- Required Documents Reference Table
-- Documents required per permit type (used by AI agent)
-- ============================================================
IF OBJECT_ID('dbo.RequiredDocuments', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.RequiredDocuments (
        Id              INT IDENTITY(1,1)   NOT NULL,
        PermitType      NVARCHAR(50)         NOT NULL,
        DocumentType    NVARCHAR(200)        NOT NULL,
        IsRequired      BIT                  NOT NULL DEFAULT 1,
        Description     NVARCHAR(500)        NULL,

        CONSTRAINT PK_RequiredDocuments PRIMARY KEY CLUSTERED (Id ASC)
    );

    -- Seed required documents per permit type
    INSERT INTO dbo.RequiredDocuments (PermitType, DocumentType, IsRequired, Description) VALUES
    -- Building permit
    ('Building', 'Site Plan',                   1, 'Scaled drawing showing property boundaries and proposed construction'),
    ('Building', 'Architectural Drawings',       1, 'Floor plans, elevations, sections signed by licensed architect'),
    ('Building', 'Structural Calculations',      1, 'Engineering calculations for structural elements'),
    ('Building', 'Energy Compliance',            1, 'Title 24 energy compliance documentation'),
    -- Grading permit
    ('Grading',  'Grading Plan',                 1, 'Engineered plan showing existing and proposed grades'),
    ('Grading',  'Soils Report',                 1, 'Geotechnical investigation report'),
    ('Grading',  'Drainage Plan',                1, 'Stormwater management and drainage design'),
    -- Encroachment permit
    ('Encroachment', 'Traffic Control Plan',     1, 'Plan for managing traffic during work in right-of-way'),
    ('Encroachment', 'Insurance Certificate',    1, 'Proof of liability insurance ($1M minimum)'),
    ('Encroachment', 'Site Plan',                1, 'Drawing showing encroachment location and dimensions'),
    -- Special Event permit
    ('SpecialEvent', 'Event Plan',               1, 'Detailed event description, schedule, and logistics'),
    ('SpecialEvent', 'Insurance Certificate',    1, 'Event liability insurance certificate'),
    ('SpecialEvent', 'Site Map',                 1, 'Venue layout showing booths, stages, entry/exit points'),
    ('SpecialEvent', 'Vendor List',              1, 'List of all vendors and food service operators'),
    -- Fire Safety permit
    ('FireSafety', 'Fire Suppression Plan',      1, 'Design of fire suppression system'),
    ('FireSafety', 'Egress Plan',                1, 'Emergency exit routes and capacity calculations'),
    ('FireSafety', 'Sprinkler Specs',            1, 'Sprinkler system specifications and hydraulic calculations');
END
GO

PRINT 'Schema created successfully.';
GO
