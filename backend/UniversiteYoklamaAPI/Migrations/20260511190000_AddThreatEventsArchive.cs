using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    public partial class AddThreatEventsArchive : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'ThreatEventsArchive') AND type = 'U')
                BEGIN
                    CREATE TABLE ThreatEventsArchive (
                        Id INT NOT NULL IDENTITY,
                        UserId INT NULL,
                        DeviceFingerprintHash NVARCHAR(256) NULL,
                        ThreatType NVARCHAR(64) NOT NULL,
                        Severity NVARCHAR(16) NOT NULL,
                        IpAddress NVARCHAR(45) NULL,
                        UserAgent NVARCHAR(500) NULL,
                        Platform NVARCHAR(16) NULL,
                        CreatedAt DATETIME2 NOT NULL,
                        ArchivedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                        CONSTRAINT PK_ThreatEventsArchive PRIMARY KEY (Id)
                    );
                    CREATE INDEX IX_ThreatEventsArchive_ArchivedAt ON ThreatEventsArchive (ArchivedAt);
                    CREATE INDEX IX_ThreatEventsArchive_CreatedAt ON ThreatEventsArchive (CreatedAt);
                END
            ");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                IF EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'ThreatEventsArchive') AND type = 'U')
                    DROP TABLE ThreatEventsArchive;
            ");
        }
    }
}
