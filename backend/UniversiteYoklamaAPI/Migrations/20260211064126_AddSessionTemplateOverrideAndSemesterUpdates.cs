using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddSessionTemplateOverrideAndSemesterUpdates : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SessionTemplateOverrides",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    SessionTemplateId = table.Column<int>(type: "int", nullable: false),
                    OverrideDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    OverrideStartTime = table.Column<TimeSpan>(type: "time", nullable: true),
                    OverrideEndTime = table.Column<TimeSpan>(type: "time", nullable: true),
                    OverrideClassroomId = table.Column<int>(type: "int", nullable: true),
                    Notes = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SessionTemplateOverrides", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SessionTemplateOverrides_Classrooms_OverrideClassroomId",
                        column: x => x.OverrideClassroomId,
                        principalTable: "Classrooms",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_SessionTemplateOverrides_SessionTemplates_SessionTemplateId",
                        column: x => x.SessionTemplateId,
                        principalTable: "SessionTemplates",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_SessionTemplateOverrides_Users_CreatedBy",
                        column: x => x.CreatedBy,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_SessionTemplateOverrides_CreatedBy",
                table: "SessionTemplateOverrides",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_SessionTemplateOverrides_OverrideClassroomId",
                table: "SessionTemplateOverrides",
                column: "OverrideClassroomId");

            migrationBuilder.CreateIndex(
                name: "IX_SessionTemplateOverrides_SessionTemplateId",
                table: "SessionTemplateOverrides",
                column: "SessionTemplateId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SessionTemplateOverrides");
        }
    }
}
