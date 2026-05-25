using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using System.Security.Claims;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;
using UniversiteYoklamaAPI.Services.Reports;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ReportsController : ControllerBase
    {
        private readonly IReportService _reportService;
        private readonly IReportAuthorizationService _auth;
        private readonly IReportExportService _exportService;
        private readonly IAuditLogService _auditLogService;

        public ReportsController(
            IReportService reportService,
            IReportAuthorizationService auth,
            IReportExportService exportService,
            IAuditLogService auditLogService)
        {
            _reportService = reportService;
            _auth = auth;
            _exportService = exportService;
            _auditLogService = auditLogService;
        }

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
            {
                throw new UnauthorizedAccessException("KullanÄ±cÄ± kimliÄŸi bulunamadÄ±.");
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

        private int? GetCurrentUserFacultyId()
        {
            var facultyClaim = User.FindFirstValue("FacultyId");
            if (string.IsNullOrEmpty(facultyClaim) || !int.TryParse(facultyClaim, out int facultyId))
            {
                return null;
            }
            return facultyId;
        }

        private string GetCurrentUserRole()
        {
            return User.FindFirstValue(ClaimTypes.Role) ?? "";
        }

        private (int? deptId, int? facultyId) GetScopedIds()
        {
            var role = GetCurrentUserRole();
            if (role == "AlfaAdmin") return (null, GetCurrentUserFacultyId());
            if (role == "SuperAdmin") return (null, null);
            return (GetCurrentUserDepartmentId(), null);
        }

        private BadRequestObjectResult? ValidateFilter(ReportFilterDto? filter)
        {
            if (filter?.StartDate.HasValue == true && filter?.EndDate.HasValue == true)
            {
                if (filter.EndDate < filter.StartDate)
                    return BadRequest(ApiResponseDto<object>.ErrorResult(
                        "BitiÅŸ tarihi baÅŸlangÄ±Ã§ tarihinden Ã¶nce olamaz."));

                if ((filter.EndDate.Value - filter.StartDate.Value).TotalDays > 366)
                    return BadRequest(ApiResponseDto<object>.ErrorResult(
                        "Maksimum 1 yÄ±llÄ±k rapor alÄ±nabilir."));
            }

            if (filter?.SemesterId.HasValue == true &&
                (filter.StartDate.HasValue || filter.EndDate.HasValue))
            {
                return BadRequest(ApiResponseDto<object>.ErrorResult(
                    "SemesterId ile StartDate/EndDate aynÄ± anda kullanÄ±lamaz."));
            }

            return null;
        }


        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("student/{studentId}/course/{courseId}")]
        [Authorize(Roles = "Student,Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<StudentAttendanceReportDto>>> GetStudentCourseReport(
            int studentId, int courseId, [FromQuery] ReportFilterDto? filter = null, CancellationToken cancellationToken = default)
        {
            var validationError = ValidateFilter(filter);
            if (validationError != null) return validationError;

            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessStudentReportAsync(currentUserId, role, deptId, facId, studentId))
                    return Forbid();

                if (!await _auth.CanAccessCourseReportAsync(currentUserId, role, deptId, facId, courseId))
                    return Forbid();

                var report = await _reportService.GetStudentAttendanceReportAsync(studentId, courseId, filter);
                return Ok(ApiResponseDto<StudentAttendanceReportDto>.SuccessResult(report));
            }
            catch (ArgumentException)
            {
                return BadRequest(ApiResponseDto<StudentAttendanceReportDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<StudentAttendanceReportDto>.ErrorResult(
                    "Rapor alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("student/{studentId}/all-courses")]
        [Authorize(Roles = "Student,Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<StudentAttendanceReportDto>>>> GetStudentAllCoursesReport(
            int studentId, [FromQuery] ReportFilterDto? filter = null, CancellationToken cancellationToken = default)
        {
            var validationError = ValidateFilter(filter);
            if (validationError != null) return validationError;

            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessStudentReportAsync(currentUserId, role, deptId, facId, studentId))
                    return Forbid();

                var departmentId = role == "Admin" ? deptId : null;
                var reports = await _reportService.GetStudentAllCoursesReportAsync(studentId, filter, departmentId);
                return Ok(ApiResponseDto<List<StudentAttendanceReportDto>>.SuccessResult(reports));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<List<StudentAttendanceReportDto>>.ErrorResult(
                    "Raporlar alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("student/{studentId}/courses-detailed")]
        [Authorize(Roles = "Student,Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<StudentCourseDetailReportDto>>>> GetStudentCoursesDetailed(
            int studentId, [FromQuery] ReportFilterDto? filter = null)
        {
            var validationError = ValidateFilter(filter);
            if (validationError != null) return validationError;

            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessStudentReportAsync(currentUserId, role, deptId, facId, studentId))
                    return Forbid();

                var departmentId = role == "Admin" ? deptId : null;
                var reports = await _reportService.GetStudentCoursesDetailedReportAsync(studentId, filter, departmentId);
                return Ok(ApiResponseDto<List<StudentCourseDetailReportDto>>.SuccessResult(reports));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<List<StudentCourseDetailReportDto>>.ErrorResult(
                    "DetaylÄ± raporlar alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("student/{studentId}/course/{courseId}/sessions")]
        [Authorize(Roles = "Student,Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<StudentSessionDetailDto>>>> GetCourseSessionsForStudent(
            int studentId, int courseId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessStudentReportAsync(currentUserId, role, deptId, facId, studentId))
                    return Forbid();

                if (!await _auth.CanAccessCourseReportAsync(currentUserId, role, deptId, facId, courseId))
                    return Forbid();

                var departmentId = role == "Admin" ? deptId : null;
                var sessions = await _reportService.GetCourseSessionsForStudentAsync(studentId, courseId, departmentId);
                return Ok(ApiResponseDto<List<StudentSessionDetailDto>>.SuccessResult(sessions));
            }
            catch (ArgumentException)
            {
                return BadRequest(ApiResponseDto<List<StudentSessionDetailDto>>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<List<StudentSessionDetailDto>>.ErrorResult(
                    "Oturum detaylarÄ± alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }


        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("course/{courseId}")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<CourseAttendanceReportDto>>> GetCourseReport(
            int courseId, [FromQuery] ReportFilterDto? filter = null, CancellationToken cancellationToken = default)
        {
            var validationError = ValidateFilter(filter);
            if (validationError != null) return validationError;

            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessCourseReportAsync(currentUserId, role, deptId, facId, courseId))
                    return Forbid("Bu dersin raporunu gÃ¶rmeye yetkiniz yok.");

                var departmentId = role == "Admin" ? deptId : null;
                var report = await _reportService.GetCourseAttendanceReportAsync(courseId, filter, departmentId);
                return Ok(ApiResponseDto<CourseAttendanceReportDto>.SuccessResult(report));
            }
            catch (ArgumentException)
            {
                return BadRequest(ApiResponseDto<CourseAttendanceReportDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<CourseAttendanceReportDto>.ErrorResult(
                    "Rapor alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("teacher/{teacherId}/all-courses")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<CourseAttendanceReportDto>>>> GetTeacherCoursesReport(
            int teacherId, [FromQuery] ReportFilterDto? filter = null)
        {
            var validationError = ValidateFilter(filter);
            if (validationError != null) return validationError;

            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessTeacherReportAsync(currentUserId, role, deptId, facId, teacherId))
                    return Forbid();

                var departmentId = role == "Admin" ? deptId : null;
                var reports = await _reportService.GetTeacherCoursesReportAsync(teacherId, filter, departmentId);
                return Ok(ApiResponseDto<List<CourseAttendanceReportDto>>.SuccessResult(reports));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<List<CourseAttendanceReportDto>>.ErrorResult(
                    "Raporlar alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("teacher/{teacherId}/detailed-courses")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<DetailedCourseReportDto>>>> GetDetailedTeacherCoursesReport(
            int teacherId, [FromQuery] ReportFilterDto? filter = null)
        {
            var validationError = ValidateFilter(filter);
            if (validationError != null) return validationError;

            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessTeacherReportAsync(currentUserId, role, deptId, facId, teacherId))
                    return Forbid();

                var departmentId = role == "Admin" ? deptId : null;
                var reports = await _reportService.GetDetailedTeacherCoursesReportAsync(teacherId, filter, departmentId);
                return Ok(ApiResponseDto<List<DetailedCourseReportDto>>.SuccessResult(reports));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<List<DetailedCourseReportDto>>.ErrorResult(
                    "DetaylÄ± raporlar alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("teacher/{teacherId}/risk-summary")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<TeacherRiskSummaryDto>>> GetTeacherRiskSummary(
            int teacherId, [FromQuery] ReportFilterDto? filter = null)
        {
            var validationError = ValidateFilter(filter);
            if (validationError != null) return validationError;

            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessTeacherReportAsync(currentUserId, role, deptId, facId, teacherId))
                    return Forbid();

                var departmentId = role == "Admin" ? deptId : null;
                var summary = await _reportService.GetTeacherRiskSummaryAsync(teacherId, filter, departmentId);
                return Ok(ApiResponseDto<TeacherRiskSummaryDto>.SuccessResult(summary));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<TeacherRiskSummaryDto>.ErrorResult(
                    "Risk Ã¶zeti alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }


        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("Admin/general-report")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<AdminReportDto>>> GetAdminReports(
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate)
        {
            var validationError = ValidateFilter(new ReportFilterDto { StartDate = startDate, EndDate = endDate });
            if (validationError != null) return validationError;

            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return BadRequest(ApiResponseDto<AdminReportDto>.ErrorResult(
                        "DanÄ±ÅŸman bÃ¶lÃ¼m bilgisi bulunamadÄ±."));
                }

                var report = await _reportService.GetAdminReportAsync(startDate, endDate, departmentId);
                return Ok(ApiResponseDto<AdminReportDto>.SuccessResult(report));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<AdminReportDto>.ErrorResult(
                    "Rapor oluÅŸturulurken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "ReportDashboard30s")]
        [HttpGet("Admin/dashboard")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<AdminAttendanceReportDto>>> GetAdminDashboardReport(
            [FromQuery] ReportFilterDto? filter = null)
        {
            var validationError = ValidateFilter(filter);
            if (validationError != null) return validationError;

            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("BÃ¶lÃ¼m bilgisi olmayan danÄ±ÅŸman dashboard raporu alamaz.");
                }

                var report = await _reportService.GetAdminDashboardReportAsync(filter, departmentId);
                return Ok(ApiResponseDto<AdminAttendanceReportDto>.SuccessResult(report));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<AdminAttendanceReportDto>.ErrorResult(
                    "Dashboard raporu alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("Admin/detailed-courses")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<List<DetailedCourseReportDto>>>> GetDetailedAdminCoursesReport(
            [FromQuery] ReportFilterDto? filter = null)
        {
            var validationError = ValidateFilter(filter);
            if (validationError != null) return validationError;

            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("BÃ¶lÃ¼m bilgisi olmayan danÄ±ÅŸman detaylÄ± ders raporu alamaz.");
                }

                var reports = await _reportService.GetDetailedAdminCoursesReportAsync(filter, departmentId);
                return Ok(ApiResponseDto<List<DetailedCourseReportDto>>.SuccessResult(reports));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<List<DetailedCourseReportDto>>.ErrorResult(
                    "DetaylÄ± raporlar alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "ReportSummary60s")]
        [HttpGet("Admin/students-at-risk")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<List<StudentAtRiskDetailDto>>>> GetStudentsAtRisk(
            [FromQuery] double minAttendancePercentage = 70.0)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("BÃ¶lÃ¼m bilgisi olmayan danÄ±ÅŸman risk altÄ±ndaki Ã¶ÄŸrencileri listeleyemez.");
                }

                var students = await _reportService.GetStudentsAtRiskAsync(minAttendancePercentage, departmentId);
                return Ok(ApiResponseDto<List<StudentAtRiskDetailDto>>.SuccessResult(students));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<List<StudentAtRiskDetailDto>>.ErrorResult(
                    "Risk raporu alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "ReportSummary60s")]
        [HttpGet("Admin/students-at-risk/paged")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<PagedResult<StudentAtRiskDetailDto>>>> GetStudentsAtRiskPaged(
            [FromQuery] double minAttendancePercentage = 70.0,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 50)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                    return Forbid("BÃ¶lÃ¼m bilgisi olmayan danÄ±ÅŸman risk listesi alamaz.");

                var result = await _reportService.GetStudentsAtRiskPagedAsync(page, pageSize, minAttendancePercentage, departmentId);
                return Ok(ApiResponseDto<PagedResult<StudentAtRiskDetailDto>>.SuccessResult(result));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<PagedResult<StudentAtRiskDetailDto>>.ErrorResult("Risk raporu alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("Admin/risk-summary")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<TeacherRiskSummaryDto>>> GetAdminRiskSummary(
            [FromQuery] ReportFilterDto? filter = null)
        {
            var validationError = ValidateFilter(filter);
            if (validationError != null) return validationError;

            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("BÃ¶lÃ¼m bilgisi olmayan danÄ±ÅŸman risk Ã¶zeti alamaz.");
                }

                var summary = await _reportService.GetAdminRiskSummaryAsync(filter, departmentId);
                return Ok(ApiResponseDto<TeacherRiskSummaryDto>.SuccessResult(summary));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<TeacherRiskSummaryDto>.ErrorResult(
                    "Risk Ã¶zeti alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }


        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("session/{sessionId}")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<SessionReportDto>>> GetSessionReport(int sessionId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessSessionReportAsync(currentUserId, role, deptId, facId, sessionId))
                    return Forbid("Bu oturum raporunu gÃ¶rmeye yetkiniz yok.");

                var departmentId = role == "Admin" ? deptId : null;
                var teacherId = role == "Teacher" ? currentUserId : (int?)null;

                var report = await _reportService.GetSessionReportAsync(sessionId, departmentId, teacherId);
                return Ok(ApiResponseDto<SessionReportDto>.SuccessResult(report));
            }
            catch (ArgumentException)
            {
                return BadRequest(ApiResponseDto<SessionReportDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid("Bu oturum raporunu gÃ¶rmeye yetkiniz yok.");
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<SessionReportDto>.ErrorResult(
                    "Oturum raporu alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("session/{sessionId}/detailed")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<DetailedSessionReportDto>>> GetDetailedSessionReport(int sessionId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessSessionReportAsync(currentUserId, role, deptId, facId, sessionId))
                    return Forbid("Bu detaylÄ± oturum raporunu gÃ¶rmeye yetkiniz yok.");

                var departmentId = role == "Admin" ? deptId : null;
                var teacherId = role == "Teacher" ? currentUserId : (int?)null;

                var report = await _reportService.GetDetailedSessionReportAsync(sessionId, departmentId, teacherId);
                return Ok(ApiResponseDto<DetailedSessionReportDto>.SuccessResult(report));
            }
            catch (ArgumentException)
            {
                return BadRequest(ApiResponseDto<DetailedSessionReportDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid("Bu detaylÄ± oturum raporunu gÃ¶rmeye yetkiniz yok.");
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<DetailedSessionReportDto>.ErrorResult(
                    "DetaylÄ± oturum raporu alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }


        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("course/{courseId}/risk-analysis")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<CourseRiskAnalysisDto>>> GetCourseRiskAnalysis(int courseId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessCourseReportAsync(currentUserId, role, deptId, facId, courseId))
                    return Forbid("Bu dersin risk analizini gÃ¶rmeye yetkiniz yok.");

                var departmentId = role == "Admin" ? deptId : null;
                var teacherId = role == "Teacher" ? currentUserId : (int?)null;

                var analysis = await _reportService.GetCourseRiskAnalysisAsync(courseId, departmentId, teacherId);
                return Ok(ApiResponseDto<CourseRiskAnalysisDto>.SuccessResult(analysis));
            }
            catch (ArgumentException)
            {
                return BadRequest(ApiResponseDto<CourseRiskAnalysisDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid("Bu dersin risk analizini gÃ¶rmeye yetkiniz yok.");
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<CourseRiskAnalysisDto>.ErrorResult(
                    "Risk analizi alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }


        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("Admin/courses-overview")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<List<AdminCourseOverviewDto>>>> GetAdminCoursesOverview()
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("BÃ¶lÃ¼m bilgisi olmayan danÄ±ÅŸman ders Ã¶zetini alamaz.");
                }

                var courses = await _reportService.GetAdminCoursesOverviewAsync(departmentId);
                return Ok(ApiResponseDto<List<AdminCourseOverviewDto>>.SuccessResult(courses));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<List<AdminCourseOverviewDto>>.ErrorResult(
                    "Ders listesi alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("Admin/courses-overview/paged")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<PagedResult<AdminCourseOverviewDto>>>> GetAdminCoursesOverviewPaged(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 50,
            [FromQuery] string? sortBy = null,
            [FromQuery] string? sortDir = null)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                    return Forbid("BÃ¶lÃ¼m bilgisi olmayan danÄ±ÅŸman ders Ã¶zetini alamaz.");

                var result = await _reportService.GetAdminCoursesOverviewPagedAsync(page, pageSize, sortBy, sortDir, departmentId);
                return Ok(ApiResponseDto<PagedResult<AdminCourseOverviewDto>>.SuccessResult(result));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<PagedResult<AdminCourseOverviewDto>>.ErrorResult("Ders listesi alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("Admin/course/{courseId}/sessions")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<List<CourseSessionSummaryDto>>>> GetCourseSessionsSummary(int courseId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!deptId.HasValue)
                {
                    return Forbid("BÃ¶lÃ¼m bilgisi olmayan danÄ±ÅŸman oturum Ã¶zetini alamaz.");
                }

                if (!await _auth.CanAccessCourseReportAsync(currentUserId, role, deptId, facId, courseId))
                    return Forbid("Bu dersin oturum listesini gÃ¶rmeye yetkiniz yok.");

                var sessions = await _reportService.GetCourseSessionsSummaryAsync(courseId, deptId);
                return Ok(ApiResponseDto<List<CourseSessionSummaryDto>>.SuccessResult(sessions));
            }
            catch (ArgumentException)
            {
                return BadRequest(ApiResponseDto<List<CourseSessionSummaryDto>>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid("Bu dersin oturum listesini gÃ¶rmeye yetkiniz yok.");
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<List<CourseSessionSummaryDto>>.ErrorResult(
                    "Oturum listesi alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("Admin/session/{sessionId}/attendance-details")]
        [Authorize(Roles = "Admin,Teacher,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<SessionAttendanceReportDto>>> GetSessionAttendanceDetails(int sessionId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessSessionReportAsync(currentUserId, role, deptId, facId, sessionId))
                    return Forbid("Bu oturumun detaylarÄ±nÄ± gÃ¶rmeye yetkiniz yok.");

                var departmentId = role == "Admin" ? deptId : null;
                var teacherId = role == "Teacher" ? currentUserId : (int?)null;

                var report = await _reportService.GetSessionAttendanceDetailsAsync(sessionId, departmentId, teacherId);
                return Ok(ApiResponseDto<SessionAttendanceReportDto>.SuccessResult(report));
            }
            catch (ArgumentException)
            {
                return BadRequest(ApiResponseDto<SessionAttendanceReportDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid("Bu oturumun detaylarÄ±nÄ± gÃ¶rmeye yetkiniz yok.");
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<SessionAttendanceReportDto>.ErrorResult(
                    "Oturum detaylarÄ± alÄ±nÄ±rken hata oluÅŸtu."));
            }
        }

        [OutputCache(PolicyName = "ReportExam120s")]
        [HttpGet("Admin/exam-attendance")]
        [Authorize(Roles = "Admin,AlfaAdmin,SuperAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<ExamAttendanceReportDto>>>> GetExamAttendanceReport(
            [FromQuery] int semesterId)
        {
            try
            {
                var (departmentId, facultyId) = GetScopedIds();
                if (!departmentId.HasValue && !facultyId.HasValue && GetCurrentUserRole() != "SuperAdmin")
                {
                    return Forbid("BÃ¶lÃ¼m/fakÃ¼lte bilgisi olmayan kullanÄ±cÄ± sÄ±nav yoklama raporunu alamaz.");
                }

                var report = await _reportService.GetExamAttendanceReportAsync(semesterId, departmentId, facultyId);
                return Ok(ApiResponseDto<List<ExamAttendanceReportDto>>.SuccessResult(report));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<List<ExamAttendanceReportDto>>.ErrorResult(
                    "SÄ±nav yoklama raporu alÄ±nÄ±rken hata oluÅŸtu."));
            }
        }


        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("teacher/{teacherId}/courses-overview")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<TeacherCourseOverviewDto>>>> GetTeacherCoursesOverview(int teacherId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessTeacherReportAsync(currentUserId, role, deptId, facId, teacherId))
                    return Forbid();

                var departmentId = role == "Admin" ? deptId : null;
                var courses = await _reportService.GetTeacherCoursesOverviewAsync(teacherId, departmentId);
                return Ok(ApiResponseDto<List<TeacherCourseOverviewDto>>.SuccessResult(courses));
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid("Bu Ã¶ÄŸretmenin derslerini gÃ¶rmeye yetkiniz yok.");
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<List<TeacherCourseOverviewDto>>.ErrorResult(
                    "Ders listesi alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("teacher/{teacherId}/course/{courseId}/sessions")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<TeacherSessionSummaryDto>>>> GetTeacherCourseSessionsSummary(
            int teacherId, int courseId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessTeacherReportAsync(currentUserId, role, deptId, facId, teacherId))
                    return Forbid();

                if (!await _auth.CanAccessCourseReportAsync(currentUserId, role, deptId, facId, courseId))
                    return Forbid();

                var departmentId = role == "Admin" ? deptId : null;
                var sessions = await _reportService.GetTeacherCourseSessionsSummaryAsync(teacherId, courseId, departmentId);
                return Ok(ApiResponseDto<List<TeacherSessionSummaryDto>>.SuccessResult(sessions));
            }
            catch (ArgumentException)
            {
                return BadRequest(ApiResponseDto<List<TeacherSessionSummaryDto>>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid("Bu dersin oturum listesini gÃ¶rmeye yetkiniz yok.");
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<List<TeacherSessionSummaryDto>>.ErrorResult(
                    "Oturum listesi alÄ±nÄ±rken hata oluÅŸtu"));
            }
        }

        #region Export Endpoints (F13.2)

        private static (string mime, string ext) ResolveFormat(string? format)
        {
            return (format?.ToLowerInvariant() ?? "pdf") switch
            {
                "xlsx" or "excel" => ("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "xlsx"),
                _ => ("application/pdf", "pdf"),
            };
        }

        private async Task AuditExportAsync(string reportName, string format, int? entityId)
        {
            try
            {
                await _auditLogService.LogAsync(
                    AuditActions.ReportExported,
                    GetCurrentUserId(),
                    $"{reportName} exported as {format}",
                    HttpContext,
                    entityType: "Report",
                    entityId: entityId);
            }
            catch { }
        }

        [HttpGet("session/{sessionId}/export")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<IActionResult> ExportSessionAttendance(int sessionId, [FromQuery] string? format = "pdf")
        {
            try
            {
                var deptId = GetCurrentUserDepartmentId();
                var report = await _reportService.GetSessionAttendanceDetailsAsync(sessionId, deptId, GetCurrentUserId());

                var role = GetCurrentUserRole();
                foreach (var student in report.StudentAttendances)
                {
                    ReportPiiPolicy.RedactSessionStudent(student, role);
                }

                var (mime, ext) = ResolveFormat(format);
                byte[] bytes = ext == "xlsx"
                    ? _exportService.GenerateSessionAttendanceExcel(report)
                    : _exportService.GenerateSessionAttendancePdf(report);

                await AuditExportAsync("SessionAttendance", ext, sessionId);
                var filename = $"oturum-{sessionId}-{UniversiteYoklamaAPI.Helpers.TimeHelper.Now:yyyyMMdd-HHmm}.{ext}";
                return File(bytes, mime, filename);
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid();
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Rapor dÄ±ÅŸa aktarÄ±lÄ±rken hata oluÅŸtu."));
            }
        }

        [HttpGet("student/{studentId}/course/{courseId}/export")]
        [Authorize(Roles = "Student,Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<IActionResult> ExportStudentCourseReport(
            int studentId, int courseId, [FromQuery] string? format = "pdf",
            [FromQuery] ReportFilterDto? filter = null, CancellationToken cancellationToken = default)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessStudentReportAsync(currentUserId, role, deptId, facId, studentId))
                    return Forbid();

                var report = await _reportService.GetStudentAttendanceReportAsync(studentId, courseId, filter);

                report.AttendanceDetails = report.AttendanceDetails
                    .Select(d => ReportPiiPolicy.RedactAttendanceDetail(d, role)).ToList();

                var (mime, ext) = ResolveFormat(format);
                byte[] bytes = ext == "xlsx"
                    ? _exportService.GenerateStudentReportExcel(report)
                    : _exportService.GenerateStudentReportPdf(report);

                await AuditExportAsync("StudentCourseReport", ext, courseId);
                var filename = $"ogrenci-{studentId}-ders-{courseId}-{UniversiteYoklamaAPI.Helpers.TimeHelper.Now:yyyyMMdd}.{ext}";
                return File(bytes, mime, filename);
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid();
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Rapor dÄ±ÅŸa aktarÄ±lÄ±rken hata oluÅŸtu."));
            }
        }

        [HttpGet("course/{courseId}/export")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<IActionResult> ExportCourseReport(
            int courseId, [FromQuery] string? format = "pdf",
            [FromQuery] ReportFilterDto? filter = null, CancellationToken cancellationToken = default)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var role = GetCurrentUserRole();
                var deptId = GetCurrentUserDepartmentId();
                var facId = GetCurrentUserFacultyId();

                if (!await _auth.CanAccessCourseReportAsync(currentUserId, role, deptId, facId, courseId))
                    return Forbid();

                var report = await _reportService.GetCourseAttendanceReportAsync(courseId, filter, deptId);

                var (mime, ext) = ResolveFormat(format);
                byte[] bytes = ext == "xlsx"
                    ? _exportService.GenerateCourseSummaryExcel(report)
                    : _exportService.GenerateCourseSummaryPdf(report);

                await AuditExportAsync("CourseReport", ext, courseId);
                var filename = $"ders-{courseId}-{UniversiteYoklamaAPI.Helpers.TimeHelper.Now:yyyyMMdd}.{ext}";
                return File(bytes, mime, filename);
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid();
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Rapor dÄ±ÅŸa aktarÄ±lÄ±rken hata oluÅŸtu."));
            }
        }

        [HttpGet("Admin/exam-attendance/export")]
        [Authorize(Roles = "Admin,SuperAdmin,AlfaAdmin")]
        public async Task<IActionResult> ExportExamAttendance([FromQuery] int semesterId, [FromQuery] string? format = "pdf")
        {
            try
            {
                var (deptId, facId) = GetScopedIds();
                if (!deptId.HasValue && !facId.HasValue && GetCurrentUserRole() != "SuperAdmin")
                {
                    return Forbid("BÃ¶lÃ¼m/fakÃ¼lte bilgisi olmayan kullanÄ±cÄ± sÄ±nav raporu alamaz.");
                }

                var report = await _reportService.GetExamAttendanceReportAsync(semesterId, deptId, facId);

                var (mime, ext) = ResolveFormat(format);
                var title = $"DÃ¶nem: {semesterId} Â· Toplam: {report.Count} sÄ±nav";
                byte[] bytes = ext == "xlsx"
                    ? _exportService.GenerateExamAttendanceExcel(report, title)
                    : _exportService.GenerateExamAttendancePdf(report, title);

                await AuditExportAsync("ExamAttendance", ext, semesterId);
                var filename = $"sinav-yoklama-d{semesterId}-{UniversiteYoklamaAPI.Helpers.TimeHelper.Now:yyyyMMdd}.{ext}";
                return File(bytes, mime, filename);
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("SÄ±nav raporu dÄ±ÅŸa aktarÄ±lÄ±rken hata oluÅŸtu."));
            }
        }

        #endregion
    }
}
