using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddIpFieldsToAttendanceAttempt : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DeviceHash",
                table: "AttendanceAttempts",
                type: "nvarchar(256)",
                maxLength: 256,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "IpAddress",
                table: "AttendanceAttempts",
                type: "nvarchar(45)",
                maxLength: 45,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "UserAgent",
                table: "AttendanceAttempts",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DeviceHash",
                table: "AttendanceAttempts");

            migrationBuilder.DropColumn(
                name: "IpAddress",
                table: "AttendanceAttempts");

            migrationBuilder.DropColumn(
                name: "UserAgent",
                table: "AttendanceAttempts");
        }
    }
}
