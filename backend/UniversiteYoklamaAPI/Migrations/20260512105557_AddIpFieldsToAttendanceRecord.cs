using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddIpFieldsToAttendanceRecord : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DeviceHash",
                table: "AttendanceRecords",
                type: "nvarchar(256)",
                maxLength: 256,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "IpAddress",
                table: "AttendanceRecords",
                type: "nvarchar(45)",
                maxLength: 45,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "UserAgent",
                table: "AttendanceRecords",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceRecords_SessionId_IpAddress",
                table: "AttendanceRecords",
                columns: new[] { "SessionId", "IpAddress" },
                filter: "[IpAddress] IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_AttendanceRecords_SessionId_IpAddress",
                table: "AttendanceRecords");

            migrationBuilder.DropColumn(
                name: "DeviceHash",
                table: "AttendanceRecords");

            migrationBuilder.DropColumn(
                name: "IpAddress",
                table: "AttendanceRecords");

            migrationBuilder.DropColumn(
                name: "UserAgent",
                table: "AttendanceRecords");
        }
    }
}
