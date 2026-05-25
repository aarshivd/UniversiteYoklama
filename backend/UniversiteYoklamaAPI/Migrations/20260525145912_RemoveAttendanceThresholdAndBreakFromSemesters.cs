using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class RemoveAttendanceThresholdAndBreakFromSemesters : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Semesters_SemesterBreakRange",
                table: "Semesters");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Semesters_ThresholdPractice",
                table: "Semesters");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Semesters_ThresholdTheory",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "AttendanceThresholdPractice",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "AttendanceThresholdTheory",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "SemesterBreakEnd",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "SemesterBreakStart",
                table: "Semesters");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "AttendanceThresholdPractice",
                table: "Semesters",
                type: "decimal(5,2)",
                nullable: false,
                defaultValue: 80m);

            migrationBuilder.AddColumn<decimal>(
                name: "AttendanceThresholdTheory",
                table: "Semesters",
                type: "decimal(5,2)",
                nullable: false,
                defaultValue: 70m);

            migrationBuilder.AddColumn<DateTime>(
                name: "SemesterBreakEnd",
                table: "Semesters",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "SemesterBreakStart",
                table: "Semesters",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "CK_Semesters_SemesterBreakRange",
                table: "Semesters",
                sql: "[SemesterBreakStart] IS NULL OR [SemesterBreakEnd] IS NULL OR [SemesterBreakStart] < [SemesterBreakEnd]");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Semesters_ThresholdPractice",
                table: "Semesters",
                sql: "[AttendanceThresholdPractice] BETWEEN 50 AND 100");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Semesters_ThresholdTheory",
                table: "Semesters",
                sql: "[AttendanceThresholdTheory] BETWEEN 50 AND 100");
        }
    }
}
