using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class ExamSessionFkRestrict : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_AttendanceSessions_ExamSessions_ExamSessionId",
                table: "AttendanceSessions");

            migrationBuilder.AddForeignKey(
                name: "FK_AttendanceSessions_ExamSessions_ExamSessionId",
                table: "AttendanceSessions",
                column: "ExamSessionId",
                principalTable: "ExamSessions",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_AttendanceSessions_ExamSessions_ExamSessionId",
                table: "AttendanceSessions");

            migrationBuilder.AddForeignKey(
                name: "FK_AttendanceSessions_ExamSessions_ExamSessionId",
                table: "AttendanceSessions",
                column: "ExamSessionId",
                principalTable: "ExamSessions",
                principalColumn: "Id");
        }
    }
}
