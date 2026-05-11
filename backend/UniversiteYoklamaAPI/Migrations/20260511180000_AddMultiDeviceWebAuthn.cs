using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    public partial class AddMultiDeviceWebAuthn : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_WebAuthnCredentials_UserId_Platform_SingleActive' AND object_id = OBJECT_ID('WebAuthnCredentials'))
                    DROP INDEX IX_WebAuthnCredentials_UserId_Platform_SingleActive ON WebAuthnCredentials;
            ");

            migrationBuilder.Sql(@"
                IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('WebAuthnCredentials') AND name = 'IsPrimary')
                    ALTER TABLE WebAuthnCredentials ADD IsPrimary BIT NOT NULL DEFAULT 1;
            ");

            migrationBuilder.CreateIndex(
                name: "IX_WebAuthnCredentials_UserId_Platform_Active",
                table: "WebAuthnCredentials",
                columns: new[] { "UserId", "Platform" },
                filter: "[IsActive] = 1");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_WebAuthnCredentials_UserId_Platform_Active",
                table: "WebAuthnCredentials");

            migrationBuilder.Sql(@"
                IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('WebAuthnCredentials') AND name = 'IsPrimary')
                    ALTER TABLE WebAuthnCredentials DROP COLUMN IsPrimary;
            ");
        }
    }
}
