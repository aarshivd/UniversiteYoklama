using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddRowVersionAndPerformanceIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // All operations are idempotent to support existing DB adoption.

            // Drop old non-composite indexes (replaced by composite ones below)
            migrationBuilder.Sql(@"
                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_StudentDevices_UserId' AND object_id = OBJECT_ID(N'[StudentDevices]'))
                    DROP INDEX [IX_StudentDevices_UserId] ON [StudentDevices];
                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_DeviceChangeRequests_UserId' AND object_id = OBJECT_ID(N'[DeviceChangeRequests]'))
                    DROP INDEX [IX_DeviceChangeRequests_UserId] ON [DeviceChangeRequests];
                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLogs_UserId' AND object_id = OBJECT_ID(N'[AuditLogs]'))
                    DROP INDEX [IX_AuditLogs_UserId] ON [AuditLogs];");

            // Add RowVersion if not present
            migrationBuilder.Sql(@"
                IF NOT EXISTS (SELECT 1 FROM sys.columns
                    WHERE object_id = OBJECT_ID(N'[AttendanceRecords]') AND name = N'RowVersion')
                BEGIN
                    ALTER TABLE [AttendanceRecords] ADD [RowVersion] rowversion NOT NULL;
                END");

            // Performance indexes — all idempotent
            migrationBuilder.Sql(@"
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Users_TokenVersion' AND object_id = OBJECT_ID(N'[Users]'))
                    CREATE INDEX [IX_Users_TokenVersion] ON [Users] ([TokenVersion]);
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Users_UserType_IsActive' AND object_id = OBJECT_ID(N'[Users]'))
                    CREATE INDEX [IX_Users_UserType_IsActive] ON [Users] ([UserType], [IsActive]);
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_StudentDevices_UserId_IsActive' AND object_id = OBJECT_ID(N'[StudentDevices]'))
                    CREATE INDEX [IX_StudentDevices_UserId_IsActive] ON [StudentDevices] ([UserId], [IsActive]);
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_StudentCourses_IsActive' AND object_id = OBJECT_ID(N'[StudentCourses]'))
                    CREATE INDEX [IX_StudentCourses_IsActive] ON [StudentCourses] ([IsActive]);
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_DeviceChangeRequests_UserId_Status' AND object_id = OBJECT_ID(N'[DeviceChangeRequests]'))
                    CREATE INDEX [IX_DeviceChangeRequests_UserId_Status] ON [DeviceChangeRequests] ([UserId], [Status]);
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLogs_CreatedAt' AND object_id = OBJECT_ID(N'[AuditLogs]'))
                    CREATE INDEX [IX_AuditLogs_CreatedAt] ON [AuditLogs] ([CreatedAt]);
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLogs_EntityType_EntityId' AND object_id = OBJECT_ID(N'[AuditLogs]'))
                    CREATE INDEX [IX_AuditLogs_EntityType_EntityId] ON [AuditLogs] ([EntityType], [EntityId]);
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLogs_UserId_Action' AND object_id = OBJECT_ID(N'[AuditLogs]'))
                    CREATE INDEX [IX_AuditLogs_UserId_Action] ON [AuditLogs] ([UserId], [Action]);
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AttendanceSessions_IsActive_EndTime' AND object_id = OBJECT_ID(N'[AttendanceSessions]'))
                    CREATE INDEX [IX_AttendanceSessions_IsActive_EndTime] ON [AttendanceSessions] ([IsActive], [EndTime]);
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AttendanceSessions_StartTime' AND object_id = OBJECT_ID(N'[AttendanceSessions]'))
                    CREATE INDEX [IX_AttendanceSessions_StartTime] ON [AttendanceSessions] ([StartTime]);");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Users_TokenVersion' AND object_id = OBJECT_ID(N'[Users]'))
                    DROP INDEX [IX_Users_TokenVersion] ON [Users];
                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Users_UserType_IsActive' AND object_id = OBJECT_ID(N'[Users]'))
                    DROP INDEX [IX_Users_UserType_IsActive] ON [Users];
                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_StudentDevices_UserId_IsActive' AND object_id = OBJECT_ID(N'[StudentDevices]'))
                    DROP INDEX [IX_StudentDevices_UserId_IsActive] ON [StudentDevices];
                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_StudentCourses_IsActive' AND object_id = OBJECT_ID(N'[StudentCourses]'))
                    DROP INDEX [IX_StudentCourses_IsActive] ON [StudentCourses];
                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_DeviceChangeRequests_UserId_Status' AND object_id = OBJECT_ID(N'[DeviceChangeRequests]'))
                    DROP INDEX [IX_DeviceChangeRequests_UserId_Status] ON [DeviceChangeRequests];
                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLogs_CreatedAt' AND object_id = OBJECT_ID(N'[AuditLogs]'))
                    DROP INDEX [IX_AuditLogs_CreatedAt] ON [AuditLogs];
                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLogs_EntityType_EntityId' AND object_id = OBJECT_ID(N'[AuditLogs]'))
                    DROP INDEX [IX_AuditLogs_EntityType_EntityId] ON [AuditLogs];
                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLogs_UserId_Action' AND object_id = OBJECT_ID(N'[AuditLogs]'))
                    DROP INDEX [IX_AuditLogs_UserId_Action] ON [AuditLogs];
                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AttendanceSessions_IsActive_EndTime' AND object_id = OBJECT_ID(N'[AttendanceSessions]'))
                    DROP INDEX [IX_AttendanceSessions_IsActive_EndTime] ON [AttendanceSessions];
                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AttendanceSessions_StartTime' AND object_id = OBJECT_ID(N'[AttendanceSessions]'))
                    DROP INDEX [IX_AttendanceSessions_StartTime] ON [AttendanceSessions];");

            // Restore original single-column indexes
            migrationBuilder.Sql(@"
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_StudentDevices_UserId' AND object_id = OBJECT_ID(N'[StudentDevices]'))
                    CREATE INDEX [IX_StudentDevices_UserId] ON [StudentDevices] ([UserId]);
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_DeviceChangeRequests_UserId' AND object_id = OBJECT_ID(N'[DeviceChangeRequests]'))
                    CREATE INDEX [IX_DeviceChangeRequests_UserId] ON [DeviceChangeRequests] ([UserId]);
                IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLogs_UserId' AND object_id = OBJECT_ID(N'[AuditLogs]'))
                    CREATE INDEX [IX_AuditLogs_UserId] ON [AuditLogs] ([UserId]);");
        }
    }
}
