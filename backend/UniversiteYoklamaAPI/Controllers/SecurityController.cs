using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SecurityController : ControllerBase
    {
        private readonly IDeviceService _deviceService;
        private readonly ApplicationDbContext _context;
        private readonly ILogger<SecurityController> _logger;

        private static readonly HashSet<string> AllowedReasons = new(StringComparer.OrdinalIgnoreCase)
        {
            "root", "jailbreak", "privilegedAccess",
            "debugger", "debug",
            "emulator", "simulator",
            "hooks", "hook",
            "appIntegrity", "signatureMismatch",
            "deviceBinding", "deviceChange",
            "secureHardwareNotAvailable", "noHwKeystore",
            "vpn", "systemVPN",
            "noPasscode", "passcode",
            "screenshot",
            "screenRecording", "recording",
            "obfuscationIssues", "obfuscation",
            "mockLocation",
            "unknown"
        };

        private static readonly HashSet<string> AllowedSeverities = new(StringComparer.OrdinalIgnoreCase)
        {
            "block", "warn", "info"
        };

        private static readonly HashSet<string> AllowedPlatforms = new(StringComparer.OrdinalIgnoreCase)
        {
            "android", "ios", "web"
        };

        public SecurityController(
            IDeviceService deviceService,
            ApplicationDbContext context,
            ILogger<SecurityController> logger)
        {
            _deviceService = deviceService;
            _context = context;
            _logger = logger;
        }

        [HttpPost("threat-report")]
        public async Task<ActionResult<ApiResponseDto<object>>> ReportThreat([FromBody] ThreatReportDto dto)
        {
            try
            {
                if (!ModelState.IsValid || dto == null)
                {
                    return BadRequest(ApiResponseDto<object>.ErrorResult("GeÃ§ersiz tehdit raporu formatÄ±."));
                }

                var normalizedReason = dto.Reason?.Trim() ?? "unknown";
                if (!AllowedReasons.Contains(normalizedReason))
                {
                    _logger.LogWarning("Threat report rejected â€” unknown reason: {Reason}", normalizedReason);
                    return BadRequest(ApiResponseDto<object>.ErrorResult("Bilinmeyen tehdit tipi."));
                }

                var normalizedSeverity = (dto.Severity?.Trim().ToLowerInvariant()) ?? "warn";
                if (!AllowedSeverities.Contains(normalizedSeverity))
                {
                    normalizedSeverity = "warn";
                }

                var normalizedPlatform = dto.Platform?.Trim().ToLowerInvariant();
                if (!string.IsNullOrEmpty(normalizedPlatform) && !AllowedPlatforms.Contains(normalizedPlatform))
                {
                    normalizedPlatform = null;
                }

                if (!string.IsNullOrEmpty(dto.Timestamp) && DateTime.TryParse(dto.Timestamp, out var ts))
                {
                    var diff = (UniversiteYoklamaAPI.Helpers.TimeHelper.Now - ts.ToUniversalTime()).Duration();
                    if (diff > TimeSpan.FromMinutes(5))
                    {
                        _logger.LogWarning("Threat report rejected â€” stale timestamp: {Diff}", diff);
                        return BadRequest(ApiResponseDto<object>.ErrorResult("Eski tehdit raporu."));
                    }
                }

                var ipAddress = Request.Headers["X-Forwarded-For"].FirstOrDefault()
                    ?? HttpContext.Connection.RemoteIpAddress?.ToString();
                var userAgent = Request.Headers["User-Agent"].ToString();
                if (userAgent?.Length > 500) userAgent = userAgent.Substring(0, 500);

                var details = System.Text.Json.JsonSerializer.Serialize(new
                {
                    reason = normalizedReason,
                    severity = normalizedSeverity,
                    platform = normalizedPlatform,
                    timestamp = dto.Timestamp,
                });

                string? deviceHash = null;
                if (!string.IsNullOrEmpty(dto.DeviceFingerprint))
                {
                    var fp = dto.DeviceFingerprint.Length > 512 ? dto.DeviceFingerprint.Substring(0, 512) : dto.DeviceFingerprint;
                    deviceHash = _deviceService.HashFingerprint(fp);
                }

                _context.ThreatEvents.Add(new ThreatEvent
                {
                    DeviceFingerprintHash = deviceHash,
                    ThreatType = normalizedReason,
                    Severity = normalizedSeverity,
                    IpAddress = ipAddress,
                    UserAgent = userAgent,
                    Platform = normalizedPlatform,
                });
                await _context.SaveChangesAsync();

                await _deviceService.LogAuditAsync(
                    AuditActions.MiddlewareDeviceValidationFailed,
                    null,
                    details,
                    ipAddress,
                    userAgent,
                    "/api/security/threat-report",
                    isSuccess: false,
                    errorMessage: $"RASP threat: {normalizedReason}",
                    deviceHash: deviceHash);

                _logger.LogWarning(
                    "RASP threat reported â€” reason: {Reason}, severity: {Severity}, platform: {Platform}, ip: {Ip}",
                    normalizedReason, normalizedSeverity, normalizedPlatform, ipAddress);

                return Ok(ApiResponseDto<object>.SuccessResult(null!, "Tehdit raporu kaydedildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "ThreatReport endpoint error");
                return Ok(ApiResponseDto<object>.SuccessResult(null!, "Tehdit raporu iÅŸlenemedi."));
            }
        }
    }

    public class ThreatReportDto
    {
        [Required]
        [StringLength(64, MinimumLength = 2)]
        public string Reason { get; set; } = "unknown";

        [StringLength(16)]
        public string Severity { get; set; } = "warn";

        [StringLength(16)]
        public string? Platform { get; set; }

        [StringLength(512)]
        public string? DeviceFingerprint { get; set; }

        [StringLength(40)]
        public string? Timestamp { get; set; }
    }
}
