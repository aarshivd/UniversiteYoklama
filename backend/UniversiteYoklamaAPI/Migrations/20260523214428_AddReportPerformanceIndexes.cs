using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddReportPerformanceIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_StudentCourses_CourseId",
                table: "StudentCourses");

            migrationBuilder.DropIndex(
                name: "IX_AttendanceSessions_CourseId",
                table: "AttendanceSessions");

            migrationBuilder.CreateIndex(
                name: "IX_StudentCourses_CourseId_IsActive",
                table: "StudentCourses",
                columns: new[] { "CourseId", "IsActive" });

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceSessions_CourseId_StartTime",
                table: "AttendanceSessions",
                columns: new[] { "CourseId", "StartTime" });

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceRecords_StudentId_IsPresent",
                table: "AttendanceRecords",
                columns: new[] { "StudentId", "IsPresent" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_StudentCourses_CourseId_IsActive",
                table: "StudentCourses");

            migrationBuilder.DropIndex(
                name: "IX_AttendanceSessions_CourseId_StartTime",
                table: "AttendanceSessions");

            migrationBuilder.DropIndex(
                name: "IX_AttendanceRecords_StudentId_IsPresent",
                table: "AttendanceRecords");

            migrationBuilder.CreateIndex(
                name: "IX_StudentCourses_CourseId",
                table: "StudentCourses",
                column: "CourseId");

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceSessions_CourseId",
                table: "AttendanceSessions",
                column: "CourseId");
        }
    }
}
