using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddDeviceChangeVerificationFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DeviceChangeVerificationCode",
                table: "Users",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeviceChangeVerificationCodeExpiry",
                table: "Users",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DeviceChangeVerifiedToken",
                table: "Users",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeviceChangeVerifiedTokenExpiry",
                table: "Users",
                type: "datetime2",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DeviceChangeVerificationCode",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "DeviceChangeVerificationCodeExpiry",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "DeviceChangeVerifiedToken",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "DeviceChangeVerifiedTokenExpiry",
                table: "Users");
        }
    }
}
