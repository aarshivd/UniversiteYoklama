using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Services;
using System; // TimeSpan ve DateTime için eklendi
using System.Collections.Generic; // List ve Dictionary için eklendi
using System.Threading.Tasks; // Görevler için eklendi
using UniversiteYoklamaAPI.Models; // Gerekli olabilir
using Microsoft.Extensions.Logging; // Loglama için eklendi

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class DashboardController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IDashboardService _dashboardService;
        private readonly ILogger<DashboardController> _logger; // Loglama için eklendi

        public DashboardController(ApplicationDbContext context, IDashboardService dashboardService, ILogger<DashboardController> logger)
        {
            _context = context;
            _dashboardService = dashboardService;
            _logger = logger;
        }

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                throw new UnauthorizedAccessException("Geçerli kullanıcı kimliği bulunamadı.");
            }
            return userId;
        }

        private int? GetCurrentUserDepartmentId()
        {
            var departmentClaim = User.FindFirstValue("DepartmentId");
            if (string.IsNullOrEmpty(departmentClaim) || !int.TryParse(departmentClaim, out int departmentId))
            {
                return null;
            }
            return departmentId;
        }

        private string GetCurrentUserRole()
        {
            return User.FindFirstValue(ClaimTypes.Role) ?? "";
        }

        // ============================================
        // Admin Dashboard
        // ============================================

        [HttpGet("admin")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<AdminDepartmentDashboardDto>>> GetAdminDepartmentDashboard([FromQuery] int? semesterId = null)
        {
            try
            {
                var userId = GetCurrentUserId();
                var departmentId = GetCurrentUserDepartmentId();

                if (!departmentId.HasValue)
                {
                    return BadRequest(ApiResponseDto<AdminDepartmentDashboardDto>.ErrorResult("Danışman bölüm bilgisi bulunamadı."));
                }

                var dashboard = await _dashboardService.GetAdminDepartmentDashboardAsync(userId, departmentId.Value, semesterId);
                return Ok(ApiResponseDto<AdminDepartmentDashboardDto>.SuccessResult(dashboard));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching admin dashboard");
                return StatusCode(500, ApiResponseDto<AdminDepartmentDashboardDto>.ErrorResult("Dashboard yüklenirken hata oluştu"));
            }
        }

        // Admin - Bugünkü Dersler
        [HttpGet("admin/today-sessions")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<List<TodaySessionDto>>>> GetTodayAdminSessions()
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();

                if (!departmentId.HasValue)
                {
                    return BadRequest(ApiResponseDto<List<TodaySessionDto>>.ErrorResult("Bölüm bilgisi bulunamadı."));
                }

                var sessions = await _dashboardService.GetTodayDepartmentSessionsAsync(departmentId.Value);
                return Ok(ApiResponseDto<List<TodaySessionDto>>.SuccessResult(sessions));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching admin today sessions");
                return StatusCode(500, ApiResponseDto<List<TodaySessionDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        // ============================================
        // Teacher Dashboard
        // ============================================

        [HttpGet("teacher/{teacherId}")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<TeacherDashboardDto>>> GetTeacherDashboard(int teacherId, [FromQuery] int? semesterId = null)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var currentRole = GetCurrentUserRole();

                // Teacher sadece kendi dashboard'unu görebilir
                if (currentRole == "Teacher" && currentUserId != teacherId)
                {
                    return Forbid();
                }

                // Admin sadece kendi bölümündeki öğretmenleri görebilir
                if (currentRole == "Admin")
                {
                    var currentDeptId = GetCurrentUserDepartmentId();
                    var teacher = await _context.Users.FindAsync(teacherId);

                    if (teacher?.DepartmentId != currentDeptId)
                    {
                        return Forbid();
                    }
                }

                var dashboard = await _dashboardService.GetTeacherDashboardAsync(teacherId, semesterId);
                return Ok(ApiResponseDto<TeacherDashboardDto>.SuccessResult(dashboard));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching teacher dashboard for ID: {teacherId}");
                return StatusCode(500, ApiResponseDto<TeacherDashboardDto>.ErrorResult("Sunucu hatası"));
            }
        }

        // ============================================
        // Student Dashboard
        // ============================================

        [HttpGet("student/{studentId}")]
        [Authorize(Roles = "Student,Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<StudentDashboardDto>>> GetStudentDashboard(int studentId, [FromQuery] int? semesterId = null)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var currentRole = GetCurrentUserRole();

                // Student sadece kendi dashboard'unu görebilir
                if (currentRole == "Student" && currentUserId != studentId)
                {
                    return Forbid();
                }

                // Teacher ve Admin sadece kendi bölümündeki öğrencileri görebilir
                if (currentRole == "Teacher" || currentRole == "Admin")
                {
                    var currentDeptId = GetCurrentUserDepartmentId();
                    var student = await _context.Users.FindAsync(studentId);

                    if (student?.DepartmentId != currentDeptId)
                    {
                        return Forbid();
                    }
                }

                var dashboard = await _dashboardService.GetStudentDashboardAsync(studentId, semesterId);
                return Ok(ApiResponseDto<StudentDashboardDto>.SuccessResult(dashboard));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching student dashboard for ID: {studentId}");
                return StatusCode(500, ApiResponseDto<StudentDashboardDto>.ErrorResult("Sunucu hatası"));
            }
        }

        // ============================================
        // Bölüm İstatistikleri
        // ============================================

        [HttpGet("department-stats/{departmentId?}")]
        [Authorize]
        public async Task<ActionResult<ApiResponseDto<DepartmentStatsDto>>> GetDepartmentStats(int? departmentId = null)
        {
            try
            {
                var currentRole = GetCurrentUserRole();
                var currentDeptId = GetCurrentUserDepartmentId();

                // Parametrede departmentId yoksa, kullanıcının kendi bölümünü kullan
                if (!departmentId.HasValue)
                {
                    departmentId = currentDeptId;
                }

                if (!departmentId.HasValue)
                {
                    return BadRequest(ApiResponseDto<DepartmentStatsDto>.ErrorResult("Bölüm bilgisi bulunamadı."));
                }

                // Kullanıcı sadece kendi bölümünün istatistiklerini görebilir
                if (currentRole != "Admin" && departmentId != currentDeptId)
                {
                    return Forbid();
                }

                // Admin da sadece kendi bölümünü görebilir (Bu kontrol yukarıdaki "if (currentRole != \"Admin\"..." içinde de ele alınıyor, ancak burada Admin rolü için netleştirilebilir)
                if (currentRole == "Admin" && departmentId != currentDeptId)
                {
                    return Forbid();
                }

                var stats = await _dashboardService.GetDepartmentStatsAsync(departmentId.Value);
                return Ok(ApiResponseDto<DepartmentStatsDto>.SuccessResult(stats));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching department stats for ID: {departmentId}");
                return StatusCode(500, ApiResponseDto<DepartmentStatsDto>.ErrorResult("Sunucu hatası"));
            }
        }

        // ============================================
        // Devam İstatistikleri
        // ============================================

        [HttpGet("attendance-stats")]
        [Authorize]
        public async Task<ActionResult<ApiResponseDto<AttendanceStatsDto>>> GetAttendanceStats(
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate,
            [FromQuery] int? departmentId = null)
        {
            try
            {
                var currentRole = GetCurrentUserRole();
                var currentDeptId = GetCurrentUserDepartmentId();

                // Bölüm belirtilmemişse kullanıcının kendi bölümü
                if (!departmentId.HasValue)
                {
                    departmentId = currentDeptId;
                }

                // Kullanıcı sadece kendi bölümünün istatistiklerini görebilir
                if (departmentId != currentDeptId)
                {
                    return Forbid();
                }

                var stats = await _dashboardService.GetAttendanceStatsAsync(departmentId.Value, startDate, endDate);
                return Ok(ApiResponseDto<AttendanceStatsDto>.SuccessResult(stats));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching attendance stats for ID: {departmentId}");
                return StatusCode(500, ApiResponseDto<AttendanceStatsDto>.ErrorResult("Sunucu hatası"));
            }
        }

        // ============================================
        // Son Aktiviteler
        // ============================================

        [HttpGet("recent-activities")]
        [Authorize]
        public async Task<ActionResult<ApiResponseDto<List<ActivityLogDto>>>> GetRecentActivities(
            [FromQuery] int limit = 10)
        {
            try
            {
                var currentRole = GetCurrentUserRole();
                var currentUserId = GetCurrentUserId();
                var currentDeptId = GetCurrentUserDepartmentId();

                List<ActivityLogDto> activities;

                // Bölüm ID'si yoksa Admin bile olsa işlem yapamayız
                if (currentDeptId == null && (currentRole == "Admin" || currentRole == "Teacher"))
                {
                    return BadRequest(ApiResponseDto<List<ActivityLogDto>>.ErrorResult("Bölüm bilgisi bulunamadı."));
                }

                switch (currentRole)
                {
                    case "Admin":
                        // Admin kendi bölümündeki tüm aktiviteleri görebilir
                        activities = await _dashboardService.GetDepartmentActivitiesAsync(currentDeptId!.Value, limit);
                        break;
                    case "Teacher":
                        // Teacher kendi derslerindeki aktiviteleri görebilir
                        activities = await _dashboardService.GetTeacherActivitiesAsync(currentUserId, limit);
                        break;
                    case "Student":
                        // Student sadece kendi aktivitelerini görebilir
                        activities = await _dashboardService.GetStudentActivitiesAsync(currentUserId, limit);
                        break;
                    default:
                        activities = new List<ActivityLogDto>();
                        break;
                }

                return Ok(ApiResponseDto<List<ActivityLogDto>>.SuccessResult(activities));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching recent activities");
                return StatusCode(500, ApiResponseDto<List<ActivityLogDto>>.ErrorResult("Sunucu hatası"));
            }
        }
    }
}