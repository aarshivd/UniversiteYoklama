using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    /// <summary>
    /// Admin cihaz yönetimi endpoint'leri
    /// Admin: Sadece kendi bölümündeki öğrencileri görebilir
    /// SuperAdmin: Kendi fakültesindeki tüm bölümleri görebilir
    /// AlfaAdmin: Tüm sistemi görebilir
    /// </summary>
    [ApiController]
    [Route("api/admin/devices")]
    [Authorize(Policy = "AdminOrAbove")]
    public class AdminDevicesController : ControllerBase
    {
        private readonly IDeviceService _deviceService;
        private readonly IWebAuthnService _webAuthnService;
        private readonly ILogger<AdminDevicesController> _logger;

        public AdminDevicesController(
            IDeviceService deviceService,
            IWebAuthnService webAuthnService,
            ILogger<AdminDevicesController> logger)
        {
            _deviceService = deviceService;
            _webAuthnService = webAuthnService;
            _logger = logger;
        }

        #region Helper Methods

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.Parse(userIdClaim ?? "0");
        }

        private string GetCurrentUserRole()
        {
            return User.FindFirst(ClaimTypes.Role)?.Value ?? string.Empty;
        }

        private int? GetCurrentDepartmentId()
        {
            var deptClaim = User.FindFirst("DepartmentId")?.Value;
            return string.IsNullOrEmpty(deptClaim) ? null : int.Parse(deptClaim);
        }

        private int? GetCurrentFacultyId()
        {
            var facultyClaim = User.FindFirst("FacultyId")?.Value;
            return string.IsNullOrEmpty(facultyClaim) ? null : int.Parse(facultyClaim);
        }

        private string GetClientIpAddress()
        {
            var forwardedFor = Request.Headers["X-Forwarded-For"].FirstOrDefault();
            if (!string.IsNullOrEmpty(forwardedFor))
                return forwardedFor.Split(',')[0].Trim();

            var realIp = Request.Headers["X-Real-IP"].FirstOrDefault();
            if (!string.IsNullOrEmpty(realIp))
                return realIp;

            return HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        }

        #endregion

        #region Device Change Request Management

        /// <summary>
        /// Bekleyen cihaz değişiklik taleplerini listeler
        /// Admin: Sadece kendi bölümü | SuperAdmin: Kendi fakültesi | AlfaAdmin: Tüm sistem
        /// </summary>
        [HttpGet("requests")]
        public async Task<ActionResult<ApiResponseDto<DeviceChangeRequestListDto>>> GetPendingRequests(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            try
            {
                var role = GetCurrentUserRole();
                var departmentId = GetCurrentDepartmentId();
                var facultyId = GetCurrentFacultyId();

                DeviceChangeRequestListDto result;

                if (role == UserRoles.AlfaAdmin)
                {
                    result = await _deviceService.GetAllPendingRequestsAsync(page, pageSize);
                }
                else if (role == UserRoles.SuperAdmin && facultyId.HasValue)
                {
                    result = await _deviceService.GetPendingRequestsByFacultyAsync(facultyId.Value, page, pageSize);
                }
                else if ((role == UserRoles.Admin || role == UserRoles.SuperAdmin) && departmentId.HasValue)
                {
                    result = await _deviceService.GetPendingRequestsByDepartmentAsync(departmentId.Value, page, pageSize);
                }
                else
                {
                    return Forbid("Yetki alanınız belirlenemedi.");
                }

                return Ok(ApiResponseDto<DeviceChangeRequestListDto>.SuccessResult(
                    result, $"Toplam {result.TotalCount} bekleyen talep bulundu."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting pending device change requests");
                return StatusCode(500, ApiResponseDto<DeviceChangeRequestListDto>.ErrorResult(
                    "Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Belirli bir cihaz değişiklik talebinin detayını getirir
        /// </summary>
        [HttpGet("requests/{requestId}")]
        public async Task<ActionResult<ApiResponseDto<DeviceChangeRequestDto>>> GetRequestDetails(int requestId)
        {
            try
            {
                var role = GetCurrentUserRole();
                var departmentId = GetCurrentDepartmentId();
                var facultyId = GetCurrentFacultyId();

                var request = await _deviceService.GetChangeRequestByIdAsync(requestId);

                if (request == null)
                    return NotFound(ApiResponseDto<DeviceChangeRequestDto>.ErrorResult("Talep bulunamadı."));

                if (!CanAccessRequest(request, role, departmentId, facultyId))
                    return Forbid("Bu talebe erişim yetkiniz yok.");

                return Ok(ApiResponseDto<DeviceChangeRequestDto>.SuccessResult(
                    request, "Talep detayları getirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting device change request details for {RequestId}", requestId);
                return StatusCode(500, ApiResponseDto<DeviceChangeRequestDto>.ErrorResult(
                    "Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Cihaz değişiklik talebini onaylar
        /// Eski cihaz pasifleştirilir, yeni cihaz aktifleştirilir, TokenVersion artırılır
        /// </summary>
        [HttpPost("requests/{requestId}/approve")]
        public async Task<ActionResult<ApiResponseDto<object>>> ApproveRequest(
            int requestId,
            [FromBody] ApproveDeviceChangeDto dto)
        {
            try
            {
                var adminId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var departmentId = GetCurrentDepartmentId();
                var facultyId = GetCurrentFacultyId();
                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers.UserAgent.ToString();

                var request = await _deviceService.GetChangeRequestByIdAsync(requestId);

                if (request == null)
                    return NotFound(ApiResponseDto<object>.ErrorResult("Talep bulunamadı."));

                if (!CanAccessRequest(request, role, departmentId, facultyId))
                    return Forbid("Bu talebi onaylama yetkiniz yok.");

                if (request.Status != "Pending")
                    return BadRequest(ApiResponseDto<object>.ErrorResult(
                        $"Bu talep zaten işlenmiş. Mevcut durum: {request.Status}"));

                var result = await _deviceService.ApproveChangeRequestAsync(
                    requestId, adminId, dto.AdminNotes, ipAddress, userAgent);

                if (result)
                {
                    _logger.LogInformation(
                        "Device change request {RequestId} approved by admin {AdminId}",
                        requestId, adminId);

                    return Ok(ApiResponseDto<object>.SuccessResult(
                        new { requestId, approved = true },
                        "Cihaz değişiklik talebi onaylandı. Öğrenci yeni cihazıyla giriş yapabilir."));
                }

                return BadRequest(ApiResponseDto<object>.ErrorResult(
                    "Talep onaylanırken bir hata oluştu."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error approving device change request {RequestId}", requestId);
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Cihaz değişiklik talebini reddeder
        /// </summary>
        [HttpPost("requests/{requestId}/reject")]
        public async Task<ActionResult<ApiResponseDto<object>>> RejectRequest(
            int requestId,
            [FromBody] RejectDeviceChangeDto dto)
        {
            try
            {
                var adminId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var departmentId = GetCurrentDepartmentId();
                var facultyId = GetCurrentFacultyId();
                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers.UserAgent.ToString();

                var request = await _deviceService.GetChangeRequestByIdAsync(requestId);

                if (request == null)
                    return NotFound(ApiResponseDto<object>.ErrorResult("Talep bulunamadı."));

                if (!CanAccessRequest(request, role, departmentId, facultyId))
                    return Forbid("Bu talebi reddetme yetkiniz yok.");

                if (request.Status != "Pending")
                    return BadRequest(ApiResponseDto<object>.ErrorResult(
                        $"Bu talep zaten işlenmiş. Mevcut durum: {request.Status}"));

                var result = await _deviceService.RejectChangeRequestAsync(
                    requestId, adminId, dto.Reason, dto.AdminNotes, ipAddress, userAgent);

                if (result)
                {
                    _logger.LogInformation(
                        "Device change request {RequestId} rejected by admin {AdminId}. Reason: {Reason}",
                        requestId, adminId, dto.Reason);

                    return Ok(ApiResponseDto<object>.SuccessResult(
                        new { requestId, rejected = true },
                        "Cihaz değişiklik talebi reddedildi."));
                }

                return BadRequest(ApiResponseDto<object>.ErrorResult(
                    "Talep reddedilirken bir hata oluştu."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error rejecting device change request {RequestId}", requestId);
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        #endregion

        #region Student Device Overview

        /// <summary>
        /// Tüm öğrencileri WebAuthn credential durumlarıyla birlikte listeler
        /// Admin: Sadece kendi bölümü | SuperAdmin: Kendi fakültesi | AlfaAdmin: Tüm sistem
        /// </summary>
        [HttpGet("students")]
        public async Task<ActionResult<ApiResponseDto<StudentDeviceOverviewListDto>>> GetStudentsOverview(
            [FromQuery] string? search = null,
            [FromQuery] bool? hasDevice = null,
            [FromQuery] int? departmentId = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            try
            {
                var role = GetCurrentUserRole();
                var adminDepartmentId = GetCurrentDepartmentId();
                var adminFacultyId = GetCurrentFacultyId();

                // Admin kendi bölümüne kısıtlı — departmentId override edilir
                if (role == UserRoles.Admin && adminDepartmentId.HasValue)
                {
                    departmentId = adminDepartmentId.Value;
                }

                var result = await _deviceService.GetStudentsWithDeviceOverviewAsync(
                    search, hasDevice, departmentId, adminFacultyId, role, page, pageSize);

                return Ok(ApiResponseDto<StudentDeviceOverviewListDto>.SuccessResult(
                    result, $"Toplam {result.TotalCount} öğrenci listelendi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting students device overview");
                return StatusCode(500, ApiResponseDto<StudentDeviceOverviewListDto>.ErrorResult(
                    "Sunucu hatası", ex.Message));
            }
        }

        #endregion

        #region Student Device Management

        /// <summary>
        /// Belirli bir öğrencinin tüm cihazlarını listeler
        /// </summary>
        [HttpGet("students/{studentId}/devices")]
        public async Task<ActionResult<ApiResponseDto<StudentDeviceListDto>>> GetStudentDevices(int studentId)
        {
            try
            {
                var role = GetCurrentUserRole();
                var departmentId = GetCurrentDepartmentId();
                var facultyId = GetCurrentFacultyId();

                var canAccess = await _deviceService.CanAdminAccessStudentAsync(
                    studentId, role, departmentId, facultyId);

                if (!canAccess)
                    return Forbid("Bu öğrenciye erişim yetkiniz yok.");

                var devices = await _deviceService.GetStudentDevicesAsync(studentId);

                return Ok(ApiResponseDto<StudentDeviceListDto>.SuccessResult(
                    devices, $"{devices.TotalCount} cihaz kaydı bulundu."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting devices for student {StudentId}", studentId);
                return StatusCode(500, ApiResponseDto<StudentDeviceListDto>.ErrorResult(
                    "Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Öğrencinin aktif cihazını pasifleştirir (force logout)
        /// </summary>
        [HttpPost("students/{studentId}/devices/{deviceId}/deactivate")]
        public async Task<ActionResult<ApiResponseDto<object>>> DeactivateStudentDevice(
            int studentId,
            int deviceId,
            [FromBody] DeactivateDeviceDto dto)
        {
            try
            {
                var adminId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var departmentId = GetCurrentDepartmentId();
                var facultyId = GetCurrentFacultyId();
                var ipAddress = GetClientIpAddress();
                var userAgent = Request.Headers.UserAgent.ToString();

                var canAccess = await _deviceService.CanAdminAccessStudentAsync(
                    studentId, role, departmentId, facultyId);

                if (!canAccess)
                    return Forbid("Bu öğrenciye erişim yetkiniz yok.");

                var result = await _deviceService.DeactivateDeviceByAdminAsync(
                    deviceId, studentId, adminId, dto.Reason, ipAddress, userAgent);

                if (result)
                {
                    _logger.LogInformation(
                        "Device {DeviceId} of student {StudentId} deactivated by admin {AdminId}",
                        deviceId, studentId, adminId);

                    return Ok(ApiResponseDto<object>.SuccessResult(
                        new { deviceId, deactivated = true },
                        "Cihaz başarıyla pasifleştirildi. Öğrenci yeniden giriş yapmalıdır."));
                }

                return BadRequest(ApiResponseDto<object>.ErrorResult(
                    "Cihaz pasifleştirilirken bir hata oluştu."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deactivating device {DeviceId} for student {StudentId}",
                    deviceId, studentId);
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Öğrencinin WebAuthn credential'ını sıfırlar.
        /// Aktif credential deaktive edilir, TokenVersion artırılır (tüm JWT'ler geçersiz).
        /// Öğrenci bir sonraki girişte yeni cihaz kaydedecektir.
        /// </summary>
        [HttpPost("students/{studentId}/reset-credential")]
        public async Task<ActionResult<ApiResponseDto<object>>> ResetStudentCredential(
            int studentId,
            [FromBody] ResetCredentialDto dto)
        {
            try
            {
                var adminId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var departmentId = GetCurrentDepartmentId();
                var facultyId = GetCurrentFacultyId();

                var canAccess = await _deviceService.CanAdminAccessStudentAsync(
                    studentId, role, departmentId, facultyId);

                if (!canAccess)
                    return Forbid("Bu öğrenciye erişim yetkiniz yok.");

                var result = await _webAuthnService.ResetCredentialAsync(studentId, adminId, dto.Reason);

                if (result)
                {
                    _logger.LogInformation(
                        "WebAuthn credential reset for student {StudentId} by admin {AdminId}. Reason: {Reason}",
                        studentId, adminId, dto.Reason);

                    return Ok(ApiResponseDto<object>.SuccessResult(
                        new { studentId, credentialReset = true },
                        "Öğrencinin cihaz kaydı sıfırlandı. Öğrenci bir sonraki girişte yeni cihaz kaydedecektir."));
                }

                return BadRequest(ApiResponseDto<object>.ErrorResult(
                    "Sıfırlanacak aktif credential bulunamadı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error resetting credential for student {StudentId}", studentId);
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        #endregion

        #region Statistics & Audit Logs

        /// <summary>
        /// Cihaz istatistiklerini getirir
        /// </summary>
        [HttpGet("stats")]
        public async Task<ActionResult<ApiResponseDto<DeviceStatsDto>>> GetDeviceStats()
        {
            try
            {
                var role = GetCurrentUserRole();
                var departmentId = GetCurrentDepartmentId();
                var facultyId = GetCurrentFacultyId();

                DeviceStatsDto stats;

                if (role == UserRoles.AlfaAdmin)
                    stats = await _deviceService.GetSystemWideDeviceStatsAsync();
                else if (role == UserRoles.SuperAdmin && facultyId.HasValue)
                    stats = await _deviceService.GetFacultyDeviceStatsAsync(facultyId.Value);
                else if (departmentId.HasValue)
                    stats = await _deviceService.GetDepartmentDeviceStatsAsync(departmentId.Value);
                else
                    return Forbid("Yetki alanınız belirlenemedi.");

                return Ok(ApiResponseDto<DeviceStatsDto>.SuccessResult(stats, "İstatistikler getirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting device statistics");
                return StatusCode(500, ApiResponseDto<DeviceStatsDto>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Bölüm bazında istatistikleri getirir (AlfaAdmin ve SuperAdmin için)
        /// </summary>
        [HttpGet("stats/departments")]
        [Authorize(Policy = "SuperAdminOrAbove")]
        public async Task<ActionResult<ApiResponseDto<List<DepartmentDeviceStatsDto>>>> GetDepartmentStats()
        {
            try
            {
                var role = GetCurrentUserRole();
                var facultyId = GetCurrentFacultyId();

                List<DepartmentDeviceStatsDto> stats;

                if (role == UserRoles.AlfaAdmin)
                    stats = await _deviceService.GetAllDepartmentDeviceStatsAsync();
                else if (role == UserRoles.SuperAdmin && facultyId.HasValue)
                    stats = await _deviceService.GetFacultyDepartmentDeviceStatsAsync(facultyId.Value);
                else
                    return Forbid("Bu işlem için yetkiniz yok.");

                return Ok(ApiResponseDto<List<DepartmentDeviceStatsDto>>.SuccessResult(
                    stats, $"{stats.Count} bölüm istatistiği getirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting department device statistics");
                return StatusCode(500, ApiResponseDto<List<DepartmentDeviceStatsDto>>.ErrorResult(
                    "Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Cihaz audit loglarını sorgular
        /// </summary>
        [HttpGet("audit-logs")]
        public async Task<ActionResult<ApiResponseDto<List<DeviceAuditLogDto>>>> GetAuditLogs(
            [FromQuery] AuditLogFilterDto filter)
        {
            try
            {
                var role = GetCurrentUserRole();
                var departmentId = GetCurrentDepartmentId();
                var facultyId = GetCurrentFacultyId();

                if (role == UserRoles.Admin && departmentId.HasValue)
                    filter.DepartmentId = departmentId.Value;
                else if (role == UserRoles.SuperAdmin && facultyId.HasValue && !filter.DepartmentId.HasValue)
                    filter.FacultyId = facultyId.Value;

                var logs = await _deviceService.GetDeviceAuditLogsAsync(filter);

                return Ok(ApiResponseDto<List<DeviceAuditLogDto>>.SuccessResult(
                    logs, $"{logs.Count} log kaydı getirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting device audit logs");
                return StatusCode(500, ApiResponseDto<List<DeviceAuditLogDto>>.ErrorResult(
                    "Sunucu hatası", ex.Message));
            }
        }

        #endregion

        #region Private Methods

        private bool CanAccessRequest(DeviceChangeRequestDto request, string role, int? departmentId, int? facultyId)
        {
            if (role == UserRoles.AlfaAdmin)
                return true;

            if (role == UserRoles.SuperAdmin && facultyId.HasValue)
                return request.StudentFacultyId == facultyId.Value;

            if (role == UserRoles.Admin && departmentId.HasValue)
                return request.StudentDepartmentId == departmentId.Value;

            return false;
        }

        #endregion
    }
}