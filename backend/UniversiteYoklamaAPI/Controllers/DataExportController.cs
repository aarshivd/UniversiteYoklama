using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OfficeOpenXml;
using OfficeOpenXml.Style;
using System.Drawing;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/data-export")]
    [Authorize]
    public class DataExportController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<DataExportController> _logger;
        private readonly IAuditLogService _auditLogService;
        private readonly DataExportPdfService _pdfService;
        private readonly IReportService _reportService;
        private readonly IReportAuthorizationService _auth;

        public DataExportController(
            ApplicationDbContext context,
            ILogger<DataExportController> logger,
            IAuditLogService auditLogService,
            DataExportPdfService pdfService,
            IReportService reportService,
            IReportAuthorizationService auth)
        {
            _context = context;
            _logger = logger;
            _auditLogService = auditLogService;
            _pdfService = pdfService;
            _reportService = reportService;
            _auth = auth;
        }

        private int GetCurrentUserId()
        {
            var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(claim) || !int.TryParse(claim, out var id))
                throw new UnauthorizedAccessException("Gecerli kullanici kimlik bilgisi bulunamadi.");
            return id;
        }

        private string GetRole() => User.FindFirstValue(ClaimTypes.Role) ?? "";

        private int? GetDepartmentId()
        {
            var c = User.FindFirstValue("DepartmentId");
            return string.IsNullOrEmpty(c) || !int.TryParse(c, out var id) ? null : id;
        }

        private int? GetFacultyId()
        {
            var c = User.FindFirstValue("FacultyId");
            return string.IsNullOrEmpty(c) || !int.TryParse(c, out var id) ? null : id;
        }

        [HttpGet("my-data")]
        public async Task<IActionResult> ExportMyData([FromQuery] string format = "json")
        {
            try
            {
                var userId = GetCurrentUserId();

                var profile = await _context.Users
                    .Where(u => u.Id == userId)
                    .Select(u => new PersonalDataProfileDto
                    {
                        FirstName = u.FirstName,
                        LastName = u.LastName,
                        Email = u.Email,
                        StudentNumber = u.StudentNumber,
                        UserType = u.UserType,
                        IsEmailVerified = u.IsEmailVerified,
                        CreatedDate = u.CreatedDate
                    })
                    .FirstOrDefaultAsync();

                if (profile == null)
                    return NotFound(ApiResponseDto<object>.ErrorResult("Kullanici bulunamadi."));

                var attendanceRecords = await _context.AttendanceRecords
                    .Where(ar => ar.StudentId == userId)
                    .Select(ar => new PersonalDataAttendanceDto
                    {
                        SessionId = ar.SessionId,
                        IsPresent = ar.IsPresent,
                        IsExcused = ar.IsExcused,
                        Timestamp = ar.Timestamp,
                        LocationLatitude = ar.LocationLatitude,
                        LocationLongitude = ar.LocationLongitude,
                        IpAddress = ar.IpAddress,
                        UserAgent = ar.UserAgent,
                        DeviceHash = ar.DeviceHash
                    })
                    .ToListAsync();

                var devices = await _context.StudentDevices
                    .Where(d => d.UserId == userId)
                    .Select(d => new PersonalDataDeviceDto
                    {
                        DeviceName = d.DeviceName,
                        IsActive = d.IsActive,
                        RegisteredAt = d.RegisteredAt
                    })
                    .ToListAsync();

                var excuseRows = await _context.Excuses
                    .Where(e => e.StudentId == userId)
                    .Select(e => new { e.Reason, e.Status, e.SubmittedAt })
                    .ToListAsync();
                var excuses = excuseRows
                    .Select(e => new PersonalDataExcuseDto
                    {
                        Reason = e.Reason,
                        Status = e.Status.ToString(),
                        SubmittedAt = e.SubmittedAt
                    })
                    .ToList();

                var export = new PersonalDataExportDto
                {
                    ExportDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    Profile = profile,
                    AttendanceRecords = attendanceRecords,
                    Devices = devices,
                    Excuses = excuses
                };

                var isPdf = format.Equals("pdf", StringComparison.OrdinalIgnoreCase);
                var dateStamp = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.ToString("yyyy-MM-dd");

                await _auditLogService.LogAsync(
                    AuditActions.DataExported,
                    userId,
                    $"KVKK kiÅŸisel veri dÄ±ÅŸa aktarÄ±mÄ± (format: {(isPdf ? "pdf" : "json")})",
                    HttpContext,
                    entityType: "User",
                    entityId: userId);

                _logger.LogInformation("KVKK data export by user {UserId}, format {Format}", userId, format);

                if (isPdf)
                {
                    var pdfBytes = _pdfService.Generate(export);
                    return File(pdfBytes, "application/pdf", $"kisisel-veri-{dateStamp}.pdf");
                }

                var jsonBytes = JsonSerializer.SerializeToUtf8Bytes(export, new JsonSerializerOptions
                {
                    WriteIndented = true,
                    Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping
                });
                return File(jsonBytes, "application/json", $"kisisel-veri-{dateStamp}.json");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Data export error");
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Veri disa aktarilirken hata olustu."));
            }
        }


        [HttpGet("teacher/course/{courseId}")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<IActionResult> ExportCourseAttendance(
            int courseId, [FromQuery] string format = "xlsx")
        {
            try
            {
                var userId = GetCurrentUserId();
                var role = GetRole();
                var deptId = GetDepartmentId();
                var facId = GetFacultyId();

                if (!await _auth.CanAccessCourseReportAsync(userId, role, deptId, facId, courseId))
                    return Forbid();

                var report = await _reportService.GetCourseAttendanceReportAsync(courseId, null,
                    role == "Admin" ? deptId : null);

                await _auditLogService.LogAsync(
                    AuditActions.DataExported, userId,
                    $"Ders raporu dÄ±ÅŸa aktarÄ±mÄ± (courseId={courseId}, format={format})",
                    HttpContext, entityType: "Course", entityId: courseId);

                var dateStamp = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.ToString("yyyy-MM-dd");
                var safeCode = string.IsNullOrWhiteSpace(report.CourseCode) ? "ders" : report.CourseCode.Replace(' ', '_');

                if (string.Equals(format, "csv", StringComparison.OrdinalIgnoreCase))
                {
                    var csv = BuildCourseAttendanceCsv(report);
                    return File(Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(csv)).ToArray(),
                        "text/csv; charset=utf-8", $"ders-{safeCode}-{dateStamp}.csv");
                }

                var xlsx = BuildCourseAttendanceXlsx(report);
                return File(xlsx,
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    $"ders-{safeCode}-{dateStamp}.xlsx");
            }
            catch (ArgumentException)
            {
                return BadRequest(ApiResponseDto<object>.ErrorResult("Ders bulunamadÄ±."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Course export error");
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Rapor dÄ±ÅŸa aktarÄ±lÄ±rken hata oluÅŸtu."));
            }
        }

        [HttpGet("admin/department")]
        [Authorize(Roles = "Admin,SuperAdmin,AlfaAdmin")]
        public async Task<IActionResult> ExportDepartmentReport(
            [FromQuery] DateTime? startDate, [FromQuery] DateTime? endDate, [FromQuery] string format = "xlsx")
        {
            try
            {
                var userId = GetCurrentUserId();
                var role = GetRole();
                var departmentId = GetDepartmentId();

                if (role == "Admin" && !departmentId.HasValue)
                    return Forbid("BÃ¶lÃ¼m bilgisi olmayan admin departman raporunu dÄ±ÅŸa aktaramaz.");

                if (startDate.HasValue && endDate.HasValue && endDate < startDate)
                    return BadRequest(ApiResponseDto<object>.ErrorResult("BitiÅŸ tarihi baÅŸlangÄ±Ã§ tarihinden Ã¶nce olamaz."));

                var report = await _reportService.GetAdminReportAsync(startDate, endDate, departmentId);

                await _auditLogService.LogAsync(
                    AuditActions.DataExported, userId,
                    $"Departman raporu dÄ±ÅŸa aktarÄ±mÄ± (deptId={departmentId}, format={format})",
                    HttpContext, entityType: "Department", entityId: departmentId);

                var dateStamp = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.ToString("yyyy-MM-dd");
                var deptName = string.IsNullOrWhiteSpace(report.DepartmentName) ? "departman" : report.DepartmentName.Replace(' ', '_');

                if (string.Equals(format, "csv", StringComparison.OrdinalIgnoreCase))
                {
                    var csv = BuildDepartmentReportCsv(report);
                    return File(Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(csv)).ToArray(),
                        "text/csv; charset=utf-8", $"departman-{deptName}-{dateStamp}.csv");
                }

                var xlsx = BuildDepartmentReportXlsx(report);
                return File(xlsx,
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    $"departman-{deptName}-{dateStamp}.xlsx");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Department export error");
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Rapor dÄ±ÅŸa aktarÄ±lÄ±rken hata oluÅŸtu."));
            }
        }


        private static string BuildCourseAttendanceCsv(CourseAttendanceReportDto r)
        {
            var sb = new StringBuilder();
            sb.AppendLine("Ders AdÄ±;Ders Kodu;Ã–ÄŸretmen;Toplam Oturum;Toplam Ã–ÄŸrenci;Ortalama KatÄ±lÄ±m (%);Risk AltÄ±ndaki Ã–ÄŸrenci");
            sb.AppendLine(string.Join(";",
                Csv(r.CourseName), Csv(r.CourseCode), Csv(r.TeacherName),
                r.TotalSessions, r.TotalStudents,
                r.AverageAttendanceRate.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture),
                r.StudentsAtRisk));
            sb.AppendLine();
            sb.AppendLine("Ã–ÄŸrenci No;Ã–ÄŸrenci AdÄ±;KatÄ±lan;Toplam;YÃ¼zde (%);Durum");
            foreach (var s in r.StudentSummaries)
            {
                sb.AppendLine(string.Join(";",
                    Csv(s.StudentNumber), Csv(s.StudentName),
                    s.AttendedSessions, s.TotalSessions,
                    s.AttendancePercentage.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture),
                    Csv(s.Status)));
            }
            return sb.ToString();
        }

        private static byte[] BuildCourseAttendanceXlsx(CourseAttendanceReportDto r)
        {
            using var pkg = new ExcelPackage();
            var ws = pkg.Workbook.Worksheets.Add("Ders Raporu");

            ws.Cells[1, 1].Value = "Ders";
            ws.Cells[1, 2].Value = $"{r.CourseCode} â€” {r.CourseName}";
            ws.Cells[2, 1].Value = "Ã–ÄŸretmen";
            ws.Cells[2, 2].Value = r.TeacherName;
            ws.Cells[3, 1].Value = "Toplam Oturum";
            ws.Cells[3, 2].Value = r.TotalSessions;
            ws.Cells[4, 1].Value = "Toplam Ã–ÄŸrenci";
            ws.Cells[4, 2].Value = r.TotalStudents;
            ws.Cells[5, 1].Value = "Ortalama KatÄ±lÄ±m (%)";
            ws.Cells[5, 2].Value = Math.Round(r.AverageAttendanceRate, 1);
            ws.Cells[6, 1].Value = "Risk AltÄ±ndaki Ã–ÄŸrenci";
            ws.Cells[6, 2].Value = r.StudentsAtRisk;

            for (int row = 1; row <= 6; row++)
                ws.Cells[row, 1].Style.Font.Bold = true;

            var headerRow = 8;
            ws.Cells[headerRow, 1].Value = "Ã–ÄŸrenci No";
            ws.Cells[headerRow, 2].Value = "Ad Soyad";
            ws.Cells[headerRow, 3].Value = "KatÄ±lan";
            ws.Cells[headerRow, 4].Value = "Toplam";
            ws.Cells[headerRow, 5].Value = "YÃ¼zde (%)";
            ws.Cells[headerRow, 6].Value = "Durum";

            using (var header = ws.Cells[headerRow, 1, headerRow, 6])
            {
                header.Style.Font.Bold = true;
                header.Style.Fill.PatternType = ExcelFillStyle.Solid;
                header.Style.Fill.BackgroundColor.SetColor(Color.FromArgb(38, 47, 89));
                header.Style.Font.Color.SetColor(Color.White);
                header.Style.HorizontalAlignment = ExcelHorizontalAlignment.Center;
            }

            int dataRow = headerRow + 1;
            foreach (var s in r.StudentSummaries.OrderBy(x => x.StudentNumber))
            {
                ws.Cells[dataRow, 1].Value = s.StudentNumber;
                ws.Cells[dataRow, 2].Value = s.StudentName;
                ws.Cells[dataRow, 3].Value = s.AttendedSessions;
                ws.Cells[dataRow, 4].Value = s.TotalSessions;
                ws.Cells[dataRow, 5].Value = Math.Round(s.AttendancePercentage, 1);
                ws.Cells[dataRow, 6].Value = s.Status;
                dataRow++;
            }

            ws.Cells[ws.Dimension.Address].AutoFitColumns();
            return pkg.GetAsByteArray();
        }

        private static string BuildDepartmentReportCsv(AdminReportDto r)
        {
            var sb = new StringBuilder();
            sb.AppendLine("BÃ¶lÃ¼m;Toplam Ders;Toplam Ã–ÄŸrenci;Toplam Ã–ÄŸretmen;Toplam Oturum;Genel KatÄ±lÄ±m (%);Risk AltÄ±ndaki Ã–ÄŸrenci;Bekleyen Mazeret");
            sb.AppendLine(string.Join(";",
                Csv(r.DepartmentName ?? ""),
                r.TotalCourses, r.TotalStudents, r.TotalTeachers, r.TotalSessions,
                r.OverallAttendanceRate.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture),
                r.StudentsAtRisk, r.PendingExcuses));
            sb.AppendLine();
            sb.AppendLine("Ders Kodu;Ders AdÄ±;TÃ¼r;Ã–ÄŸretmen;Ã–ÄŸrenci;Toplam Oturum;KatÄ±lÄ±m (%);Risk");
            if (r.CourseStats != null)
            {
                foreach (var c in r.CourseStats)
                {
                    sb.AppendLine(string.Join(";",
                        Csv(c.CourseCode), Csv(c.CourseName), Csv(c.CourseType), Csv(c.TeacherName),
                        c.StudentCount,
                        c.TotalSessions,
                        c.AttendanceRate.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture),
                        c.StudentsAtRisk));
                }
            }
            return sb.ToString();
        }

        private static byte[] BuildDepartmentReportXlsx(AdminReportDto r)
        {
            using var pkg = new ExcelPackage();

            var ws1 = pkg.Workbook.Worksheets.Add("Departman Ã–zeti");
            ws1.Cells[1, 1].Value = "BÃ¶lÃ¼m";
            ws1.Cells[1, 2].Value = r.DepartmentName ?? "";
            ws1.Cells[2, 1].Value = "Toplam Ders";
            ws1.Cells[2, 2].Value = r.TotalCourses;
            ws1.Cells[3, 1].Value = "Toplam Ã–ÄŸrenci";
            ws1.Cells[3, 2].Value = r.TotalStudents;
            ws1.Cells[4, 1].Value = "Toplam Ã–ÄŸretmen";
            ws1.Cells[4, 2].Value = r.TotalTeachers;
            ws1.Cells[5, 1].Value = "Toplam Oturum";
            ws1.Cells[5, 2].Value = r.TotalSessions;
            ws1.Cells[6, 1].Value = "Genel KatÄ±lÄ±m (%)";
            ws1.Cells[6, 2].Value = Math.Round(r.OverallAttendanceRate, 1);
            ws1.Cells[7, 1].Value = "Risk AltÄ±ndaki Ã–ÄŸrenci";
            ws1.Cells[7, 2].Value = r.StudentsAtRisk;
            ws1.Cells[8, 1].Value = "Bekleyen Mazeret";
            ws1.Cells[8, 2].Value = r.PendingExcuses;
            for (int row = 1; row <= 8; row++)
                ws1.Cells[row, 1].Style.Font.Bold = true;
            ws1.Cells[ws1.Dimension.Address].AutoFitColumns();

            if (r.CourseStats != null && r.CourseStats.Count > 0)
            {
                var ws2 = pkg.Workbook.Worksheets.Add("Ders Listesi");
                ws2.Cells[1, 1].Value = "Ders Kodu";
                ws2.Cells[1, 2].Value = "Ders AdÄ±";
                ws2.Cells[1, 3].Value = "TÃ¼r";
                ws2.Cells[1, 4].Value = "Ã–ÄŸretmen";
                ws2.Cells[1, 5].Value = "Ã–ÄŸrenci";
                ws2.Cells[1, 6].Value = "Toplam Oturum";
                ws2.Cells[1, 7].Value = "KatÄ±lÄ±m (%)";
                ws2.Cells[1, 8].Value = "Risk";
                using (var header = ws2.Cells[1, 1, 1, 8])
                {
                    header.Style.Font.Bold = true;
                    header.Style.Fill.PatternType = ExcelFillStyle.Solid;
                    header.Style.Fill.BackgroundColor.SetColor(Color.FromArgb(38, 47, 89));
                    header.Style.Font.Color.SetColor(Color.White);
                }

                int row = 2;
                foreach (var c in r.CourseStats)
                {
                    ws2.Cells[row, 1].Value = c.CourseCode;
                    ws2.Cells[row, 2].Value = c.CourseName;
                    ws2.Cells[row, 3].Value = c.CourseType;
                    ws2.Cells[row, 4].Value = c.TeacherName;
                    ws2.Cells[row, 5].Value = c.StudentCount;
                    ws2.Cells[row, 6].Value = c.TotalSessions;
                    ws2.Cells[row, 7].Value = Math.Round(c.AttendanceRate, 1);
                    ws2.Cells[row, 8].Value = c.StudentsAtRisk;
                    row++;
                }
                ws2.Cells[ws2.Dimension.Address].AutoFitColumns();
            }

            return pkg.GetAsByteArray();
        }

        private static string Csv(string? v)
        {
            if (string.IsNullOrEmpty(v)) return "";
            if (v.Contains(';') || v.Contains('"') || v.Contains('\n'))
                return $"\"{v.Replace("\"", "\"\"")}\"";
            return v;
        }
    }
}
