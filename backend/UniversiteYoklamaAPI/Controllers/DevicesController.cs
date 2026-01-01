using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    /// <summary>
    /// Öğrenci cihaz yönetim endpoint'leri
    /// Sadece Student rolündeki kullanıcılar erişebilir
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Policy = "StudentOnly")]
    public class DevicesController : ControllerBase
    {
        private readonly IDeviceService _deviceService;
        private readonly ILogger<DevicesController> _logger;

        public DevicesController(IDeviceService deviceService, ILogger<DevicesController> logger)
        {
            _deviceService = deviceService;
            _logger = logger;
        }

        /// <summary>
        /// Mevcut aktif cihaz bilgisini getirir
        /// </summary>
        [HttpGet("my-device")]
        public async Task<ActionResult<ApiResponseDto<StudentDeviceDto>>> GetMyDevice()
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<StudentDeviceDto>.ErrorResult("Oturum geçersiz"));

                var device = await _deviceService.GetActiveDeviceAsync(userId.Value);

                if (device == null)
                {
                    return NotFound(ApiResponseDto<StudentDeviceDto>.ErrorResult("Aktif cihaz bulunamadı"));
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
                    IsActive = device.IsActive
                };

                return Ok(ApiResponseDto<StudentDeviceDto>.SuccessResult(deviceDto, "Cihaz bilgisi"));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting device info");
                return StatusCode(500, ApiResponseDto<StudentDeviceDto>.ErrorResult("Sunucu hatası"));
            }
        }

        /// <summary>
        /// Yeni cihaz değişiklik talebi oluşturur
        /// Farklı bir cihazdan giriş yapılmak istendiğinde kullanılır
        /// </summary>
        [HttpPost("requests")]
        public async Task<ActionResult<ApiResponseDto<DeviceChangeRequestDto>>> CreateChangeRequest([FromBody] CreateDeviceChangeRequestDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage);
                return BadRequest(ApiResponseDto<DeviceChangeRequestDto>.ErrorResult($"Geçersiz istek: {string.Join(", ", errors)}"));
            }

            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<DeviceChangeRequestDto>.ErrorResult("Oturum geçersiz"));

                // Rate limit kontrolü
                if (!await _deviceService.CanCreateChangeRequestAsync(userId.Value))
                {
                    return BadRequest(ApiResponseDto<DeviceChangeRequestDto>.ErrorResult(
                        "Aylık cihaz değişiklik talep limitinizi aştınız. Lütfen bir sonraki ayı bekleyin.",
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
                    userAgent);

                var requestDto = await _deviceService.GetChangeRequestByIdAsync(request.Id);

                return Ok(ApiResponseDto<DeviceChangeRequestDto>.SuccessResult(
                    requestDto!, 
                    "Cihaz değişiklik talebiniz oluşturuldu. Bölüm yöneticinizin onayını bekleyiniz."));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponseDto<DeviceChangeRequestDto>.ErrorResult(ex.Message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating device change request");
                return StatusCode(500, ApiResponseDto<DeviceChangeRequestDto>.ErrorResult("Sunucu hatası"));
            }
        }

        /// <summary>
        /// Bekleyen cihaz değişiklik talebini getirir
        /// </summary>
        [HttpGet("requests/pending")]
        public async Task<ActionResult<ApiResponseDto<DeviceChangeRequestDto>>> GetPendingRequest()
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<DeviceChangeRequestDto>.ErrorResult("Oturum geçersiz"));

                var request = await _deviceService.GetPendingChangeRequestAsync(userId.Value);

                if (request == null)
                {
                    return NotFound(ApiResponseDto<DeviceChangeRequestDto>.ErrorResult("Bekleyen talep bulunamadı"));
                }

                var requestDto = await _deviceService.GetChangeRequestByIdAsync(request.Id);
                return Ok(ApiResponseDto<DeviceChangeRequestDto>.SuccessResult(requestDto!, "Bekleyen talep"));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting pending request");
                return StatusCode(500, ApiResponseDto<DeviceChangeRequestDto>.ErrorResult("Sunucu hatası"));
            }
        }

        /// <summary>
        /// Öğrencinin tüm cihaz değişiklik taleplerini getirir
        /// </summary>
        [HttpGet("requests/my")]
        public async Task<ActionResult<ApiResponseDto<List<DeviceChangeRequestDto>>>> GetMyRequests(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<List<DeviceChangeRequestDto>>.ErrorResult("Oturum geçersiz"));

                // Bu özel bir metod gerektiriyor - basit implementation
                // Normalde DeviceService'e ayrı bir metod eklenebilir
                var requests = new List<DeviceChangeRequestDto>();
                
                // Bekleyen talebi kontrol et
                var pending = await _deviceService.GetPendingChangeRequestAsync(userId.Value);
                if (pending != null)
                {
                    var pendingDto = await _deviceService.GetChangeRequestByIdAsync(pending.Id);
                    if (pendingDto != null) requests.Add(pendingDto);
                }

                return Ok(ApiResponseDto<List<DeviceChangeRequestDto>>.SuccessResult(requests, "Talepler"));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting requests");
                return StatusCode(500, ApiResponseDto<List<DeviceChangeRequestDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        /// <summary>
        /// Bekleyen cihaz değişiklik talebini iptal eder
        /// </summary>
        [HttpPost("requests/{id}/cancel")]
        public async Task<ActionResult<ApiResponseDto<object>>> CancelRequest(int id)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<object>.ErrorResult("Oturum geçersiz"));

                var result = await _deviceService.CancelChangeRequestAsync(id, userId.Value);

                if (!result)
                {
                    return BadRequest(ApiResponseDto<object>.ErrorResult(
                        "Talep iptal edilemedi. Talep bulunamadı veya zaten işlenmiş olabilir."));
                }

                return Ok(ApiResponseDto<object>.SuccessResult(null, "Talep başarıyla iptal edildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error cancelling request {RequestId}", id);
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatası"));
            }
        }

        /// <summary>
        /// Aylık kalan talep hakkını getirir
        /// </summary>
        [HttpGet("requests/quota")]
        public async Task<ActionResult<ApiResponseDto<object>>> GetRequestQuota()
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                    return Unauthorized(ApiResponseDto<object>.ErrorResult("Oturum geçersiz"));

                var monthlyCount = await _deviceService.GetMonthlyChangeRequestCountAsync(userId.Value);
                var maxPerMonth = 2; // Config'den alınabilir

                var quota = new
                {
                    Used = monthlyCount,
                    Remaining = Math.Max(0, maxPerMonth - monthlyCount),
                    MaxPerMonth = maxPerMonth,
                    CanCreateRequest = monthlyCount < maxPerMonth
                };

                return Ok(ApiResponseDto<object>.SuccessResult(quota, "Talep kotası"));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting quota");
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatası"));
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