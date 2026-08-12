using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class RemoveTeachingWeeksAndInstructionType : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Semesters_TeachingWeeks",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "InstructionType",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "TeachingWeeks",
                table: "Semesters");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "InstructionType",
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

            migrationBuilder.AddCheckConstraint(
                name: "CK_Semesters_TeachingWeeks",
                table: "Semesters",
                sql: "[TeachingWeeks] BETWEEN 5 AND 20");
        }
    }
}
