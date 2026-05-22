using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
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

        public DataExportController(
            ApplicationDbContext context,
            ILogger<DataExportController> logger,
            IAuditLogService auditLogService,
            DataExportPdfService pdfService)
        {
            _context = context;
            _logger = logger;
            _auditLogService = auditLogService;
            _pdfService = pdfService;
        }

        private int GetCurrentUserId()
        {
            var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(claim) || !int.TryParse(claim, out var id))
                throw new UnauthorizedAccessException("Gecerli kullanici kimlik bilgisi bulunamadi.");
            return id;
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
                    ExportDate = DateTime.UtcNow,
                    Profile = profile,
                    AttendanceRecords = attendanceRecords,
                    Devices = devices,
                    Excuses = excuses
                };

                var isPdf = format.Equals("pdf", StringComparison.OrdinalIgnoreCase);
                var dateStamp = DateTime.UtcNow.ToString("yyyy-MM-dd");

                await _auditLogService.LogAsync(
                    AuditActions.DataExported,
                    userId,
                    $"KVKK kişisel veri dışa aktarımı (format: {(isPdf ? "pdf" : "json")})",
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
    }
}
