using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddWebAuthnDeviceMetadata : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AttestationFormat",
                table: "WebAuthnCredentials",
                type: "nvarchar(32)",
                maxLength: 32,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Brand",
                table: "WebAuthnCredentials",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DeviceModel",
                table: "WebAuthnCredentials",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsHardwareBacked",
                table: "WebAuthnCredentials",
                type: "bit",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "OsVersion",
                table: "WebAuthnCredentials",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SecurityLevel",
                table: "WebAuthnCredentials",
                type: "nvarchar(32)",
                maxLength: 32,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AttestationFormat",
                table: "WebAuthnCredentials");

            migrationBuilder.DropColumn(
                name: "Brand",
                table: "WebAuthnCredentials");

            migrationBuilder.DropColumn(
                name: "DeviceModel",
                table: "WebAuthnCredentials");

            migrationBuilder.DropColumn(
                name: "IsHardwareBacked",
                table: "WebAuthnCredentials");

            migrationBuilder.DropColumn(
                name: "OsVersion",
                table: "WebAuthnCredentials");

            migrationBuilder.DropColumn(
                name: "SecurityLevel",
                table: "WebAuthnCredentials");
        }
    }
}
