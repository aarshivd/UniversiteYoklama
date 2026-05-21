using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddFailedByAbsenceToStudentCourse : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "FailedByAbsenceAt",
                table: "StudentCourses",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "FailedPracticalAbsences",
                table: "StudentCourses",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "FailedTheoreticalAbsences",
                table: "StudentCourses",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsFailedByAbsence",
                table: "StudentCourses",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateIndex(
                name: "IX_StudentCourses_Semester_Failed",
                table: "StudentCourses",
                columns: new[] { "SemesterId", "IsFailedByAbsence" },
                filter: "[IsFailedByAbsence] = 1");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_StudentCourses_Semester_Failed",
                table: "StudentCourses");

            migrationBuilder.DropColumn(
                name: "FailedByAbsenceAt",
                table: "StudentCourses");

            migrationBuilder.DropColumn(
                name: "FailedPracticalAbsences",
                table: "StudentCourses");

            migrationBuilder.DropColumn(
                name: "FailedTheoreticalAbsences",
                table: "StudentCourses");

            migrationBuilder.DropColumn(
                name: "IsFailedByAbsence",
                table: "StudentCourses");
        }
    }
}
