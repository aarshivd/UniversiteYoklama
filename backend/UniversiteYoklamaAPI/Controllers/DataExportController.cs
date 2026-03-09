using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Controllers
{
    /// <summary>
    /// KVKK Madde 11 — Ilgili kisinin kisisel verilerine erisim ve disa aktarma hakki.
    /// </summary>
    [ApiController]
    [Route("api/data-export")]
    [Authorize]
    public class DataExportController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<DataExportController> _logger;

        public DataExportController(ApplicationDbContext context, ILogger<DataExportController> logger)
        {
            _context = context;
            _logger = logger;
        }

        private int GetCurrentUserId()
        {
            var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(claim) || !int.TryParse(claim, out var id))
                throw new UnauthorizedAccessException("Gecerli kullanici kimlik bilgisi bulunamadi.");
            return id;
        }

        /// <summary>
        /// KVKK Madde 11: Kullanicinin kisisel verilerini JSON formatinda disa aktar.
        /// Profil, yoklama kayitlari, cihazlar ve mazeretler dahildir.
        /// </summary>
        [HttpGet("my-data")]
        public async Task<ActionResult<ApiResponseDto<object>>> ExportMyData()
        {
            try
            {
                var userId = GetCurrentUserId();

                var profile = await _context.Users
                    .Where(u => u.Id == userId)
                    .Select(u => new
                    {
                        u.FirstName,
                        u.LastName,
                        u.Email,
                        u.StudentNumber,
                        u.UserType,
                        u.IsEmailVerified,
                        u.CreatedDate
                    })
                    .FirstOrDefaultAsync();

                if (profile == null)
                    return NotFound(ApiResponseDto<object>.ErrorResult("Kullanici bulunamadi."));

                var attendanceRecords = await _context.AttendanceRecords
                    .Where(ar => ar.StudentId == userId)
                    .Select(ar => new
                    {
                        ar.SessionId,
                        ar.IsPresent,
                        ar.IsExcused,
                        ar.Timestamp,
                        ar.LocationLatitude,
                        ar.LocationLongitude
                    })
                    .ToListAsync();

                var devices = await _context.StudentDevices
                    .Where(d => d.UserId == userId)
                    .Select(d => new
                    {
                        d.DeviceName,
                        d.IsActive,
                        d.RegisteredAt
                    })
                    .ToListAsync();

                var excuses = await _context.Excuses
                    .Where(e => e.StudentId == userId)
                    .Select(e => new
                    {
                        e.Reason,
                        e.Status,
                        e.SubmittedAt
                    })
                    .ToListAsync();

                var export = new
                {
                    ExportDate = DateTime.UtcNow,
                    Profile = profile,
                    AttendanceRecords = attendanceRecords,
                    Devices = devices,
                    Excuses = excuses
                };

                _logger.LogInformation("KVKK data export requested by user {UserId}", userId);

                return Ok(ApiResponseDto<object>.SuccessResult(export, "Kisisel verileriniz basariyla derlendi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Data export error");
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Veri disa aktarilirken hata olustu."));
            }
        }
    }
}
