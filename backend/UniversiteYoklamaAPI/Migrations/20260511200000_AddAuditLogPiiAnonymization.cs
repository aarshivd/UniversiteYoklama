using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    public partial class AddAuditLogPiiAnonymization : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                IF NOT EXISTS (
                    SELECT 1 FROM sys.columns
                    WHERE object_id = OBJECT_ID(N'AuditLogs') AND name = 'IsAnonymized'
                )
                BEGIN
                    ALTER TABLE AuditLogs ADD IsAnonymized BIT NOT NULL DEFAULT 0;
                END
            ");

            migrationBuilder.Sql(@"
                IF NOT EXISTS (
                    SELECT 1 FROM sys.columns
                    WHERE object_id = OBJECT_ID(N'AuditLogArchives') AND name = 'IsAnonymized'
                )
                BEGIN
                    ALTER TABLE AuditLogArchives ADD IsAnonymized BIT NOT NULL DEFAULT 0;
                END
            ");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                IF EXISTS (
                    SELECT 1 FROM sys.columns
                    WHERE object_id = OBJECT_ID(N'AuditLogs') AND name = 'IsAnonymized'
                )
                BEGIN
                    ALTER TABLE AuditLogs DROP COLUMN IsAnonymized;
                END
            ");

            migrationBuilder.Sql(@"
                IF EXISTS (
                    SELECT 1 FROM sys.columns
                    WHERE object_id = OBJECT_ID(N'AuditLogArchives') AND name = 'IsAnonymized'
                )
                BEGIN
                    ALTER TABLE AuditLogArchives DROP COLUMN IsAnonymized;
                END
            ");
        }
    }
}
