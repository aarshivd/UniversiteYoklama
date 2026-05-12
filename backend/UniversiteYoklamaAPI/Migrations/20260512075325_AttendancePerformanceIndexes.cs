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
            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AttendanceRecords_SessionId' AND object_id = OBJECT_ID('AttendanceRecords'))
    CREATE INDEX [IX_AttendanceRecords_SessionId] ON [AttendanceRecords] ([SessionId]);");

            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AttendanceRecords_StudentId' AND object_id = OBJECT_ID('AttendanceRecords'))
    CREATE INDEX [IX_AttendanceRecords_StudentId] ON [AttendanceRecords] ([StudentId]);");

            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AttendanceRecords_Timestamp' AND object_id = OBJECT_ID('AttendanceRecords'))
    CREATE INDEX [IX_AttendanceRecords_Timestamp] ON [AttendanceRecords] ([Timestamp]);");

            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ExamSessions_StartDateTime_IsActive' AND object_id = OBJECT_ID('ExamSessions'))
    CREATE INDEX [IX_ExamSessions_StartDateTime_IsActive] ON [ExamSessions] ([StartDateTime], [IsActive]);");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ExamSessions_StartDateTime_IsActive') DROP INDEX [IX_ExamSessions_StartDateTime_IsActive] ON [ExamSessions];");
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AttendanceRecords_Timestamp') DROP INDEX [IX_AttendanceRecords_Timestamp] ON [AttendanceRecords];");
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AttendanceRecords_StudentId') DROP INDEX [IX_AttendanceRecords_StudentId] ON [AttendanceRecords];");
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AttendanceRecords_SessionId') DROP INDEX [IX_AttendanceRecords_SessionId] ON [AttendanceRecords];");
        }
    }
}
