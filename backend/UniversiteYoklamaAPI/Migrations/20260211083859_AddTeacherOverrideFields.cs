using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddTeacherOverrideFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "TeacherId",
                table: "SingleSessions",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "OverrideTeacherId",
                table: "SessionTemplateOverrides",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_SingleSessions_TeacherId",
                table: "SingleSessions",
                column: "TeacherId");

            migrationBuilder.CreateIndex(
                name: "IX_SessionTemplateOverrides_OverrideTeacherId",
                table: "SessionTemplateOverrides",
                column: "OverrideTeacherId");

            migrationBuilder.AddForeignKey(
                name: "FK_SessionTemplateOverrides_Users_OverrideTeacherId",
                table: "SessionTemplateOverrides",
                column: "OverrideTeacherId",
                principalTable: "Users",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_SingleSessions_Users_TeacherId",
                table: "SingleSessions",
                column: "TeacherId",
                principalTable: "Users",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_SessionTemplateOverrides_Users_OverrideTeacherId",
                table: "SessionTemplateOverrides");

            migrationBuilder.DropForeignKey(
                name: "FK_SingleSessions_Users_TeacherId",
                table: "SingleSessions");

            migrationBuilder.DropIndex(
                name: "IX_SingleSessions_TeacherId",
                table: "SingleSessions");

            migrationBuilder.DropIndex(
                name: "IX_SessionTemplateOverrides_OverrideTeacherId",
                table: "SessionTemplateOverrides");

            migrationBuilder.DropColumn(
                name: "TeacherId",
                table: "SingleSessions");

            migrationBuilder.DropColumn(
                name: "OverrideTeacherId",
                table: "SessionTemplateOverrides");
        }
    }
}
