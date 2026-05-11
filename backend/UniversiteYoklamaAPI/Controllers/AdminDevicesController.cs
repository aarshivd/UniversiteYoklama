using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/admin/devices")]
    [Authorize(Policy = "AdminOrAbove")]
    public class AdminDevicesController : ControllerBase
    {
        private readonly IDeviceService _deviceService;
        private readonly IWebAuthnService _webAuthnService;
        private readonly IDeviceChangeRequestService _changeRequestService;
        private readonly ILogger<AdminDevicesController> _logger;

        public AdminDevicesController(
            IDeviceService deviceService,
            IWebAuthnService webAuthnService,
            IDeviceChangeRequestService changeRequestService,
            ILogger<AdminDevicesController> logger)
        {
            _deviceService = deviceService;
            _webAuthnService = webAuthnService;
            _changeRequestService = changeRequestService;
            _logger = logger;
        }

        #region Helper Methods

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(userIdClaim, out var id) ? id : 0;
        }

        private string GetCurrentUserRole()
        {
            return User.FindFirst(ClaimTypes.Role)?.Value ?? string.Empty;
        }

        private int? GetCurrentDepartmentId()
        {
            var deptClaim = User.FindFirst("DepartmentId")?.Value;
            return int.TryParse(deptClaim, out var id) ? id : null;
        }

        private int? GetCurrentFacultyId()
        {
            var facultyClaim = User.FindFirst("FacultyId")?.Value;
            return int.TryParse(facultyClaim, out var id) ? id : null;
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

        [HttpGet("requests")]
        public async Task<ActionResult<ApiResponseDto<DeviceChangeRequestListDto>>> GetRequests(
            [FromQuery] string? status = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            try
            {
                if (pageSize < 1 || pageSize > 100) pageSize = 20;

                var role = GetCurrentUserRole();
                var departmentId = GetCurrentDepartmentId();
                var facultyId = GetCurrentFacultyId();

                if (role != UserRoles.AlfaAdmin &&
                    !(role == UserRoles.SuperAdmin && facultyId.HasValue) &&
                    !((role == UserRoles.Admin || role == UserRoles.SuperAdmin) && departmentId.HasValue))
                {
                    return Forbid("Yetki alanınız belirlenemedi.");
                }

                var result = await _changeRequestService.GetRequestsAsync(
                    status, role, departmentId, facultyId, page, pageSize);

                return Ok(ApiResponseDto<DeviceChangeRequestListDto>.SuccessResult(
                    result, $"Toplam {result.TotalCount} talep bulundu."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting device change requests");
                return StatusCode(500, ApiResponseDto<DeviceChangeRequestListDto>.ErrorResult(
                    "Sunucu hatası"));
            }
        }

        [HttpGet("requests/{requestId}")]
        public async Task<ActionResult<ApiResponseDto<DeviceChangeRequestDto>>> GetRequestDetails(int requestId)
        {
            try
            {
                var role = GetCurrentUserRole();
                var departmentId = GetCurrentDepartmentId();
                var facultyId = GetCurrentFacultyId();

                var request = await _changeRequestService.GetRequestByIdAsync(requestId, role, departmentId, facultyId);

                if (request == null)
                    return NotFound(ApiResponseDto<DeviceChangeRequestDto>.ErrorResult("Talep bulunamadı veya erişim yetkiniz yok."));

                return Ok(ApiResponseDto<DeviceChangeRequestDto>.SuccessResult(
                    request, "Talep detayları getirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting device change request details for {RequestId}", requestId);
                return StatusCode(500, ApiResponseDto<DeviceChangeRequestDto>.ErrorResult(
                    "Sunucu hatası"));
            }
        }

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

                var (success, errorMessage, statusCode) = await _changeRequestService.ApproveRequestAsync(
                    requestId, adminId, role, departmentId, facultyId, dto.AdminNotes, ipAddress, userAgent);

                if (statusCode == 404)
                    return NotFound(ApiResponseDto<object>.ErrorResult(errorMessage!));
                if (statusCode == 403)
                    return Forbid(errorMessage!);
                if (!success)
                    return BadRequest(ApiResponseDto<object>.ErrorResult(errorMessage!));

                return Ok(ApiResponseDto<object>.SuccessResult(
                    new { requestId, approved = true },
                    "Cihaz değişiklik talebi onaylandı. Öğrenci yeni cihazıyla giriş yapabilir."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error approving device change request {RequestId}", requestId);
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatası"));
            }
        }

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

                var (success, errorMessage, statusCode) = await _changeRequestService.RejectRequestAsync(
                    requestId, adminId, role, departmentId, facultyId, dto.Reason, dto.AdminNotes, ipAddress, userAgent);

                if (statusCode == 404)
                    return NotFound(ApiResponseDto<object>.ErrorResult(errorMessage!));
                if (statusCode == 403)
                    return Forbid(errorMessage!);
                if (!success)
                    return BadRequest(ApiResponseDto<object>.ErrorResult(errorMessage!));

                return Ok(ApiResponseDto<object>.SuccessResult(
                    new { requestId, rejected = true },
                    "Cihaz değişiklik talebi reddedildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error rejecting device change request {RequestId}", requestId);
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatası"));
            }
        }

        #endregion

        #region Student Device Overview

        [HttpGet("students")]
        public async Task<ActionResult<ApiResponseDto<StudentDeviceGroupListDto>>> GetStudentsOverview(
            [FromQuery] string? search = null,
            [FromQuery] bool? hasDevice = null,
            [FromQuery] int? departmentId = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            try
            {
                if (pageSize < 1 || pageSize > 100) pageSize = 20;

                var role = GetCurrentUserRole();
                var adminDepartmentId = GetCurrentDepartmentId();
                var adminFacultyId = GetCurrentFacultyId();

                if (role == UserRoles.Admin && adminDepartmentId.HasValue)
                {
                    departmentId = adminDepartmentId.Value;
                }

                var result = await _deviceService.GetStudentsWithDeviceGroupsAsync(
                    search, hasDevice, departmentId, adminFacultyId, role, page, pageSize);

                return Ok(ApiResponseDto<StudentDeviceGroupListDto>.SuccessResult(
                    result, $"Toplam {result.TotalCount} öğrenci listelendi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting students device overview");
                return StatusCode(500, ApiResponseDto<StudentDeviceGroupListDto>.ErrorResult(
                    "Sunucu hatası"));
            }
        }

        #endregion

        #region Student Device Management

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
                    "Sunucu hatası"));
            }
        }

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
                    deviceId, studentId, adminId, dto.Reason, ipAddress, userAgent, dto.Source);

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
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpPost("students/{studentId}/reset")]
        public async Task<ActionResult<ApiResponseDto<object>>> ResetAllStudentDevices(
            int studentId,
            [FromBody] ResetCredentialDto dto)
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

                var deactivatedCount = await _deviceService.ResetAllDevicesAsync(
                    studentId, adminId, dto.Reason, ipAddress, userAgent);

                if (deactivatedCount == 0)
                {
                    return Ok(ApiResponseDto<object>.SuccessResult(
                        new { studentId, deactivatedCount = 0, allDevicesReset = true },
                        "Öğrencinin sıfırlanacak aktif cihazı bulunmuyordu."));
                }

                _logger.LogInformation(
                    "All devices reset for student {StudentId} by admin {AdminId}. Reason: {Reason}, Count: {Count}",
                    studentId, adminId, dto.Reason, deactivatedCount);

                return Ok(ApiResponseDto<object>.SuccessResult(
                    new { studentId, deactivatedCount, allDevicesReset = true },
                    $"Öğrencinin tüm cihazları sıfırlandı ({deactivatedCount} kayıt). Öğrenci bir sonraki girişte yeniden cihaz kaydedecektir."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error resetting all devices for student {StudentId}", studentId);
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatası"));
            }
        }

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
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Sunucu hatası"));
            }
        }

        #endregion

        #region Statistics & Audit Logs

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
                return StatusCode(500, ApiResponseDto<DeviceStatsDto>.ErrorResult("Sunucu hatası"));
            }
        }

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
                    "Sunucu hatası"));
            }
        }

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
                    "Sunucu hatası"));
            }
        }

        #endregion

    }
}
