using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class MigrateFilesToBinaryStorage : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1. Yeni sütunları ekle (FilePath hala mevcut)
            migrationBuilder.AddColumn<string>(
                name: "ContentType",
                table: "ExcuseFiles",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "application/octet-stream");

            migrationBuilder.AddColumn<byte[]>(
                name: "FileContent",
                table: "ExcuseFiles",
                type: "varbinary(max)",
                nullable: false,
                defaultValue: new byte[0]);

            // 2. Mevcut FilePath'den ContentType belirle
            migrationBuilder.Sql(@"
                UPDATE ExcuseFiles SET ContentType =
                    CASE
                        WHEN FilePath LIKE '%.pdf' THEN 'application/pdf'
                        WHEN FilePath LIKE '%.jpg' OR FilePath LIKE '%.jpeg' THEN 'image/jpeg'
                        WHEN FilePath LIKE '%.png' THEN 'image/png'
                        WHEN FilePath LIKE '%.doc' THEN 'application/msword'
                        WHEN FilePath LIKE '%.docx' THEN 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                        ELSE 'application/octet-stream'
                    END
                WHERE FilePath IS NOT NULL AND FilePath <> '';
            ");

            // 3. ExcuseId nullable yap
            migrationBuilder.AlterColumn<int>(
                name: "ExcuseId",
                table: "ExcuseFiles",
                type: "int",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int");

            // 4. FilePath sütununu kaldır
            migrationBuilder.DropColumn(
                name: "FilePath",
                table: "ExcuseFiles");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ContentType",
                table: "ExcuseFiles");

            migrationBuilder.DropColumn(
                name: "FileContent",
                table: "ExcuseFiles");

            migrationBuilder.AlterColumn<int>(
                name: "ExcuseId",
                table: "ExcuseFiles",
                type: "int",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FilePath",
                table: "ExcuseFiles",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: false,
                defaultValue: "");
        }
    }
}
