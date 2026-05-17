using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddCompositeIndexesAttendanceRecords : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AttendanceRecords_SessionId_StudentId_Timestamp' AND object_id = OBJECT_ID('AttendanceRecords'))
    CREATE NONCLUSTERED INDEX [IX_AttendanceRecords_SessionId_StudentId_Timestamp]
    ON [AttendanceRecords] ([SessionId], [StudentId], [Timestamp])
    INCLUDE ([IsLocationValid], [IpAddress]);");

            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AttendanceRecords_SessionId_IpAddress_Filtered' AND object_id = OBJECT_ID('AttendanceRecords'))
    CREATE NONCLUSTERED INDEX [IX_AttendanceRecords_SessionId_IpAddress_Filtered]
    ON [AttendanceRecords] ([SessionId], [IpAddress])
    WHERE [IpAddress] IS NOT NULL;");

            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AttendanceSessions_CourseId_StartTime' AND object_id = OBJECT_ID('AttendanceSessions'))
    CREATE NONCLUSTERED INDEX [IX_AttendanceSessions_CourseId_StartTime]
    ON [AttendanceSessions] ([CourseId], [StartTime] DESC);");

            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AuditLogs_UserId_CreatedAt_Desc' AND object_id = OBJECT_ID('AuditLogs'))
    CREATE NONCLUSTERED INDEX [IX_AuditLogs_UserId_CreatedAt_Desc]
    ON [AuditLogs] ([UserId], [CreatedAt] DESC)
    INCLUDE ([Action], [EntityType]);");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AuditLogs_UserId_CreatedAt_Desc') DROP INDEX [IX_AuditLogs_UserId_CreatedAt_Desc] ON [AuditLogs];");
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AttendanceSessions_CourseId_StartTime') DROP INDEX [IX_AttendanceSessions_CourseId_StartTime] ON [AttendanceSessions];");
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AttendanceRecords_SessionId_IpAddress_Filtered') DROP INDEX [IX_AttendanceRecords_SessionId_IpAddress_Filtered] ON [AttendanceRecords];");
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AttendanceRecords_SessionId_StudentId_Timestamp') DROP INDEX [IX_AttendanceRecords_SessionId_StudentId_Timestamp] ON [AttendanceRecords];");
        }
    }
}
