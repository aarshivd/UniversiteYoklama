using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AttendancePerformanceIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_DeviceChangeRequests_Status",
                table: "DeviceChangeRequests");

            migrationBuilder.AddColumn<byte[]>(
                name: "RowVersion",
                table: "WebAuthnCredentials",
                type: "rowversion",
                rowVersion: true,
                nullable: true);

            migrationBuilder.AddColumn<byte[]>(
                name: "RowVersion",
                table: "StudentDevices",
                type: "rowversion",
                rowVersion: true,
                nullable: true);

            migrationBuilder.AddColumn<byte[]>(
                name: "RowVersion",
                table: "DeviceChangeRequests",
                type: "rowversion",
                rowVersion: true,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ErrorCode",
                table: "AuditLogs",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsAnonymized",
                table: "AuditLogs",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsAnonymized",
                table: "AuditLogArchives",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "ThreatEventsArchive",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<int>(type: "int", nullable: true),
                    DeviceFingerprintHash = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    ThreatType = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    Severity = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false),
                    IpAddress = table.Column<string>(type: "nvarchar(45)", maxLength: 45, nullable: true),
                    UserAgent = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Platform = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ArchivedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ThreatEventsArchive", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ExamSessions_StartDateTime_IsActive",
                table: "ExamSessions",
                columns: new[] { "StartDateTime", "IsActive" });

            migrationBuilder.CreateIndex(
                name: "IX_DeviceChangeRequests_Status_RequestedAt",
                table: "DeviceChangeRequests",
                columns: new[] { "Status", "RequestedAt" },
                filter: "[Status] = 'Pending'");

            migrationBuilder.CreateIndex(
                name: "IX_DeviceChangeRequests_UserId_RequestedAt",
                table: "DeviceChangeRequests",
                columns: new[] { "UserId", "RequestedAt" });

            migrationBuilder.AddCheckConstraint(
                name: "CK_DeviceChangeRequests_Status",
                table: "DeviceChangeRequests",
                sql: "[Status] IN ('Pending','Approved','Rejected','Expired','Cancelled')");

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceRecords_SessionId",
                table: "AttendanceRecords",
                column: "SessionId");

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceRecords_Timestamp",
                table: "AttendanceRecords",
                column: "Timestamp");

            migrationBuilder.CreateIndex(
                name: "IX_ThreatEventsArchive_ArchivedAt",
                table: "ThreatEventsArchive",
                column: "ArchivedAt");

            migrationBuilder.CreateIndex(
                name: "IX_ThreatEventsArchive_CreatedAt",
                table: "ThreatEventsArchive",
                column: "CreatedAt");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ThreatEventsArchive");

            migrationBuilder.DropIndex(
                name: "IX_ExamSessions_StartDateTime_IsActive",
                table: "ExamSessions");

            migrationBuilder.DropIndex(
                name: "IX_DeviceChangeRequests_Status_RequestedAt",
                table: "DeviceChangeRequests");

            migrationBuilder.DropIndex(
                name: "IX_DeviceChangeRequests_UserId_RequestedAt",
                table: "DeviceChangeRequests");

            migrationBuilder.DropCheckConstraint(
                name: "CK_DeviceChangeRequests_Status",
                table: "DeviceChangeRequests");

            migrationBuilder.DropIndex(
                name: "IX_AttendanceRecords_SessionId",
                table: "AttendanceRecords");

            migrationBuilder.DropIndex(
                name: "IX_AttendanceRecords_Timestamp",
                table: "AttendanceRecords");

            migrationBuilder.DropColumn(
                name: "RowVersion",
                table: "WebAuthnCredentials");

            migrationBuilder.DropColumn(
                name: "RowVersion",
                table: "StudentDevices");

            migrationBuilder.DropColumn(
                name: "RowVersion",
                table: "DeviceChangeRequests");

            migrationBuilder.DropColumn(
                name: "ErrorCode",
                table: "AuditLogs");

            migrationBuilder.DropColumn(
                name: "IsAnonymized",
                table: "AuditLogs");

            migrationBuilder.DropColumn(
                name: "IsAnonymized",
                table: "AuditLogArchives");

            migrationBuilder.AddCheckConstraint(
                name: "CK_DeviceChangeRequests_Status",
                table: "DeviceChangeRequests",
                sql: "[Status] IN ('Pending','Approved','Rejected')");
        }
    }
}
