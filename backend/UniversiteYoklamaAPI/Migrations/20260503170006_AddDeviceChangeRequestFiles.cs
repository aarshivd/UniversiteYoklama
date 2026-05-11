using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddDeviceChangeRequestFiles : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "DeviceChangeRequestFiles",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    DeviceChangeRequestId = table.Column<int>(type: "int", nullable: true),
                    FileContent = table.Column<byte[]>(type: "varbinary(max)", nullable: false),
                    ContentType = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    OriginalFileName = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                    FileSize = table.Column<long>(type: "bigint", nullable: false),
                    UploadedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DeviceChangeRequestFiles", x => x.Id);
                    table.ForeignKey(
                        name: "FK_DeviceChangeRequestFiles_DeviceChangeRequests_DeviceChangeRequestId",
                        column: x => x.DeviceChangeRequestId,
                        principalTable: "DeviceChangeRequests",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_DeviceChangeRequestFiles_RequestId",
                table: "DeviceChangeRequestFiles",
                column: "DeviceChangeRequestId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "DeviceChangeRequestFiles");
        }
    }
}
