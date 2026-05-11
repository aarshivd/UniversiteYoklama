using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddT2HardeningSchema : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // AuditLog.ErrorCode column (structured fail code for security monitoring)
            migrationBuilder.AddColumn<string>(
                name: "ErrorCode",
                table: "AuditLogs",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);

            // RowVersion (optimistic concurrency tokens)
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

            migrationBuilder.AddColumn<byte[]>(
                name: "RowVersion",
                table: "StudentWebAuthnCredentials",
                type: "rowversion",
                rowVersion: true,
                nullable: true);

            // Performance indexes (8 new — admin queue, user timeline, threat event filtering)
            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_DeviceChangeRequests_Status_RequestedAt' AND object_id = OBJECT_ID('DeviceChangeRequests'))
    CREATE INDEX [IX_DeviceChangeRequests_Status_RequestedAt] ON [DeviceChangeRequests] ([Status], [RequestedAt])
    WHERE [Status] = 'Pending';");

            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_DeviceChangeRequests_UserId_RequestedAt' AND object_id = OBJECT_ID('DeviceChangeRequests'))
    CREATE INDEX [IX_DeviceChangeRequests_UserId_RequestedAt] ON [DeviceChangeRequests] ([UserId], [RequestedAt]);");

            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_DeviceChangeRequests_ApprovalToken' AND object_id = OBJECT_ID('DeviceChangeRequests'))
    CREATE INDEX [IX_DeviceChangeRequests_ApprovalToken] ON [DeviceChangeRequests] ([ApprovalToken])
    WHERE [ApprovalToken] IS NOT NULL;");

            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_StudentDevices_DeviceHash_Active' AND object_id = OBJECT_ID('StudentDevices'))
    CREATE UNIQUE INDEX [UX_StudentDevices_DeviceHash_Active] ON [StudentDevices] ([DeviceHash])
    WHERE [IsActive] = 1 AND [DeviceHash] IS NOT NULL;");

            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_StudentDevices_IsActive_DeactivatedAt' AND object_id = OBJECT_ID('StudentDevices'))
    CREATE INDEX [IX_StudentDevices_IsActive_DeactivatedAt] ON [StudentDevices] ([IsActive], [DeactivatedAt]);");

            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_WebAuthnChallenges_UserId_Type_ExpiresAt' AND object_id = OBJECT_ID('WebAuthnChallenges'))
    CREATE INDEX [IX_WebAuthnChallenges_UserId_Type_ExpiresAt] ON [WebAuthnChallenges] ([UserId], [ChallengeType], [ExpiresAt]);");

            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ThreatEvents_FingerprintHash_Severity_CreatedAt' AND object_id = OBJECT_ID('ThreatEvents'))
    CREATE INDEX [IX_ThreatEvents_FingerprintHash_Severity_CreatedAt] ON [ThreatEvents] ([DeviceFingerprintHash], [Severity], [CreatedAt]);");

            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AuditLogs_UserId_CreatedAt' AND object_id = OBJECT_ID('AuditLogs'))
    CREATE INDEX [IX_AuditLogs_UserId_CreatedAt] ON [AuditLogs] ([UserId], [CreatedAt]);");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Indexes
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AuditLogs_UserId_CreatedAt') DROP INDEX [IX_AuditLogs_UserId_CreatedAt] ON [AuditLogs];");
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ThreatEvents_FingerprintHash_Severity_CreatedAt') DROP INDEX [IX_ThreatEvents_FingerprintHash_Severity_CreatedAt] ON [ThreatEvents];");
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_WebAuthnChallenges_UserId_Type_ExpiresAt') DROP INDEX [IX_WebAuthnChallenges_UserId_Type_ExpiresAt] ON [WebAuthnChallenges];");
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_StudentDevices_IsActive_DeactivatedAt') DROP INDEX [IX_StudentDevices_IsActive_DeactivatedAt] ON [StudentDevices];");
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_StudentDevices_DeviceHash_Active') DROP INDEX [UX_StudentDevices_DeviceHash_Active] ON [StudentDevices];");
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_DeviceChangeRequests_ApprovalToken') DROP INDEX [IX_DeviceChangeRequests_ApprovalToken] ON [DeviceChangeRequests];");
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_DeviceChangeRequests_UserId_RequestedAt') DROP INDEX [IX_DeviceChangeRequests_UserId_RequestedAt] ON [DeviceChangeRequests];");
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_DeviceChangeRequests_Status_RequestedAt') DROP INDEX [IX_DeviceChangeRequests_Status_RequestedAt] ON [DeviceChangeRequests];");

            // Columns
            migrationBuilder.DropColumn(name: "RowVersion", table: "StudentWebAuthnCredentials");
            migrationBuilder.DropColumn(name: "RowVersion", table: "DeviceChangeRequests");
            migrationBuilder.DropColumn(name: "RowVersion", table: "StudentDevices");
            migrationBuilder.DropColumn(name: "ErrorCode", table: "AuditLogs");
        }
    }
}
