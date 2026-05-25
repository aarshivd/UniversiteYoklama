using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Policy = "StudentOnly")]
    public class DevicesController : ControllerBase
    {
        private readonly IDeviceService _deviceService;
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly ILogger<DevicesController> _logger;

        public DevicesController(
            IDeviceService deviceService,
            ApplicationDbContext context,
            IConfiguration configuration,
            ILogger<DevicesController> logger)
        {
            _deviceService = deviceService;
            _context = context;
            _configuration = configuration;
            _logger = logger;
        }

        [HttpGet("my-device")]
        public async Task<ActionResult<ApiResponseDto<StudentDeviceDto>>> GetMyDevice()
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<StudentDeviceDto>.ErrorResult("Oturum geÃ§ersiz"));

                var platform = PlatformDetector.DetectPlatform(Request);
                var device = await _deviceService.GetActiveDeviceAsync(userId.Value, platform)
                    ?? await _deviceService.GetActiveDeviceAsync(userId.Value);

                if (device == null)
                {
                    return Ok(ApiResponseDto<StudentDeviceDto?>.SuccessResult(null, "Aktif cihaz yok"));
                }

                var deviceDto = new StudentDeviceDto
                {
                    Id = device.Id,
                    UserId = device.UserId,
                    DeviceHashSuffix = device.DeviceHash.Length > 8
                        ? device.DeviceHash.Substring(device.DeviceHash.Length - 8)
                        : device.DeviceHash,
                    DeviceName = device.DeviceName,
                    RegisteredAt = device.RegisteredAt,
                    LastUsedAt = device.LastUsedAt,
                    IsActive = device.IsActive,
                    Platform = device.Platform.ToString(),
                    IsHardwareBacked = device.IsHardwareBacked,
                    SecurityLevel = device.SecurityLevel,
                    DeviceModel = device.DeviceModel,
                    OsVersion = device.OsVersion,
                    Brand = device.Brand
                };

                return Ok(ApiResponseDto<StudentDeviceDto>.SuccessResult(deviceDto, "Cihaz bilgisi"));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting device info");
                return StatusCode(500, ApiResponseDto<StudentDeviceDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpGet("my-devices")]
        public async Task<ActionResult<ApiResponseDto<List<MyDeviceDto>>>> GetMyDevices()
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<List<MyDeviceDto>>.ErrorResult("Oturum geÃ§ersiz"));

                var studentDevices = await _context.StudentDevices
                    .Where(d => d.UserId == userId.Value && d.IsActive)
                    .Select(d => new MyDeviceDto
                    {
                        Id = d.Id,
                        Source = "student",
                        DeviceName = d.DeviceName,
                        Platform = d.Platform.ToString(),
                        RegisteredAt = d.RegisteredAt,
                        LastSeenAt = d.LastUsedAt,
                        UserAgent = d.UserAgent,
                        IsHardwareBacked = d.IsHardwareBacked,
                        SecurityLevel = d.SecurityLevel,
                        DeviceModel = d.DeviceModel,
                        OsVersion = d.OsVersion,
                        Brand = d.Brand,
                    })
                    .ToListAsync();

                var webAuthnDevices = await _context.WebAuthnCredentials
                    .Where(c => c.UserId == userId.Value && c.IsActive)
                    .Select(c => new MyDeviceDto
                    {
                        Id = c.Id,
                        Source = "webauthn",
                        DeviceName = c.DeviceName,
                        Platform = c.Platform.ToString(),
                        RegisteredAt = c.RegisteredAt,
                        LastSeenAt = c.LastUsedAt,
                        UserAgent = c.UserAgent,
                        IsHardwareBacked = c.IsHardwareBacked,
                        SecurityLevel = c.SecurityLevel,
                        DeviceModel = c.DeviceModel,
                        OsVersion = c.OsVersion,
                        Brand = c.Brand,
                    })
                    .ToListAsync();

                var combined = studentDevices.Concat(webAuthnDevices)
                    .OrderByDescending(d => d.LastSeenAt)
                    .ToList();

                return Ok(ApiResponseDto<List<MyDeviceDto>>.SuccessResult(combined, "Cihaz listesi"));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting my devices");
                return StatusCode(500, ApiResponseDto<List<MyDeviceDto>>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpDelete("my-devices/{source}/{id:int}")]
        public async Task<ActionResult<ApiResponseDto<object>>> DeactivateMyDevice(string source, int id)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<object>.ErrorResult("Oturum geÃ§ersiz"));

                var maxSelfService = _configuration.GetValue<int>("DeviceSettings:MaxSelfServiceChangesPerSemester", 2);
                var selfServiceCount = await _deviceService.GetSemesterSelfServiceCountAsync(userId.Value);
                if (selfServiceCount >= maxSelfService)
                {
                    return BadRequest(ApiResponseDto<object>.ErrorResult(
                        $"Bu dÃ¶nem self-service deÄŸiÅŸim hakkÄ±nÄ±z doldu ({selfServiceCount}/{maxSelfService}). " +
                        "Yeni cihaz deÄŸiÅŸikliÄŸi iÃ§in 'Cihaz DeÄŸiÅŸiklik Talebi' yapÄ±n."));
                }

                if (string.Equals(source, "student", StringComparison.OrdinalIgnoreCase))
                {
                    var device = await _context.StudentDevices
                        .FirstOrDefaultAsync(d => d.Id == id && d.UserId == userId.Value);
                    if (device == null)
                        return NotFound(ApiResponseDto<object>.ErrorResult("Cihaz bulunamadÄ±"));

                    device.IsActive = false;
                    device.DeactivatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                    device.DeactivatedBy = userId.Value;
                    device.DeactivationReason = "KullanÄ±cÄ± kendi self-service kaldÄ±rdÄ±";
                }
                else if (string.Equals(source, "webauthn", StringComparison.OrdinalIgnoreCase))
                {
                    var cred = await _context.WebAuthnCredentials
                        .FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId.Value);
                    if (cred == null)
                        return NotFound(ApiResponseDto<object>.ErrorResult("Cihaz bulunamadÄ±"));

                    cred.IsActive = false;

                    var mirrorDevice = await _context.StudentDevices
                        .FirstOrDefaultAsync(d => d.UserId == userId.Value &&
                                                  d.IsActive &&
                                                  d.Platform == cred.Platform);
                    if (mirrorDevice != null)
                    {
                        mirrorDevice.IsActive = false;
                        mirrorDevice.DeactivatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                        mirrorDevice.DeactivatedBy = userId.Value;
                        mirrorDevice.DeactivationReason = "KullanÄ±cÄ± kendi self-service kaldÄ±rdÄ± (WebAuthn)";
                    }
                }
                else
                {
                    return BadRequest(ApiResponseDto<object>.ErrorResult("GeÃ§ersiz cihaz tipi (student | webauthn)"));
                }

                await _context.SaveChangesAsync();

                await _deviceService.LogAuditAsync(
                    AuditActions.DeviceDeactivated,
                    userId.Value,
                    System.Text.Json.JsonSerializer.Serialize(new { source, id, selfService = true }),
                    GetClientIpAddress(),
                    Request.Headers["User-Agent"].ToString(),
                    "/api/devices/my-devices",
                    isSuccess: true);

                return Ok(ApiResponseDto<object>.SuccessResult(null!, "Cihaz deaktive edildi"));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deactivating my device");
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("requests")]
        public async Task<ActionResult<ApiResponseDto<DeviceChangeRequestDto>>> CreateChangeRequest([FromBody] CreateDeviceChangeRequestDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<DeviceChangeRequestDto>.ErrorResult($"GeÃ§ersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<DeviceChangeRequestDto>.ErrorResult("Oturum geÃ§ersiz"));

                var maxSemesterRequests = _configuration.GetValue<int>("DeviceSettings:MaxChangeRequestsPerSemester", 3);
                var semesterRequestCount = await _deviceService.GetSemesterChangeRequestCountAsync(userId.Value);
                if (semesterRequestCount >= maxSemesterRequests)
                {
                    return BadRequest(ApiResponseDto<DeviceChangeRequestDto>.ErrorResult(
                        $"Bu dÃ¶nem cihaz deÄŸiÅŸiklik talep hakkÄ±nÄ±z doldu ({semesterRequestCount}/{maxSemesterRequests}). " +
                        "Bir sonraki dÃ¶nemi bekleyin.",
                        new DeviceChangeRequestDto { }, DeviceErrorCodes.RateLimitExceeded));
                }

                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers["User-Agent"].ToString();

                var request = await _deviceService.CreateChangeRequestAsync(
                    userId.Value,
                    dto.NewDeviceFingerprint,
                    dto.NewDeviceName,
                    dto.Reason,
                    ipAddress,
                    userAgent,
                    dto.FileIds);

                var requestDto = await _deviceService.GetChangeRequestByIdAsync(request.Id);

                return Ok(ApiResponseDto<DeviceChangeRequestDto>.SuccessResult(
                    requestDto!,
                    "Cihaz deÄŸiÅŸiklik talebiniz oluÅŸturuldu. BÃ¶lÃ¼m yÃ¶neticinizin onayÄ±nÄ± bekleyiniz."));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponseDto<DeviceChangeRequestDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating device change request");
                return StatusCode(500, ApiResponseDto<DeviceChangeRequestDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpGet("requests/pending")]
        public async Task<ActionResult<ApiResponseDto<DeviceChangeRequestDto>>> GetPendingRequest()
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<DeviceChangeRequestDto>.ErrorResult("Oturum geÃ§ersiz"));

                var request = await _deviceService.GetPendingChangeRequestAsync(userId.Value);

                if (request == null)
                {
                    return Ok(ApiResponseDto<DeviceChangeRequestDto?>.SuccessResult(null, "Bekleyen talep yok"));
                }

                var requestDto = await _deviceService.GetChangeRequestByIdAsync(request.Id);
                return Ok(ApiResponseDto<DeviceChangeRequestDto>.SuccessResult(requestDto!, "Bekleyen talep"));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting pending request");
                return StatusCode(500, ApiResponseDto<DeviceChangeRequestDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpGet("requests/my")]
        public async Task<ActionResult<ApiResponseDto<List<DeviceChangeRequestDto>>>> GetMyRequests(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            try
            {
                if (pageSize < 1 || pageSize > 100) pageSize = 10;

                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<List<DeviceChangeRequestDto>>.ErrorResult("Oturum geÃ§ersiz"));

                var requests = await _deviceService.GetUserRequestHistoryAsync(userId.Value, page, pageSize);

                return Ok(ApiResponseDto<List<DeviceChangeRequestDto>>.SuccessResult(requests, "Talepler"));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting requests");
                return StatusCode(500, ApiResponseDto<List<DeviceChangeRequestDto>>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpPost("requests/{id}/cancel")]
        public async Task<ActionResult<ApiResponseDto<object>>> CancelRequest(int id)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<object>.ErrorResult("Oturum geÃ§ersiz"));

                var result = await _deviceService.CancelChangeRequestAsync(id, userId.Value);

                if (!result)
                {
                    return BadRequest(ApiResponseDto<object>.ErrorResult(
                        "Talep iptal edilemedi. Talep bulunamadÄ± veya zaten iÅŸlenmiÅŸ olabilir."));
                }

                return Ok(ApiResponseDto<object>.SuccessResult(null, "Talep baÅŸarÄ±yla iptal edildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error cancelling request {RequestId}", id);
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        [HttpGet("requests/quota")]
        public async Task<ActionResult<ApiResponseDto<object>>> GetRequestQuota()
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<object>.ErrorResult("Oturum geÃ§ersiz"));

                var maxSelfService = _configuration.GetValue<int>("DeviceSettings:MaxSelfServiceChangesPerSemester", 2);
                var maxChangeRequests = _configuration.GetValue<int>("DeviceSettings:MaxChangeRequestsPerSemester", 3);

                var sem = await _deviceService.GetCurrentSemesterAsync();
                var selfServiceCount = await _deviceService.GetSemesterSelfServiceCountAsync(userId.Value);
                var changeRequestCount = await _deviceService.GetSemesterChangeRequestCountAsync(userId.Value);

                var quota = new
                {
                    SelfServiceCount = selfServiceCount,
                    SelfServiceLimit = maxSelfService,
                    SelfServiceRemaining = Math.Max(0, maxSelfService - selfServiceCount),
                    CanDeactivateSelfService = selfServiceCount < maxSelfService,

                    ChangeRequestCount = changeRequestCount,
                    ChangeRequestLimit = maxChangeRequests,
                    ChangeRequestRemaining = Math.Max(0, maxChangeRequests - changeRequestCount),
                    CanCreateRequest = changeRequestCount < maxChangeRequests,

                    CurrentSemesterName = sem != null ? $"{sem.AcademicYear} {sem.Name}" : null,
                };

                return Ok(ApiResponseDto<object>.SuccessResult(quota, "Talep kotasÄ±"));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting quota");
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatasÄ±"));
            }
        }

        #region Helper Methods

        private int? GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(userIdClaim, out var userId) ? userId : null;
        }

        private string? GetClientIpAddress()
        {
            var forwardedFor = Request.Headers["X-Forwarded-For"].FirstOrDefault();
            if (!string.IsNullOrEmpty(forwardedFor))
            {
                return forwardedFor.Split(',').FirstOrDefault()?.Trim();
            }

            var realIp = Request.Headers["X-Real-IP"].FirstOrDefault();
            if (!string.IsNullOrEmpty(realIp))
            {
                return realIp;
            }

            return HttpContext.Connection.RemoteIpAddress?.ToString();
        }

        #endregion
    }
}
