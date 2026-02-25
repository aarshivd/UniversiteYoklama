using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddWebAuthnBackupFlags : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "BackupEligible",
                table: "WebAuthnCredentials",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "BackupState",
                table: "WebAuthnCredentials",
                type: "bit",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "BackupEligible",
                table: "WebAuthnCredentials");

            migrationBuilder.DropColumn(
                name: "BackupState",
                table: "WebAuthnCredentials");
        }
    }
}
