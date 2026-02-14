using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/admin/audit-logs")]
    [Authorize(Policy = "AdminOrAbove")]
    public class AuditLogsController : ControllerBase
    {
        private readonly IAuditLogService _auditLogService;
        private readonly ILogger<AuditLogsController> _logger;

        public AuditLogsController(IAuditLogService auditLogService, ILogger<AuditLogsController> logger)
        {
            _auditLogService = auditLogService;
            _logger = logger;
        }

        /// <summary>
        /// Audit logları getirir (paginated, filtered)
        /// Admin: kendi bölümü, SuperAdmin: kendi fakültesi, AlfaAdmin: tümü
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<ApiResponseDto<object>>> GetLogs([FromQuery] AuditLogFilterDto filter)
        {
            try
            {
                ApplyRoleBasedFilter(filter);

                var (logs, totalCount) = await _auditLogService.GetLogsAsync(filter);

                return Ok(ApiResponseDto<object>.SuccessResult(
                    new { logs, totalCount, page = filter.Page, pageSize = filter.PageSize },
                    $"{totalCount} log kaydından {logs.Count} tanesi getirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Audit logları getirme hatası");
                return StatusCode(500, ApiResponseDto<object>.ErrorResult(
                    "Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Audit log özet istatistikleri
        /// </summary>
        [HttpGet("summary")]
        public async Task<ActionResult<ApiResponseDto<AuditLogSummaryDto>>> GetSummary(
            [FromQuery] DateTime? startDate, [FromQuery] DateTime? endDate)
        {
            try
            {
                var summary = await _auditLogService.GetSummaryAsync(startDate, endDate);

                return Ok(ApiResponseDto<AuditLogSummaryDto>.SuccessResult(
                    summary, "Audit log özeti getirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Audit log özeti getirme hatası");
                return StatusCode(500, ApiResponseDto<AuditLogSummaryDto>.ErrorResult(
                    "Sunucu hatası", ex.Message));
            }
        }

        #region Private Methods

        private string GetCurrentUserRole()
            => User.FindFirst(ClaimTypes.Role)?.Value ?? string.Empty;

        private int? GetCurrentDepartmentId()
        {
            var claim = User.FindFirst("DepartmentId")?.Value;
            return string.IsNullOrEmpty(claim) ? null : int.Parse(claim);
        }

        private int? GetCurrentFacultyId()
        {
            var claim = User.FindFirst("FacultyId")?.Value;
            return string.IsNullOrEmpty(claim) ? null : int.Parse(claim);
        }

        private void ApplyRoleBasedFilter(AuditLogFilterDto filter)
        {
            var role = GetCurrentUserRole();
            var departmentId = GetCurrentDepartmentId();
            var facultyId = GetCurrentFacultyId();

            if (role == UserRoles.Admin && departmentId.HasValue)
                filter.DepartmentId = departmentId.Value;
            else if (role == UserRoles.SuperAdmin && facultyId.HasValue && !filter.DepartmentId.HasValue)
                filter.FacultyId = facultyId.Value;
        }

        #endregion
    }
}
