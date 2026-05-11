using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddBlockSessionFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "BlockGroupId",
                table: "AttendanceSessions",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "BlockOwnerSessionId",
                table: "AttendanceSessions",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<byte>(
                name: "BlockSize",
                table: "AttendanceSessions",
                type: "tinyint",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceSessions_BlockGroupId",
                table: "AttendanceSessions",
                column: "BlockGroupId",
                filter: "[BlockGroupId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceSessions_BlockOwnerSessionId",
                table: "AttendanceSessions",
                column: "BlockOwnerSessionId",
                filter: "[BlockOwnerSessionId] IS NOT NULL");

            migrationBuilder.AddForeignKey(
                name: "FK_AttendanceSessions_AttendanceSessions_BlockOwnerSessionId",
                table: "AttendanceSessions",
                column: "BlockOwnerSessionId",
                principalTable: "AttendanceSessions",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_AttendanceSessions_AttendanceSessions_BlockOwnerSessionId",
                table: "AttendanceSessions");

            migrationBuilder.DropIndex(
                name: "IX_AttendanceSessions_BlockGroupId",
                table: "AttendanceSessions");

            migrationBuilder.DropIndex(
                name: "IX_AttendanceSessions_BlockOwnerSessionId",
                table: "AttendanceSessions");

            migrationBuilder.DropColumn(
                name: "BlockGroupId",
                table: "AttendanceSessions");

            migrationBuilder.DropColumn(
                name: "BlockOwnerSessionId",
                table: "AttendanceSessions");

            migrationBuilder.DropColumn(
                name: "BlockSize",
                table: "AttendanceSessions");
        }
    }
}
