using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PermitFlow.Api.Migrations;

/// <inheritdoc />
public partial class InitialCreate : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Assets",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                AssetName = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                Category = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                AssignedTo = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                Status = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                LastUpdated = table.Column<DateTime>(type: "datetime2", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Assets", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "Permits",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                ApplicantName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                ApplicantEmail = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                PermitType = table.Column<int>(type: "int", nullable: false),
                Status = table.Column<int>(type: "int", nullable: false),
                SubmittedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                AssignedReviewer = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                Notes = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                EstimatedCompletionDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                IsDeleted = table.Column<bool>(type: "bit", nullable: false, defaultValue: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Permits", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "PermitDocuments",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                PermitId = table.Column<int>(type: "int", nullable: false),
                DocumentType = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                Uploaded = table.Column<bool>(type: "bit", nullable: false),
                FilePath = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                UploadedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_PermitDocuments", x => x.Id);
                table.ForeignKey(
                    name: "FK_PermitDocuments_Permits_PermitId",
                    column: x => x.PermitId,
                    principalTable: "Permits",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "WorkflowLogs",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                PermitId = table.Column<int>(type: "int", nullable: false),
                Action = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                Timestamp = table.Column<DateTime>(type: "datetime2", nullable: false),
                AutomatedBy = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                Details = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_WorkflowLogs", x => x.Id);
                table.ForeignKey(
                    name: "FK_WorkflowLogs_Permits_PermitId",
                    column: x => x.PermitId,
                    principalTable: "Permits",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_PermitDocuments_PermitId",
            table: "PermitDocuments",
            column: "PermitId");

        migrationBuilder.CreateIndex(
            name: "IX_WorkflowLogs_PermitId",
            table: "WorkflowLogs",
            column: "PermitId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "PermitDocuments");
        migrationBuilder.DropTable(name: "WorkflowLogs");
        migrationBuilder.DropTable(name: "Permits");
        migrationBuilder.DropTable(name: "Assets");
    }
}
