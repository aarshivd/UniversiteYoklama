using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddExamSystem : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "FinalEndDate",
                table: "Semesters",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "FinalStartDate",
                table: "Semesters",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "MakeupEndDate",
                table: "Semesters",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "MakeupStartDate",
                table: "Semesters",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "MidtermEndDate",
                table: "Semesters",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "MidtermStartDate",
                table: "Semesters",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ExamSessionId",
                table: "AttendanceSessions",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ExamType",
                table: "AttendanceSessions",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ExamSessions",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CourseId = table.Column<int>(type: "int", nullable: false),
                    ClassroomId = table.Column<int>(type: "int", nullable: false),
                    SemesterId = table.Column<int>(type: "int", nullable: false),
                    TeacherId = table.Column<int>(type: "int", nullable: true),
                    ExamType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    StartDateTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                    EndDateTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Notes = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ExamSessions", x => x.Id);
                    table.CheckConstraint("CK_ExamSessions_DateRange", "[StartDateTime] < [EndDateTime]");
                    table.ForeignKey(
                        name: "FK_ExamSessions_Classrooms_ClassroomId",
                        column: x => x.ClassroomId,
                        principalTable: "Classrooms",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ExamSessions_Courses_CourseId",
                        column: x => x.CourseId,
                        principalTable: "Courses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ExamSessions_Semesters_SemesterId",
                        column: x => x.SemesterId,
                        principalTable: "Semesters",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ExamSessions_Users_CreatedBy",
                        column: x => x.CreatedBy,
                        principalTable: "Users",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_ExamSessions_Users_TeacherId",
                        column: x => x.TeacherId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.AddCheckConstraint(
                name: "CK_Semesters_FinalRange",
                table: "Semesters",
                sql: "[FinalStartDate] IS NULL OR [FinalEndDate] IS NULL OR [FinalStartDate] < [FinalEndDate]");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Semesters_MakeupRange",
                table: "Semesters",
                sql: "[MakeupStartDate] IS NULL OR [MakeupEndDate] IS NULL OR [MakeupStartDate] < [MakeupEndDate]");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Semesters_MidtermRange",
                table: "Semesters",
                sql: "[MidtermStartDate] IS NULL OR [MidtermEndDate] IS NULL OR [MidtermStartDate] < [MidtermEndDate]");

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceSessions_ExamSessionId",
                table: "AttendanceSessions",
                column: "ExamSessionId");

            migrationBuilder.CreateIndex(
                name: "IX_ExamSessions_ClassroomId",
                table: "ExamSessions",
                column: "ClassroomId");

            migrationBuilder.CreateIndex(
                name: "IX_ExamSessions_Course_Semester_Type",
                table: "ExamSessions",
                columns: new[] { "CourseId", "SemesterId", "ExamType" },
                unique: true,
                filter: "[IsActive] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_ExamSessions_CreatedBy",
                table: "ExamSessions",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_ExamSessions_Semester_Type",
                table: "ExamSessions",
                columns: new[] { "SemesterId", "ExamType" });

            migrationBuilder.CreateIndex(
                name: "IX_ExamSessions_TeacherId",
                table: "ExamSessions",
                column: "TeacherId");

            migrationBuilder.AddForeignKey(
                name: "FK_AttendanceSessions_ExamSessions_ExamSessionId",
                table: "AttendanceSessions",
                column: "ExamSessionId",
                principalTable: "ExamSessions",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_AttendanceSessions_ExamSessions_ExamSessionId",
                table: "AttendanceSessions");

            migrationBuilder.DropTable(
                name: "ExamSessions");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Semesters_FinalRange",
                table: "Semesters");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Semesters_MakeupRange",
                table: "Semesters");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Semesters_MidtermRange",
                table: "Semesters");

            migrationBuilder.DropIndex(
                name: "IX_AttendanceSessions_ExamSessionId",
                table: "AttendanceSessions");

            migrationBuilder.DropColumn(
                name: "FinalEndDate",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "FinalStartDate",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "MakeupEndDate",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "MakeupStartDate",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "MidtermEndDate",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "MidtermStartDate",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "ExamSessionId",
                table: "AttendanceSessions");

            migrationBuilder.DropColumn(
                name: "ExamType",
                table: "AttendanceSessions");
        }
    }
}
