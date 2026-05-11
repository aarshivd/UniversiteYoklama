using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class FixDeviceChangeRequestStatusConstraint : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Drop existing constraint (idempotent — only if exists)
            migrationBuilder.Sql(
                "IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_DeviceChangeRequests_Status') " +
                "ALTER TABLE [DeviceChangeRequests] DROP CONSTRAINT [CK_DeviceChangeRequests_Status];");

            // Add new constraint with full DeviceChangeStatus enum coverage (5 values)
            migrationBuilder.Sql(
                "ALTER TABLE [DeviceChangeRequests] ADD CONSTRAINT [CK_DeviceChangeRequests_Status] " +
                "CHECK ([Status] IN ('Pending', 'Approved', 'Rejected', 'Expired', 'Cancelled'));");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_DeviceChangeRequests_Status') " +
                "ALTER TABLE [DeviceChangeRequests] DROP CONSTRAINT [CK_DeviceChangeRequests_Status];");

            migrationBuilder.Sql(
                "ALTER TABLE [DeviceChangeRequests] ADD CONSTRAINT [CK_DeviceChangeRequests_Status] " +
                "CHECK ([Status] IN ('Pending', 'Approved', 'Rejected'));");
        }
    }
}
