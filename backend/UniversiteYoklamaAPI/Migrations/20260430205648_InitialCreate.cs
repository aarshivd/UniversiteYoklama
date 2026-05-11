using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace UniversiteYoklamaAPI.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AuditLogArchives",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<int>(type: "int", nullable: true),
                    Action = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Details = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    IpAddress = table.Column<string>(type: "nvarchar(45)", maxLength: 45, nullable: true),
                    UserAgent = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Endpoint = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: true),
                    HttpMethod = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: true),
                    IsSuccess = table.Column<bool>(type: "bit", nullable: false),
                    ErrorMessage = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    EntityType = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    EntityId = table.Column<int>(type: "int", nullable: true),
                    DeviceHash = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    Metadata = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    ArchivedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AuditLogArchives", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "AttendanceAttempts",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    SessionId = table.Column<int>(type: "int", nullable: false),
                    StudentId = table.Column<int>(type: "int", nullable: false),
                    AttemptTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                    LocationLatitude = table.Column<decimal>(type: "decimal(10,8)", precision: 10, scale: 8, nullable: true),
                    LocationLongitude = table.Column<decimal>(type: "decimal(11,8)", precision: 11, scale: 8, nullable: true),
                    DistanceFromClassroom = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: true),
                    IsLocationValid = table.Column<bool>(type: "bit", nullable: false),
                    IsSuccessful = table.Column<bool>(type: "bit", nullable: false),
                    FailureReason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AttendanceAttempts", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "AttendanceRecords",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    SessionId = table.Column<int>(type: "int", nullable: false),
                    StudentId = table.Column<int>(type: "int", nullable: false),
                    Timestamp = table.Column<DateTime>(type: "datetime2", nullable: false),
                    IsPresent = table.Column<bool>(type: "bit", nullable: false),
                    LocationLatitude = table.Column<decimal>(type: "decimal(10,8)", precision: 10, scale: 8, nullable: true),
                    LocationLongitude = table.Column<decimal>(type: "decimal(11,8)", precision: 11, scale: 8, nullable: true),
                    DistanceFromClassroom = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: true),
                    IsLocationValid = table.Column<bool>(type: "bit", nullable: false),
                    IsLocationMocked = table.Column<bool>(type: "bit", nullable: false),
                    LocationAccuracy = table.Column<double>(type: "float", nullable: true),
                    IsExcused = table.Column<bool>(type: "bit", nullable: false),
                    Status = table.Column<int>(type: "int", nullable: false),
                    MarkSource = table.Column<int>(type: "int", nullable: false, defaultValue: 0),
                    MarkedByUserId = table.Column<int>(type: "int", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AttendanceRecords", x => x.Id);
                    table.CheckConstraint("CK_AttendanceRecords_Latitude", "[LocationLatitude] IS NULL OR ([LocationLatitude] >= -90 AND [LocationLatitude] <= 90)");
                    table.CheckConstraint("CK_AttendanceRecords_Longitude", "[LocationLongitude] IS NULL OR ([LocationLongitude] >= -180 AND [LocationLongitude] <= 180)");
                });

            migrationBuilder.CreateTable(
                name: "AttendanceSessions",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CourseId = table.Column<int>(type: "int", nullable: false),
                    ClassroomId = table.Column<int>(type: "int", nullable: false),
                    TeacherId = table.Column<int>(type: "int", nullable: false),
                    SessionCode = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    QrCodeData = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    StartTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                    EndTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CodeValidityDuration = table.Column<int>(type: "int", nullable: false),
                    SessionType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    IsFinalized = table.Column<bool>(type: "bit", nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    SemesterId = table.Column<int>(type: "int", nullable: false),
                    ExamSessionId = table.Column<int>(type: "int", nullable: true),
                    ExamType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AttendanceSessions", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "AuditLogs",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<int>(type: "int", nullable: true),
                    Action = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Details = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    IpAddress = table.Column<string>(type: "nvarchar(45)", maxLength: 45, nullable: true),
                    UserAgent = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Endpoint = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: true),
                    HttpMethod = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: true),
                    IsSuccess = table.Column<bool>(type: "bit", nullable: false),
                    ErrorMessage = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    EntityType = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    EntityId = table.Column<int>(type: "int", nullable: true),
                    DeviceHash = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    Metadata = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AuditLogs", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Classrooms",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    BuildingName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Latitude = table.Column<decimal>(type: "decimal(11,9)", precision: 10, scale: 8, nullable: false),
                    Longitude = table.Column<decimal>(type: "decimal(12,9)", precision: 11, scale: 8, nullable: false),
                    Tolerance = table.Column<int>(type: "int", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<int>(type: "int", nullable: false),
                    DepartmentId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Classrooms", x => x.Id);
                    table.CheckConstraint("CK_Classrooms_Tolerance", "[Tolerance] > 0 AND [Tolerance] <= 1000");
                });

            migrationBuilder.CreateTable(
                name: "Courses",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CourseName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    CourseCode = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    TeacherId = table.Column<int>(type: "int", nullable: true),
                    DepartmentId = table.Column<int>(type: "int", nullable: true),
                    SemesterId = table.Column<int>(type: "int", nullable: false),
                    CopiedFromCourseId = table.Column<int>(type: "int", nullable: true),
                    CourseType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false, defaultValue: "Both"),
                    TheoreticalAbsenceLimit = table.Column<int>(type: "int", nullable: true),
                    PracticalAbsenceLimit = table.Column<int>(type: "int", nullable: true),
                    TheoreticalAbsenceLimitPercentage = table.Column<int>(type: "int", nullable: true),
                    PracticalAbsenceLimitPercentage = table.Column<int>(type: "int", nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<int>(type: "int", nullable: false),
                    ClassroomId = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Courses", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Courses_Classrooms_ClassroomId",
                        column: x => x.ClassroomId,
                        principalTable: "Classrooms",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_Courses_Courses_CopiedFromCourseId",
                        column: x => x.CopiedFromCourseId,
                        principalTable: "Courses",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "Departments",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Code = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    FacultyId = table.Column<int>(type: "int", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Departments", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Semesters",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    SemesterCode = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    StartDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    EndDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    IsCurrent = table.Column<bool>(type: "bit", nullable: false),
                    AcademicYear = table.Column<string>(type: "nvarchar(9)", maxLength: 9, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    DepartmentId = table.Column<int>(type: "int", nullable: false),
                    MidtermStartDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                    MidtermEndDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                    FinalStartDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                    FinalEndDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                    MakeupStartDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                    MakeupEndDate = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Semesters", x => x.Id);
                    table.CheckConstraint("CK_Semesters_DateRange", "[StartDate] < [EndDate]");
                    table.CheckConstraint("CK_Semesters_FinalRange", "[FinalStartDate] IS NULL OR [FinalEndDate] IS NULL OR [FinalStartDate] < [FinalEndDate]");
                    table.CheckConstraint("CK_Semesters_MakeupRange", "[MakeupStartDate] IS NULL OR [MakeupEndDate] IS NULL OR [MakeupStartDate] < [MakeupEndDate]");
                    table.CheckConstraint("CK_Semesters_MidtermRange", "[MidtermStartDate] IS NULL OR [MidtermEndDate] IS NULL OR [MidtermStartDate] < [MidtermEndDate]");
                    table.ForeignKey(
                        name: "FK_Semesters_Departments_DepartmentId",
                        column: x => x.DepartmentId,
                        principalTable: "Departments",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "DeviceChangeRequests",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<int>(type: "int", nullable: false),
                    OldDeviceHash = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    NewDeviceHash = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    NewDeviceName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    Reason = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    RequestedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    ProcessedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ProcessedBy = table.Column<int>(type: "int", nullable: true),
                    AdminNotes = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    RequestedFromIp = table.Column<string>(type: "nvarchar(45)", maxLength: 45, nullable: true),
                    RequestedUserAgent = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    ApprovalToken = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    ApprovalTokenExpiry = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ApprovalTokenUsed = table.Column<bool>(type: "bit", nullable: false),
                    DocumentPath = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    OldDevicePlatform = table.Column<int>(type: "int", nullable: true),
                    NewDevicePlatform = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DeviceChangeRequests", x => x.Id);
                    table.CheckConstraint("CK_DeviceChangeRequests_Status", "[Status] IN ('Pending','Approved','Rejected')");
                });

            migrationBuilder.CreateTable(
                name: "ExamSessions",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CourseId = table.Column<int>(type: "int", nullable: false),
                    ClassroomId = table.Column<int>(type: "int", nullable: false),
                    SemesterId = table.Column<int>(type: "int", nullable: false),
                    TeacherId = table.Column<int>(type: "int", nullable: true),
                    ExamType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    StartDateTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                    EndDateTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Notes = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ExamSessions", x => x.Id);
                    table.CheckConstraint("CK_ExamSessions_DateRange", "[StartDateTime] < [EndDateTime]");
                    table.ForeignKey(
                        name: "FK_ExamSessions_Classrooms_ClassroomId",
                        column: x => x.ClassroomId,
                        principalTable: "Classrooms",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ExamSessions_Courses_CourseId",
                        column: x => x.CourseId,
                        principalTable: "Courses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ExamSessions_Semesters_SemesterId",
                        column: x => x.SemesterId,
                        principalTable: "Semesters",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ExcuseFiles",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ExcuseId = table.Column<int>(type: "int", nullable: true),
                    FileContent = table.Column<byte[]>(type: "varbinary(max)", nullable: false),
                    ContentType = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    OriginalFileName = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                    FileSize = table.Column<long>(type: "bigint", nullable: false),
                    UploadedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ExcuseFiles", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Excuses",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    StudentId = table.Column<int>(type: "int", nullable: false),
                    AttendanceRecordId = table.Column<int>(type: "int", nullable: false),
                    Reason = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    Status = table.Column<int>(type: "int", nullable: false),
                    AdminResponse = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    SubmittedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ReviewedBy = table.Column<int>(type: "int", nullable: true),
                    ReviewedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    AttendanceFailureReason = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Excuses", x => x.Id);
                    table.CheckConstraint("CK_Excuses_Status", "[Status] IN (0, 1, 2)");
                    table.ForeignKey(
                        name: "FK_Excuses_AttendanceRecords_AttendanceRecordId",
                        column: x => x.AttendanceRecordId,
                        principalTable: "AttendanceRecords",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Faculties",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Code = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    DeanId = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Faculties", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Users",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Email = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    PasswordHash = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                    FirstName = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    LastName = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    UserType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    StudentNumber = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    FacultyId = table.Column<int>(type: "int", nullable: true),
                    DepartmentId = table.Column<int>(type: "int", nullable: true),
                    IsEmailVerified = table.Column<bool>(type: "bit", nullable: false),
                    EmailVerificationCode = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    EmailVerificationCodeExpiry = table.Column<DateTime>(type: "datetime2", nullable: true),
                    PasswordResetToken = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    PasswordResetTokenExpiry = table.Column<DateTime>(type: "datetime2", nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    PromotedBy = table.Column<int>(type: "int", nullable: true),
                    PromotedDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                    TokenVersion = table.Column<int>(type: "int", nullable: false),
                    LastTokenVersionUpdate = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DeviceChangeVerificationCode = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DeviceChangeVerificationCodeExpiry = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DeviceChangeVerifiedToken = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DeviceChangeVerifiedTokenExpiry = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ForcePasswordChange = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Users", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Users_Departments_DepartmentId",
                        column: x => x.DepartmentId,
                        principalTable: "Departments",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_Users_Faculties_FacultyId",
                        column: x => x.FacultyId,
                        principalTable: "Faculties",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_Users_Users_PromotedBy",
                        column: x => x.PromotedBy,
                        principalTable: "Users",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "Notifications",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<int>(type: "int", nullable: false),
                    Type = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Message = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    IsRead = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ActionUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Notifications", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Notifications_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "SessionTemplates",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CourseId = table.Column<int>(type: "int", nullable: false),
                    ClassroomId = table.Column<int>(type: "int", nullable: false),
                    SessionType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    DayOfWeek = table.Column<int>(type: "int", nullable: false),
                    StartTime = table.Column<TimeSpan>(type: "time", nullable: false),
                    EndTime = table.Column<TimeSpan>(type: "time", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SessionTemplates", x => x.Id);
                    table.CheckConstraint("CK_SessionTemplates_TimeRange", "[StartTime] < [EndTime]");
                    table.ForeignKey(
                        name: "FK_SessionTemplates_Classrooms_ClassroomId",
                        column: x => x.ClassroomId,
                        principalTable: "Classrooms",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SessionTemplates_Courses_CourseId",
                        column: x => x.CourseId,
                        principalTable: "Courses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_SessionTemplates_Users_CreatedBy",
                        column: x => x.CreatedBy,
                        principalTable: "Users",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "SingleSessions",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CourseId = table.Column<int>(type: "int", nullable: false),
                    ClassroomId = table.Column<int>(type: "int", nullable: false),
                    SessionType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    StartDateTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                    EndDateTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Notes = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    IsOneTime = table.Column<bool>(type: "bit", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<int>(type: "int", nullable: false),
                    TeacherId = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SingleSessions", x => x.Id);
                    table.CheckConstraint("CK_SingleSessions_DateRange", "[StartDateTime] < [EndDateTime]");
                    table.ForeignKey(
                        name: "FK_SingleSessions_Classrooms_ClassroomId",
                        column: x => x.ClassroomId,
                        principalTable: "Classrooms",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SingleSessions_Courses_CourseId",
                        column: x => x.CourseId,
                        principalTable: "Courses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_SingleSessions_Users_CreatedBy",
                        column: x => x.CreatedBy,
                        principalTable: "Users",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_SingleSessions_Users_TeacherId",
                        column: x => x.TeacherId,
                        principalTable: "Users",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "StudentCourses",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    StudentId = table.Column<int>(type: "int", nullable: false),
                    CourseId = table.Column<int>(type: "int", nullable: false),
                    EnrollmentDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    SemesterId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StudentCourses", x => x.Id);
                    table.ForeignKey(
                        name: "FK_StudentCourses_Courses_CourseId",
                        column: x => x.CourseId,
                        principalTable: "Courses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_StudentCourses_Semesters_SemesterId",
                        column: x => x.SemesterId,
                        principalTable: "Semesters",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_StudentCourses_Users_StudentId",
                        column: x => x.StudentId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "StudentDevices",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<int>(type: "int", nullable: false),
                    DeviceHash = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: false),
                    DeviceName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    UserAgent = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    DPoPKeyThumbprint = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    IsHardwareBacked = table.Column<bool>(type: "bit", nullable: false),
                    SecurityLevel = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: true),
                    RegisteredAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    LastUsedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    Platform = table.Column<int>(type: "int", nullable: false),
                    RegisteredFromIp = table.Column<string>(type: "nvarchar(45)", maxLength: 45, nullable: true),
                    DeactivatedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DeactivatedBy = table.Column<int>(type: "int", nullable: true),
                    DeactivationReason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StudentDevices", x => x.Id);
                    table.ForeignKey(
                        name: "FK_StudentDevices_Users_DeactivatedBy",
                        column: x => x.DeactivatedBy,
                        principalTable: "Users",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_StudentDevices_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "SystemSettings",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    SettingKey = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    SettingValue = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: true),
                    UpdatedDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedBy = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SystemSettings", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SystemSettings_Users_UpdatedBy",
                        column: x => x.UpdatedBy,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "ThreatEvents",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<int>(type: "int", nullable: true),
                    DeviceFingerprintHash = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    ThreatType = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    Severity = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false),
                    IpAddress = table.Column<string>(type: "nvarchar(45)", maxLength: 45, nullable: true),
                    UserAgent = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Platform = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ThreatEvents", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ThreatEvents_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "WebAuthnChallenges",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<int>(type: "int", nullable: false),
                    ChallengeType = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    ChallengeJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ExpiresAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    IsUsed = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WebAuthnChallenges", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WebAuthnChallenges_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WebAuthnCredentials",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<int>(type: "int", nullable: false),
                    CredentialId = table.Column<byte[]>(type: "varbinary(900)", nullable: false),
                    PublicKey = table.Column<byte[]>(type: "varbinary(max)", nullable: false),
                    SignCount = table.Column<long>(type: "bigint", nullable: false),
                    CredentialType = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    Transports = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    AaGuid = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    DeviceName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    BackupEligible = table.Column<bool>(type: "bit", nullable: false),
                    BackupState = table.Column<bool>(type: "bit", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    RegisteredAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    LastUsedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    RegisteredFromIp = table.Column<string>(type: "nvarchar(45)", maxLength: 45, nullable: true),
                    UserAgent = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    DPoPKeyThumbprint = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    Platform = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WebAuthnCredentials", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WebAuthnCredentials_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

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
                    OverrideTeacherId = table.Column<int>(type: "int", nullable: true),
                    Notes = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    IsCancelled = table.Column<bool>(type: "bit", nullable: false),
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
                    table.ForeignKey(
                        name: "FK_SessionTemplateOverrides_Users_OverrideTeacherId",
                        column: x => x.OverrideTeacherId,
                        principalTable: "Users",
                        principalColumn: "Id");
                });

            migrationBuilder.InsertData(
                table: "Faculties",
                columns: new[] { "Id", "Code", "CreatedDate", "DeanId", "IsActive", "Name" },
                values: new object[,]
                {
                    { 1, "MDF", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Mühendislik ve Doğa Bilimleri Fakültesi" },
                    { 2, "SBF", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Sağlık Bilimleri Fakültesi" },
                    { 3, "STMF", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Sanat, Tasarım ve Mimarlık Fakültesi" },
                    { 4, "SBBF", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Sosyal ve Beşeri Bilimler Fakültesi" },
                    { 5, "TF", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Tıp Fakültesi" },
                    { 6, "ZF", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Ziraat Fakültesi" },
                    { 7, "YDYO", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Yabancı Diller Yüksekokulu" },
                    { 8, "SHYO", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Sivil Havacılık Yüksekokulu" },
                    { 9, "AKCMYO", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Akçadağ Meslek Yüksekokulu" },
                    { 10, "ARPMYO", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Arapgir Meslek Yüksekokulu" },
                    { 11, "BTGMYO", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Battalgazi Meslek Yüksekokulu" },
                    { 12, "DBIMYO", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Darende Bekir Ilıcak Meslek Yüksekokulu" },
                    { 13, "DVKMYO", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Doğanşehir Vahap Küçük Meslek Yüksekokulu" },
                    { 14, "HMSMYO", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Hekimhan Mehmet Emin Sungur Meslek Yüksekokulu" },
                    { 15, "KTOMYO", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Kale Turizm ve Otel İşletmeciliği Meslek Yüksekokulu" },
                    { 16, "SHMYO", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Sağlık Hizmetleri Meslek Yüksekokulu" },
                    { 17, "YYMYO", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), null, true, "Yeşilyurt Meslek Yüksekokulu" }
                });

            migrationBuilder.InsertData(
                table: "Departments",
                columns: new[] { "Id", "Code", "CreatedDate", "FacultyId", "IsActive", "Name" },
                values: new object[,]
                {
                    { 1, "BMÜH", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 1, true, "Bilgisayar Mühendisliği" },
                    { 2, "BYM", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 1, true, "Biyomühendislik" },
                    { 3, "EEM", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 1, true, "Elektrik Elektronik Mühendisliği" },
                    { 4, "INM", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 1, true, "İnşaat Mühendisliği" },
                    { 5, "MTB", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 1, true, "Mühendislik Temel Bilimleri" },
                    { 6, "YZM", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 1, true, "Yazılım Mühendisliği" },
                    { 7, "AYAY", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 2, true, "Acil Yardım ve Afet Yönetimi" },
                    { 8, "BSD", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 2, true, "Beslenme ve Diyetetik" },
                    { 9, "EBE", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 2, true, "Ebelik" },
                    { 10, "ESB", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 2, true, "Egzersiz ve Spor Bilimleri" },
                    { 11, "GER", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 2, true, "Gerontoloji" },
                    { 12, "HEM", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 2, true, "Hemşirelik" },
                    { 13, "SOH", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 2, true, "Sosyal Hizmet" },
                    { 14, "GIT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 3, true, "Görsel İletişim Tasarımı" },
                    { 15, "SHS", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 3, true, "Sahne Sanatları" },
                    { 16, "MUZ", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 3, true, "Müzik" },
                    { 17, "RES", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 3, true, "Resim" },
                    { 18, "RTS", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 3, true, "Radyo, Televizyon ve Sinema" },
                    { 19, "ICM", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 3, true, "İç Mimarlık" },
                    { 20, "ENT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 3, true, "Endüstriyel Tasarım" },
                    { 21, "IMT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 4, true, "İngilizce Mütercim Tercümanlık" },
                    { 22, "KVKO", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 4, true, "Kültür Varlıklarını Koruma ve Onarım" },
                    { 23, "MFY", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 4, true, "Muhasebe ve Finans Yönetimi" },
                    { 24, "PSI", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 4, true, "Psikoloji" },
                    { 25, "SBKY", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 4, true, "Siyaset Bilimi ve Kamu Yönetimi" },
                    { 26, "SOS", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 4, true, "Sosyoloji" },
                    { 27, "TAR", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 4, true, "Tarih" },
                    { 28, "TIS", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 4, true, "Turizm İşletmeciliği" },
                    { 29, "TDE", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 4, true, "Türk Dili ve Edebiyatı" },
                    { 30, "UIY", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 4, true, "Uluslararası İşletme Yönetimi" },
                    { 31, "UTF", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 4, true, "Uluslararası Ticaret ve Finansman" },
                    { 32, "YMI", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 4, true, "Yeni Medya ve İletişim" },
                    { 33, "YBS", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 4, true, "Yönetim Bilişim Sistemleri" },
                    { 34, "DTB", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 5, true, "Dahili Tıp Bilimleri" },
                    { 35, "CTB", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 5, true, "Cerrahi Tıp Bilimleri" },
                    { 36, "TTB", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 5, true, "Temel Tıp Bilimleri" },
                    { 37, "BB", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 6, true, "Bahçe Bitkileri" },
                    { 38, "BK", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 6, true, "Bitki Koruma" },
                    { 39, "BSM", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 6, true, "Biyosistem Mühendisliği" },
                    { 40, "SUM", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 6, true, "Su Ürünleri Mühendisliği" },
                    { 41, "TE", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 6, true, "Tarım Ekonomisi" },
                    { 42, "TB", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 6, true, "Tarla Bitkileri" },
                    { 43, "TBBB", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 6, true, "Toprak Bilimi ve Bitki Besleme" },
                    { 44, "ZOO", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 6, true, "Zootekni" },
                    { 45, "YD", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 7, true, "Yabancı Diller" },
                    { 46, "HVY", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 8, true, "Havacılık Yönetimi" },
                    { 47, "AK-BP", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 9, true, "Bilgisayar Programcılığı" },
                    { 48, "AK-SHU", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 9, true, "Sivil Hava Ulaştırma İşletmeciliği" },
                    { 49, "AK-LVS", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 9, true, "Laborant ve Veteriner Sağlık" },
                    { 50, "AK-IY", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 9, true, "İşletme Yönetimi" },
                    { 51, "AR-BP", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 10, true, "Bilgisayar Programcılığı" },
                    { 52, "AR-BYA", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 10, true, "Büro Yönetimi ve Yönetici Asistanlığı" },
                    { 53, "AR-EL", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 10, true, "Elektrik" },
                    { 54, "AR-MK", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 10, true, "Mekatronik" },
                    { 55, "AR-BS", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 10, true, "Bankacılık ve Sigortacılık" },
                    { 56, "AR-MR", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 10, true, "Mimari Restorasyon" },
                    { 57, "AR-MVU", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 10, true, "Muhasebe ve Vergi Uygulamaları" },
                    { 58, "AR-IMO", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 10, true, "İş Makineleri Operatörlüğü" },
                    { 59, "AR-OT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 10, true, "Otomotiv Teknolojisi" },
                    { 60, "AR-SCT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 10, true, "Seramik ve Cam Tasarımı" },
                    { 61, "BT-AST", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 11, true, "Akıllı Sera Teknolojileri" },
                    { 62, "BT-AT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 11, true, "Atçılık ve Antrenörlüğü" },
                    { 63, "BT-BT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 11, true, "Bahçe Tarımı" },
                    { 64, "BT-BYT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 11, true, "Basım ve Yayım Teknolojileri" },
                    { 65, "BT-DTT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 11, true, "Dijital Tarım Teknolojileri" },
                    { 66, "BT-PSB", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 11, true, "Peyzaj ve Süs Bitkileri Yetiştiriciliği" },
                    { 67, "BT-TAB", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 11, true, "Tıbbi ve Aromatik Bitkiler" },
                    { 68, "BT-YY", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 11, true, "Yerel Yönetimler" },
                    { 69, "DR-GT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 12, true, "Gıda Teknolojisi" },
                    { 70, "DR-INT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 12, true, "İnşaat Teknolojisi" },
                    { 71, "DR-YEB", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 12, true, "Yeşil ve Ekolojik Bina Teknikerliği" },
                    { 72, "DR-HK", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 12, true, "Harita ve Kadastro" },
                    { 73, "DR-OP", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 12, true, "Optisyenlik" },
                    { 74, "DG-BP", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 13, true, "Bilgisayar Programcılığı" },
                    { 75, "DG-CMH", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 13, true, "Çağrı Merkezi Hizmetleri" },
                    { 76, "DG-DT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 13, true, "Dış Ticaret" },
                    { 77, "DG-SSI", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 13, true, "Sivil Savunma ve İtfaiyecilik" },
                    { 78, "HK-YD", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 14, true, "Yapı Denetimi" },
                    { 79, "HK-MT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 14, true, "Madencilik Teknolojisi" },
                    { 80, "HK-ST", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 14, true, "Sondaj Teknolojisi" },
                    { 81, "HK-ISG", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 14, true, "İş Sağlığı ve Güvenliği" },
                    { 82, "HK-IMT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 14, true, "İç Mekan Tasarımı" },
                    { 83, "KL-AS", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 15, true, "Aşçılık" },
                    { 84, "KL-TOI", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 15, true, "Turizm ve Otel İşletmeciliği" },
                    { 85, "KL-TR", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 15, true, "Turist Rehberliği" },
                    { 86, "SH-CG", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 16, true, "Çocuk Gelişimi" },
                    { 87, "SH-TVI", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 16, true, "Tıbbi Veri İşleme Teknikerliği" },
                    { 88, "SH-TLT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 16, true, "Tıbbi Laboratuvar Teknikleri" },
                    { 89, "YS-YET", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 17, true, "Yenilenebilir Enerji Teknikerliği" },
                    { 90, "YS-BCT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 17, true, "Biyomedikal Cihaz Teknolojisi" },
                    { 91, "YS-IHA", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 17, true, "İnsansız Hava Aracı Teknolojisi ve Operatörlüğü" },
                    { 92, "YS-ECS", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 17, true, "Endüstriyel Cam ve Seramik" },
                    { 93, "YS-OT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 17, true, "Otomotiv Teknolojisi" },
                    { 94, "YS-RSM", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 17, true, "Raylı Sistemler Makine Teknolojisi" },
                    { 95, "YS-GUT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 17, true, "Giyim Üretim Teknolojisi" },
                    { 96, "YS-MT", new DateTime(2024, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), 17, true, "Moda Tasarım" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceAttempt_Session_Student",
                table: "AttendanceAttempts",
                columns: new[] { "SessionId", "StudentId" });

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceAttempt_Time",
                table: "AttendanceAttempts",
                column: "AttemptTime");

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceAttempts_StudentId",
                table: "AttendanceAttempts",
                column: "StudentId");

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceRecords_MarkedByUserId",
                table: "AttendanceRecords",
                column: "MarkedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceRecords_SessionId_StudentId",
                table: "AttendanceRecords",
                columns: new[] { "SessionId", "StudentId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceRecords_StudentId",
                table: "AttendanceRecords",
                column: "StudentId");

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceSessions_ClassroomId",
                table: "AttendanceSessions",
                column: "ClassroomId");

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceSessions_CourseId",
                table: "AttendanceSessions",
                column: "CourseId");

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceSessions_ExamSessionId",
                table: "AttendanceSessions",
                column: "ExamSessionId");

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceSessions_IsActive_EndTime",
                table: "AttendanceSessions",
                columns: new[] { "IsActive", "EndTime" });

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceSessions_SemesterId",
                table: "AttendanceSessions",
                column: "SemesterId");

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceSessions_SessionCode_CourseId",
                table: "AttendanceSessions",
                columns: new[] { "SessionCode", "CourseId" },
                unique: true,
                filter: "[IsActive] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceSessions_StartTime",
                table: "AttendanceSessions",
                column: "StartTime");

            migrationBuilder.CreateIndex(
                name: "IX_AttendanceSessions_TeacherId",
                table: "AttendanceSessions",
                column: "TeacherId");

            migrationBuilder.CreateIndex(
                name: "IX_AuditLogArchives_ArchivedAt",
                table: "AuditLogArchives",
                column: "ArchivedAt");

            migrationBuilder.CreateIndex(
                name: "IX_AuditLogArchives_CreatedAt",
                table: "AuditLogArchives",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_AuditLogs_CreatedAt",
                table: "AuditLogs",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_AuditLogs_EntityType_EntityId",
                table: "AuditLogs",
                columns: new[] { "EntityType", "EntityId" });

            migrationBuilder.CreateIndex(
                name: "IX_AuditLogs_UserId_Action",
                table: "AuditLogs",
                columns: new[] { "UserId", "Action" });

            migrationBuilder.CreateIndex(
                name: "IX_Classrooms_CreatedBy",
                table: "Classrooms",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_Classrooms_DepartmentId",
                table: "Classrooms",
                column: "DepartmentId");

            migrationBuilder.CreateIndex(
                name: "IX_Courses_ClassroomId",
                table: "Courses",
                column: "ClassroomId");

            migrationBuilder.CreateIndex(
                name: "IX_Courses_CopiedFromCourseId",
                table: "Courses",
                column: "CopiedFromCourseId");

            migrationBuilder.CreateIndex(
                name: "IX_Courses_CourseCode_Semester",
                table: "Courses",
                columns: new[] { "CourseCode", "SemesterId" },
                unique: true,
                filter: "[IsActive] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_Courses_CreatedBy",
                table: "Courses",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_Courses_Department_Active",
                table: "Courses",
                columns: new[] { "DepartmentId", "IsActive" });

            migrationBuilder.CreateIndex(
                name: "IX_Courses_Semester_Active",
                table: "Courses",
                columns: new[] { "SemesterId", "IsActive" });

            migrationBuilder.CreateIndex(
                name: "IX_Courses_TeacherId",
                table: "Courses",
                column: "TeacherId");

            migrationBuilder.CreateIndex(
                name: "IX_Departments_FacultyId_Name",
                table: "Departments",
                columns: new[] { "FacultyId", "Name" },
                unique: true,
                filter: "[IsActive] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_DeviceChangeRequests_ProcessedBy",
                table: "DeviceChangeRequests",
                column: "ProcessedBy");

            migrationBuilder.CreateIndex(
                name: "IX_DeviceChangeRequests_UserId_Status",
                table: "DeviceChangeRequests",
                columns: new[] { "UserId", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_ExamSessions_ClassroomId",
                table: "ExamSessions",
                column: "ClassroomId");

            migrationBuilder.CreateIndex(
                name: "IX_ExamSessions_Course_Semester_Type",
                table: "ExamSessions",
                columns: new[] { "CourseId", "SemesterId", "ExamType" },
                unique: true,
                filter: "[IsActive] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_ExamSessions_CreatedBy",
                table: "ExamSessions",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_ExamSessions_Semester_Type",
                table: "ExamSessions",
                columns: new[] { "SemesterId", "ExamType" });

            migrationBuilder.CreateIndex(
                name: "IX_ExamSessions_TeacherId",
                table: "ExamSessions",
                column: "TeacherId");

            migrationBuilder.CreateIndex(
                name: "IX_ExcuseFiles_ExcuseId",
                table: "ExcuseFiles",
                column: "ExcuseId");

            migrationBuilder.CreateIndex(
                name: "IX_Excuse_AttendanceRecord",
                table: "Excuses",
                column: "AttendanceRecordId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Excuse_Status",
                table: "Excuses",
                column: "Status");

            migrationBuilder.CreateIndex(
                name: "IX_Excuses_ReviewedBy",
                table: "Excuses",
                column: "ReviewedBy");

            migrationBuilder.CreateIndex(
                name: "IX_Excuses_StudentId",
                table: "Excuses",
                column: "StudentId");

            migrationBuilder.CreateIndex(
                name: "IX_Faculties_Code",
                table: "Faculties",
                column: "Code",
                unique: true,
                filter: "[IsActive] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_Faculties_DeanId",
                table: "Faculties",
                column: "DeanId");

            migrationBuilder.CreateIndex(
                name: "IX_Faculties_Name",
                table: "Faculties",
                column: "Name",
                unique: true,
                filter: "[IsActive] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_Notifications_CreatedAt",
                table: "Notifications",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_Notifications_UserId_IsRead_CreatedAt",
                table: "Notifications",
                columns: new[] { "UserId", "IsRead", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_Semesters_Department_IsCurrent",
                table: "Semesters",
                columns: new[] { "DepartmentId", "IsCurrent" },
                unique: true,
                filter: "[IsCurrent] = 1 AND [IsActive] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_Semesters_Department_SemesterCode",
                table: "Semesters",
                columns: new[] { "DepartmentId", "SemesterCode" },
                unique: true,
                filter: "[IsActive] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_SessionTemplateOverrides_CreatedBy",
                table: "SessionTemplateOverrides",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_SessionTemplateOverrides_OverrideClassroomId",
                table: "SessionTemplateOverrides",
                column: "OverrideClassroomId");

            migrationBuilder.CreateIndex(
                name: "IX_SessionTemplateOverrides_OverrideTeacherId",
                table: "SessionTemplateOverrides",
                column: "OverrideTeacherId");

            migrationBuilder.CreateIndex(
                name: "IX_SessionTemplateOverrides_SessionTemplateId",
                table: "SessionTemplateOverrides",
                column: "SessionTemplateId");

            migrationBuilder.CreateIndex(
                name: "IX_SessionTemplates_ClassroomId",
                table: "SessionTemplates",
                column: "ClassroomId");

            migrationBuilder.CreateIndex(
                name: "IX_SessionTemplates_Course_Schedule",
                table: "SessionTemplates",
                columns: new[] { "CourseId", "DayOfWeek", "StartTime" },
                unique: true,
                filter: "[IsActive] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_SessionTemplates_CreatedBy",
                table: "SessionTemplates",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_SingleSessions_ClassroomId",
                table: "SingleSessions",
                column: "ClassroomId");

            migrationBuilder.CreateIndex(
                name: "IX_SingleSessions_Course_DateTime",
                table: "SingleSessions",
                columns: new[] { "CourseId", "StartDateTime" });

            migrationBuilder.CreateIndex(
                name: "IX_SingleSessions_CreatedBy",
                table: "SingleSessions",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_SingleSessions_TeacherId",
                table: "SingleSessions",
                column: "TeacherId");

            migrationBuilder.CreateIndex(
                name: "IX_StudentCourses_CourseId",
                table: "StudentCourses",
                column: "CourseId");

            migrationBuilder.CreateIndex(
                name: "IX_StudentCourses_IsActive",
                table: "StudentCourses",
                column: "IsActive");

            migrationBuilder.CreateIndex(
                name: "IX_StudentCourses_SemesterId",
                table: "StudentCourses",
                column: "SemesterId");

            migrationBuilder.CreateIndex(
                name: "IX_StudentCourses_StudentId_CourseId",
                table: "StudentCourses",
                columns: new[] { "StudentId", "CourseId" },
                unique: true,
                filter: "[IsActive] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_StudentDevices_DeactivatedBy",
                table: "StudentDevices",
                column: "DeactivatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_StudentDevices_UserId_Platform_IsActive",
                table: "StudentDevices",
                columns: new[] { "UserId", "Platform", "IsActive" });

            migrationBuilder.CreateIndex(
                name: "UX_StudentDevices_DPoPKeyThumbprint_Active",
                table: "StudentDevices",
                column: "DPoPKeyThumbprint",
                unique: true,
                filter: "[IsActive] = 1 AND [DPoPKeyThumbprint] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "UX_StudentDevices_UserId_Platform_Active",
                table: "StudentDevices",
                columns: new[] { "UserId", "Platform" },
                unique: true,
                filter: "[IsActive] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_SystemSettings_SettingKey",
                table: "SystemSettings",
                column: "SettingKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SystemSettings_UpdatedBy",
                table: "SystemSettings",
                column: "UpdatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_ThreatEvents_FingerprintHash_CreatedAt",
                table: "ThreatEvents",
                columns: new[] { "DeviceFingerprintHash", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_ThreatEvents_UserId",
                table: "ThreatEvents",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_Users_DepartmentId",
                table: "Users",
                column: "DepartmentId");

            migrationBuilder.CreateIndex(
                name: "IX_Users_Email",
                table: "Users",
                column: "Email",
                unique: true,
                filter: "[IsActive] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_Users_FacultyId",
                table: "Users",
                column: "FacultyId");

            migrationBuilder.CreateIndex(
                name: "IX_Users_PromotedBy",
                table: "Users",
                column: "PromotedBy");

            migrationBuilder.CreateIndex(
                name: "IX_Users_TokenVersion",
                table: "Users",
                column: "TokenVersion");

            migrationBuilder.CreateIndex(
                name: "IX_Users_UserType_IsActive",
                table: "Users",
                columns: new[] { "UserType", "IsActive" });

            migrationBuilder.CreateIndex(
                name: "IX_WebAuthnChallenges_ExpiresAt",
                table: "WebAuthnChallenges",
                column: "ExpiresAt");

            migrationBuilder.CreateIndex(
                name: "IX_WebAuthnChallenges_User_Type",
                table: "WebAuthnChallenges",
                columns: new[] { "UserId", "ChallengeType" });

            migrationBuilder.CreateIndex(
                name: "IX_WebAuthnCredentials_CredentialId",
                table: "WebAuthnCredentials",
                column: "CredentialId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WebAuthnCredentials_User_Active",
                table: "WebAuthnCredentials",
                columns: new[] { "UserId", "IsActive" });

            migrationBuilder.CreateIndex(
                name: "IX_WebAuthnCredentials_UserId_Platform_SingleActive",
                table: "WebAuthnCredentials",
                columns: new[] { "UserId", "Platform" },
                unique: true,
                filter: "[IsActive] = 1");

            migrationBuilder.AddForeignKey(
                name: "FK_AttendanceAttempts_AttendanceSessions_SessionId",
                table: "AttendanceAttempts",
                column: "SessionId",
                principalTable: "AttendanceSessions",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_AttendanceAttempts_Users_StudentId",
                table: "AttendanceAttempts",
                column: "StudentId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_AttendanceRecords_AttendanceSessions_SessionId",
                table: "AttendanceRecords",
                column: "SessionId",
                principalTable: "AttendanceSessions",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_AttendanceRecords_Users_MarkedByUserId",
                table: "AttendanceRecords",
                column: "MarkedByUserId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_AttendanceRecords_Users_StudentId",
                table: "AttendanceRecords",
                column: "StudentId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_AttendanceSessions_Classrooms_ClassroomId",
                table: "AttendanceSessions",
                column: "ClassroomId",
                principalTable: "Classrooms",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_AttendanceSessions_Courses_CourseId",
                table: "AttendanceSessions",
                column: "CourseId",
                principalTable: "Courses",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_AttendanceSessions_ExamSessions_ExamSessionId",
                table: "AttendanceSessions",
                column: "ExamSessionId",
                principalTable: "ExamSessions",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_AttendanceSessions_Semesters_SemesterId",
                table: "AttendanceSessions",
                column: "SemesterId",
                principalTable: "Semesters",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_AttendanceSessions_Users_TeacherId",
                table: "AttendanceSessions",
                column: "TeacherId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_AuditLogs_Users_UserId",
                table: "AuditLogs",
                column: "UserId",
                principalTable: "Users",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_Classrooms_Departments_DepartmentId",
                table: "Classrooms",
                column: "DepartmentId",
                principalTable: "Departments",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Classrooms_Users_CreatedBy",
                table: "Classrooms",
                column: "CreatedBy",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Courses_Departments_DepartmentId",
                table: "Courses",
                column: "DepartmentId",
                principalTable: "Departments",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Courses_Semesters_SemesterId",
                table: "Courses",
                column: "SemesterId",
                principalTable: "Semesters",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Courses_Users_CreatedBy",
                table: "Courses",
                column: "CreatedBy",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Courses_Users_TeacherId",
                table: "Courses",
                column: "TeacherId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Departments_Faculties_FacultyId",
                table: "Departments",
                column: "FacultyId",
                principalTable: "Faculties",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_DeviceChangeRequests_Users_ProcessedBy",
                table: "DeviceChangeRequests",
                column: "ProcessedBy",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_DeviceChangeRequests_Users_UserId",
                table: "DeviceChangeRequests",
                column: "UserId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_ExamSessions_Users_CreatedBy",
                table: "ExamSessions",
                column: "CreatedBy",
                principalTable: "Users",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_ExamSessions_Users_TeacherId",
                table: "ExamSessions",
                column: "TeacherId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_ExcuseFiles_Excuses_ExcuseId",
                table: "ExcuseFiles",
                column: "ExcuseId",
                principalTable: "Excuses",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Excuses_Users_ReviewedBy",
                table: "Excuses",
                column: "ReviewedBy",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Excuses_Users_StudentId",
                table: "Excuses",
                column: "StudentId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Faculties_Users_DeanId",
                table: "Faculties",
                column: "DeanId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Faculties_Users_DeanId",
                table: "Faculties");

            migrationBuilder.DropTable(
                name: "AttendanceAttempts");

            migrationBuilder.DropTable(
                name: "AuditLogArchives");

            migrationBuilder.DropTable(
                name: "AuditLogs");

            migrationBuilder.DropTable(
                name: "DeviceChangeRequests");

            migrationBuilder.DropTable(
                name: "ExcuseFiles");

            migrationBuilder.DropTable(
                name: "Notifications");

            migrationBuilder.DropTable(
                name: "SessionTemplateOverrides");

            migrationBuilder.DropTable(
                name: "SingleSessions");

            migrationBuilder.DropTable(
                name: "StudentCourses");

            migrationBuilder.DropTable(
                name: "StudentDevices");

            migrationBuilder.DropTable(
                name: "SystemSettings");

            migrationBuilder.DropTable(
                name: "ThreatEvents");

            migrationBuilder.DropTable(
                name: "WebAuthnChallenges");

            migrationBuilder.DropTable(
                name: "WebAuthnCredentials");

            migrationBuilder.DropTable(
                name: "Excuses");

            migrationBuilder.DropTable(
                name: "SessionTemplates");

            migrationBuilder.DropTable(
                name: "AttendanceRecords");

            migrationBuilder.DropTable(
                name: "AttendanceSessions");

            migrationBuilder.DropTable(
                name: "ExamSessions");

            migrationBuilder.DropTable(
                name: "Courses");

            migrationBuilder.DropTable(
                name: "Classrooms");

            migrationBuilder.DropTable(
                name: "Semesters");

            migrationBuilder.DropTable(
                name: "Users");

            migrationBuilder.DropTable(
                name: "Departments");

            migrationBuilder.DropTable(
                name: "Faculties");
        }
    }
}
