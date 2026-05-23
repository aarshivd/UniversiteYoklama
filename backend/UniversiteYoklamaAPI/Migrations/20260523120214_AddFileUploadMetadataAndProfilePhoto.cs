using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddFileUploadMetadataAndProfilePhoto : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<byte[]>(
                name: "ProfilePhoto",
                table: "Users",
                type: "varbinary(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ProfilePhotoContentType",
                table: "Users",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ProfilePhotoUpdatedAt",
                table: "Users",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Category",
                table: "Notifications",
                type: "int",
                nullable: false,
                defaultValue: 8);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "Notifications",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "MessageKey",
                table: "Notifications",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "MessageParamsJson",
                table: "Notifications",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ReadAt",
                table: "Notifications",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "UploadedByUserId",
                table: "ExcuseFiles",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "UploadedByUserId",
                table: "DeviceChangeRequestFiles",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Notifications_IsDeleted_IsRead_CreatedAt",
                table: "Notifications",
                columns: new[] { "IsDeleted", "IsRead", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_Notifications_UserId_Category_IsRead_CreatedAt",
                table: "Notifications",
                columns: new[] { "UserId", "Category", "IsRead", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_ExcuseFiles_UploadedByUserId",
                table: "ExcuseFiles",
                column: "UploadedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_DeviceChangeRequestFiles_UploadedByUserId",
                table: "DeviceChangeRequestFiles",
                column: "UploadedByUserId");

            migrationBuilder.AddForeignKey(
                name: "FK_DeviceChangeRequestFiles_Users_UploadedByUserId",
                table: "DeviceChangeRequestFiles",
                column: "UploadedByUserId",
                principalTable: "Users",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_ExcuseFiles_Users_UploadedByUserId",
                table: "ExcuseFiles",
                column: "UploadedByUserId",
                principalTable: "Users",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_DeviceChangeRequestFiles_Users_UploadedByUserId",
                table: "DeviceChangeRequestFiles");

            migrationBuilder.DropForeignKey(
                name: "FK_ExcuseFiles_Users_UploadedByUserId",
                table: "ExcuseFiles");

            migrationBuilder.DropIndex(
                name: "IX_Notifications_IsDeleted_IsRead_CreatedAt",
                table: "Notifications");

            migrationBuilder.DropIndex(
                name: "IX_Notifications_UserId_Category_IsRead_CreatedAt",
                table: "Notifications");

            migrationBuilder.DropIndex(
                name: "IX_ExcuseFiles_UploadedByUserId",
                table: "ExcuseFiles");

            migrationBuilder.DropIndex(
                name: "IX_DeviceChangeRequestFiles_UploadedByUserId",
                table: "DeviceChangeRequestFiles");

            migrationBuilder.DropColumn(
                name: "ProfilePhoto",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "ProfilePhotoContentType",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "ProfilePhotoUpdatedAt",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "Category",
                table: "Notifications");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "Notifications");

            migrationBuilder.DropColumn(
                name: "MessageKey",
                table: "Notifications");

            migrationBuilder.DropColumn(
                name: "MessageParamsJson",
                table: "Notifications");

            migrationBuilder.DropColumn(
                name: "ReadAt",
                table: "Notifications");

            migrationBuilder.DropColumn(
                name: "UploadedByUserId",
                table: "ExcuseFiles");

            migrationBuilder.DropColumn(
                name: "UploadedByUserId",
                table: "DeviceChangeRequestFiles");
        }
    }
}
