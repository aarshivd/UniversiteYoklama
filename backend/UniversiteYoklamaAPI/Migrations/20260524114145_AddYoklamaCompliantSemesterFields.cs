using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddYoklamaCompliantSemesterFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ExamSessions_Semesters_SemesterId",
                table: "ExamSessions");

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
                name: "DeletedAt",
                table: "Semesters",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "DeletedBy",
                table: "Semesters",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "InstructionType",
                table: "Semesters",
                type: "int",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<byte[]>(
                name: "RowVersion",
                table: "Semesters",
                type: "rowversion",
                rowVersion: true,
                nullable: true);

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

            migrationBuilder.AddColumn<int>(
                name: "Status",
                table: "Semesters",
                type: "int",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<int>(
                name: "TeachingWeeks",
                table: "Semesters",
                type: "int",
                nullable: false,
                defaultValue: 14);

            migrationBuilder.AddColumn<int>(
                name: "Term",
                table: "Semesters",
                type: "int",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "Semesters",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "UpdatedBy",
                table: "Semesters",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Semesters_AcademicYear_Term",
                table: "Semesters",
                columns: new[] { "AcademicYear", "Term" });

            migrationBuilder.CreateIndex(
                name: "IX_Semesters_DepartmentId_Status",
                table: "Semesters",
                columns: new[] { "DepartmentId", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_Semesters_StartDate_EndDate",
                table: "Semesters",
                columns: new[] { "StartDate", "EndDate" });

            migrationBuilder.Sql(
                "ALTER TABLE [Semesters] WITH NOCHECK ADD CONSTRAINT [CK_Semesters_DurationCap] CHECK (DATEDIFF(DAY, [StartDate], [EndDate]) BETWEEN 28 AND 366)");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Semesters_NoDeletedCurrent",
                table: "Semesters",
                sql: "NOT ([IsCurrent] = 1 AND [IsActive] = 0)");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Semesters_SemesterBreakRange",
                table: "Semesters",
                sql: "[SemesterBreakStart] IS NULL OR [SemesterBreakEnd] IS NULL OR [SemesterBreakStart] < [SemesterBreakEnd]");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Semesters_TeachingWeeks",
                table: "Semesters",
                sql: "[TeachingWeeks] BETWEEN 5 AND 20");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Semesters_ThresholdPractice",
                table: "Semesters",
                sql: "[AttendanceThresholdPractice] BETWEEN 50 AND 100");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Semesters_ThresholdTheory",
                table: "Semesters",
                sql: "[AttendanceThresholdTheory] BETWEEN 50 AND 100");

            migrationBuilder.AddForeignKey(
                name: "FK_ExamSessions_Semesters_SemesterId",
                table: "ExamSessions",
                column: "SemesterId",
                principalTable: "Semesters",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            // Faz 2 D3: backfill script — mevcut semester'lar için akıllı default'lar.
            // Term: SemesterCode'dan parse (Güz/Bahar). Turkish char-safe (ü → u replace).
            // TeachingWeeks: EndDate-StartDate'ten hesapla, max 14 hafta cap.
            // Status: tarih bazlı (Planned/Active/Completed).
            // UpdatedAt: CreatedDate ile init.
            migrationBuilder.Sql(@"
                -- Term backfill (Güz/Fall = 1, Bahar/Spring = 2; default Fall)
                UPDATE Semesters SET Term = 1
                WHERE Term = 1 AND (
                    LOWER(REPLACE(SemesterCode, N'ü', N'u')) LIKE N'%guz%'
                    OR LOWER(SemesterCode) LIKE N'%fall%'
                );
                UPDATE Semesters SET Term = 2
                WHERE LOWER(SemesterCode) LIKE N'%bahar%'
                   OR LOWER(SemesterCode) LIKE N'%spring%';

                -- TeachingWeeks backfill (mevcut süreden hesapla, 5-14 aralığında cap)
                UPDATE Semesters
                SET TeachingWeeks =
                    CASE
                        WHEN DATEDIFF(DAY, StartDate, EndDate) / 7 < 5 THEN 5
                        WHEN DATEDIFF(DAY, StartDate, EndDate) / 7 > 14 THEN 14
                        ELSE DATEDIFF(DAY, StartDate, EndDate) / 7
                    END
                WHERE TeachingWeeks = 14 AND EndDate IS NOT NULL AND StartDate IS NOT NULL;

                -- Status backfill (Planned=1, Active=2, Completed=3)
                DECLARE @now DATETIME2 = SYSUTCDATETIME();
                UPDATE Semesters
                SET Status = CASE
                    WHEN @now < StartDate THEN 1
                    WHEN @now > EndDate THEN 3
                    ELSE 2
                END
                WHERE Status = 1;

                -- UpdatedAt init (audit baseline)
                UPDATE Semesters SET UpdatedAt = CreatedDate WHERE UpdatedAt IS NULL;
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ExamSessions_Semesters_SemesterId",
                table: "ExamSessions");

            migrationBuilder.DropIndex(
                name: "IX_Semesters_AcademicYear_Term",
                table: "Semesters");

            migrationBuilder.DropIndex(
                name: "IX_Semesters_DepartmentId_Status",
                table: "Semesters");

            migrationBuilder.DropIndex(
                name: "IX_Semesters_StartDate_EndDate",
                table: "Semesters");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Semesters_DurationCap",
                table: "Semesters");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Semesters_NoDeletedCurrent",
                table: "Semesters");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Semesters_SemesterBreakRange",
                table: "Semesters");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Semesters_TeachingWeeks",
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
                name: "DeletedAt",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "InstructionType",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "RowVersion",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "SemesterBreakEnd",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "SemesterBreakStart",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "Status",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "TeachingWeeks",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "Term",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "Semesters");

            migrationBuilder.AddForeignKey(
                name: "FK_ExamSessions_Semesters_SemesterId",
                table: "ExamSessions",
                column: "SemesterId",
                principalTable: "Semesters",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
