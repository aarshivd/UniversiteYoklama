using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class SessionOverrideUniqueIndex : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_SessionTemplateOverrides_SessionTemplateId",
                table: "SessionTemplateOverrides");

            migrationBuilder.CreateIndex(
                name: "IX_SessionTemplateOverrides_Unique_Active",
                table: "SessionTemplateOverrides",
                columns: new[] { "SessionTemplateId", "OverrideDate" },
                unique: true,
                filter: "[IsActive] = 1");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_SessionTemplateOverrides_Unique_Active",
                table: "SessionTemplateOverrides");

            migrationBuilder.CreateIndex(
                name: "IX_SessionTemplateOverrides_SessionTemplateId",
                table: "SessionTemplateOverrides",
                column: "SessionTemplateId");
        }
    }
}
