using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class BusinessLogicFixes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_DeviceChangeRequests_Users_UserId",
                table: "DeviceChangeRequests");

            migrationBuilder.DropForeignKey(
                name: "FK_Excuses_AttendanceRecords_AttendanceRecordId",
                table: "Excuses");

            migrationBuilder.DropForeignKey(
                name: "FK_Notifications_Users_UserId",
                table: "Notifications");

            migrationBuilder.DropForeignKey(
                name: "FK_StudentDevices_Users_UserId",
                table: "StudentDevices");

            migrationBuilder.DropIndex(
                name: "IX_SessionTemplates_Course_Schedule",
                table: "SessionTemplates");

            migrationBuilder.DropIndex(
                name: "IX_Notifications_UserId_IsRead",
                table: "Notifications");

            migrationBuilder.AddColumn<bool>(
                name: "ForcePasswordChange",
                table: "Users",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddCheckConstraint(
                name: "CK_SingleSessions_DateRange",
                table: "SingleSessions",
                sql: "[StartDateTime] < [EndDateTime]");

            // Duplicate verileri temizle — UNIQUE INDEX olusturulmadan once
            migrationBuilder.Sql(@"
                DELETE FROM SessionTemplates WHERE Id NOT IN (
                    SELECT MIN(Id) FROM SessionTemplates
                    GROUP BY CourseId, DayOfWeek, StartTime
                );
            ");

            migrationBuilder.CreateIndex(
                name: "IX_SessionTemplates_Course_Schedule",
                table: "SessionTemplates",
                columns: new[] { "CourseId", "DayOfWeek", "StartTime" },
                unique: true);

            migrationBuilder.AddCheckConstraint(
                name: "CK_SessionTemplates_TimeRange",
                table: "SessionTemplates",
                sql: "[StartTime] < [EndTime]");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Semesters_DateRange",
                table: "Semesters",
                sql: "[StartDate] < [EndDate]");

            migrationBuilder.CreateIndex(
                name: "IX_Notifications_UserId_IsRead_CreatedAt",
                table: "Notifications",
                columns: new[] { "UserId", "IsRead", "CreatedAt" });

            migrationBuilder.AddCheckConstraint(
                name: "CK_Excuses_Status",
                table: "Excuses",
                sql: "[Status] IN (0, 1, 2)");

            migrationBuilder.AddCheckConstraint(
                name: "CK_DeviceChangeRequests_Status",
                table: "DeviceChangeRequests",
                sql: "[Status] IN ('Pending','Approved','Rejected')");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Classrooms_Tolerance",
                table: "Classrooms",
                sql: "[Tolerance] > 0 AND [Tolerance] <= 1000");

            migrationBuilder.AddCheckConstraint(
                name: "CK_AttendanceRecords_Latitude",
                table: "AttendanceRecords",
                sql: "[LocationLatitude] IS NULL OR ([LocationLatitude] >= -90 AND [LocationLatitude] <= 90)");

            migrationBuilder.AddCheckConstraint(
                name: "CK_AttendanceRecords_Longitude",
                table: "AttendanceRecords",
                sql: "[LocationLongitude] IS NULL OR ([LocationLongitude] >= -180 AND [LocationLongitude] <= 180)");

            migrationBuilder.AddForeignKey(
                name: "FK_DeviceChangeRequests_Users_UserId",
                table: "DeviceChangeRequests",
                column: "UserId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Excuses_AttendanceRecords_AttendanceRecordId",
                table: "Excuses",
                column: "AttendanceRecordId",
                principalTable: "AttendanceRecords",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Notifications_Users_UserId",
                table: "Notifications",
                column: "UserId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_StudentDevices_Users_UserId",
                table: "StudentDevices",
                column: "UserId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_DeviceChangeRequests_Users_UserId",
                table: "DeviceChangeRequests");

            migrationBuilder.DropForeignKey(
                name: "FK_Excuses_AttendanceRecords_AttendanceRecordId",
                table: "Excuses");

            migrationBuilder.DropForeignKey(
                name: "FK_Notifications_Users_UserId",
                table: "Notifications");

            migrationBuilder.DropForeignKey(
                name: "FK_StudentDevices_Users_UserId",
                table: "StudentDevices");

            migrationBuilder.DropCheckConstraint(
                name: "CK_SingleSessions_DateRange",
                table: "SingleSessions");

            migrationBuilder.DropIndex(
                name: "IX_SessionTemplates_Course_Schedule",
                table: "SessionTemplates");

            migrationBuilder.DropCheckConstraint(
                name: "CK_SessionTemplates_TimeRange",
                table: "SessionTemplates");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Semesters_DateRange",
                table: "Semesters");

            migrationBuilder.DropIndex(
                name: "IX_Notifications_UserId_IsRead_CreatedAt",
                table: "Notifications");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Excuses_Status",
                table: "Excuses");

            migrationBuilder.DropCheckConstraint(
                name: "CK_DeviceChangeRequests_Status",
                table: "DeviceChangeRequests");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Classrooms_Tolerance",
                table: "Classrooms");

            migrationBuilder.DropCheckConstraint(
                name: "CK_AttendanceRecords_Latitude",
                table: "AttendanceRecords");

            migrationBuilder.DropCheckConstraint(
                name: "CK_AttendanceRecords_Longitude",
                table: "AttendanceRecords");

            migrationBuilder.DropColumn(
                name: "ForcePasswordChange",
                table: "Users");

            migrationBuilder.CreateIndex(
                name: "IX_SessionTemplates_Course_Schedule",
                table: "SessionTemplates",
                columns: new[] { "CourseId", "DayOfWeek", "StartTime" });

            migrationBuilder.CreateIndex(
                name: "IX_Notifications_UserId_IsRead",
                table: "Notifications",
                columns: new[] { "UserId", "IsRead" });

            migrationBuilder.AddForeignKey(
                name: "FK_DeviceChangeRequests_Users_UserId",
                table: "DeviceChangeRequests",
                column: "UserId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Excuses_AttendanceRecords_AttendanceRecordId",
                table: "Excuses",
                column: "AttendanceRecordId",
                principalTable: "AttendanceRecords",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Notifications_Users_UserId",
                table: "Notifications",
                column: "UserId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_StudentDevices_Users_UserId",
                table: "StudentDevices",
                column: "UserId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
