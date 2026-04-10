using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Services;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ReportsController : ControllerBase
    {
        private readonly IReportService _reportService;

        public ReportsController(IReportService reportService)
        {
            _reportService = reportService;
        }

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
            {
                throw new UnauthorizedAccessException("Kullanıcı kimliği bulunamadı.");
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

        /// <summary>
        /// Tarih aralığı filtresi doğrulaması — maksimum 1 yıl
        /// </summary>
        private BadRequestObjectResult? ValidateDateRange(ReportFilterDto? filter)
        {
            if (filter?.StartDate.HasValue == true && filter?.EndDate.HasValue == true)
            {
                if (filter.EndDate < filter.StartDate)
                    return BadRequest(ApiResponseDto<object>.ErrorResult(
                        "Bitiş tarihi başlangıç tarihinden önce olamaz."));

                if ((filter.EndDate.Value - filter.StartDate.Value).TotalDays > 366)
                    return BadRequest(ApiResponseDto<object>.ErrorResult(
                        "Maksimum 1 yıllık rapor alınabilir."));
            }
            return null;
        }

        // ============================================
        // ÖĞRENCİ RAPORLARI
        // ============================================

        /// <summary>
        /// Öğrencinin bir dersteki detaylı yoklama raporu
        /// </summary>
        [HttpGet("student/{studentId}/course/{courseId}")]
        [Authorize(Roles = "Student,Admin")]
        public async Task<ActionResult<ApiResponseDto<StudentAttendanceReportDto>>> GetStudentCourseReport(
            int studentId, int courseId, [FromQuery] ReportFilterDto? filter = null)
        {
            var dateError = ValidateDateRange(filter);
            if (dateError != null) return dateError;

            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();

                if (userRole == "Student" && currentUserId != studentId)
                    return Forbid();

                // Admin rolü için DepartmentId filtresi ReportService içinde uygulanmalıdır.
                var departmentId = userRole == "Admin" ? GetCurrentUserDepartmentId() : null;

                var report = await _reportService.GetStudentAttendanceReportAsync(studentId, courseId, filter);
                return Ok(ApiResponseDto<StudentAttendanceReportDto>.SuccessResult(report));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<StudentAttendanceReportDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<StudentAttendanceReportDto>.ErrorResult(
                    "Rapor alınırken hata oluştu"));
            }
        }

        /// <summary>
        /// Öğrencinin tüm dersleri raporu
        /// </summary>
        [HttpGet("student/{studentId}/all-courses")]
        [Authorize(Roles = "Student,Admin")]
        public async Task<ActionResult<ApiResponseDto<List<StudentAttendanceReportDto>>>> GetStudentAllCoursesReport(
            int studentId, [FromQuery] ReportFilterDto? filter = null)
        {
            var dateError = ValidateDateRange(filter);
            if (dateError != null) return dateError;

            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();

                if (userRole == "Student" && currentUserId != studentId)
                    return Forbid();
                
                // Admin rolü için DepartmentId filtresi ReportService içinde uygulanmalıdır.
                var departmentId = userRole == "Admin" ? GetCurrentUserDepartmentId() : null;

                var reports = await _reportService.GetStudentAllCoursesReportAsync(studentId, filter, departmentId);
                return Ok(ApiResponseDto<List<StudentAttendanceReportDto>>.SuccessResult(reports));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<StudentAttendanceReportDto>>.ErrorResult(
                    "Raporlar alınırken hata oluştu"));
            }
        }

        /// <summary>
        /// Öğrencinin derslerinin detaylı raporu (risk analizi ile)
        /// </summary>
        [HttpGet("student/{studentId}/courses-detailed")]
        [Authorize(Roles = "Student,Admin")]
        public async Task<ActionResult<ApiResponseDto<List<StudentCourseDetailReportDto>>>> GetStudentCoursesDetailed(
            int studentId, [FromQuery] ReportFilterDto? filter = null)
        {
            var dateError = ValidateDateRange(filter);
            if (dateError != null) return dateError;

            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();

                if (userRole == "Student" && currentUserId != studentId)
                    return Forbid();
                
                // Admin rolü için DepartmentId filtresi ReportService içinde uygulanmalıdır.
                var departmentId = userRole == "Admin" ? GetCurrentUserDepartmentId() : null;

                var reports = await _reportService.GetStudentCoursesDetailedReportAsync(studentId, filter, departmentId);
                return Ok(ApiResponseDto<List<StudentCourseDetailReportDto>>.SuccessResult(reports));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<StudentCourseDetailReportDto>>.ErrorResult(
                    "Detaylı raporlar alınırken hata oluştu"));
            }
        }

        /// <summary>
        /// Öğrencinin bir dersteki tüm oturumları
        /// </summary>
        [HttpGet("student/{studentId}/course/{courseId}/sessions")]
        [Authorize(Roles = "Student,Admin")]
        public async Task<ActionResult<ApiResponseDto<List<StudentSessionDetailDto>>>> GetCourseSessionsForStudent(
            int studentId, int courseId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();

                if (userRole == "Student" && currentUserId != studentId)
                    return Forbid();

                // Admin rolü için DepartmentId filtresi ReportService içinde uygulanmalıdır.
                var departmentId = userRole == "Admin" ? GetCurrentUserDepartmentId() : null;

                var sessions = await _reportService.GetCourseSessionsForStudentAsync(studentId, courseId, departmentId);
                return Ok(ApiResponseDto<List<StudentSessionDetailDto>>.SuccessResult(sessions));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<List<StudentSessionDetailDto>>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<StudentSessionDetailDto>>.ErrorResult(
                    "Oturum detayları alınırken hata oluştu"));
            }
        }

        // ============================================
        // ÖĞRETMEN RAPORLARI
        // ============================================

        /// <summary>
        /// Dersin yoklama raporu
        /// </summary>
        [HttpGet("course/{courseId}")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<CourseAttendanceReportDto>>> GetCourseReport(
            int courseId, [FromQuery] ReportFilterDto? filter = null)
        {
            var dateError = ValidateDateRange(filter);
            if (dateError != null) return dateError;

            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();

                // Admin rolü için DepartmentId filtresi ReportService içinde uygulanmalıdır.
                var departmentId = userRole == "Admin" ? GetCurrentUserDepartmentId() : null;

                var report = await _reportService.GetCourseAttendanceReportAsync(courseId, filter, departmentId);

                if (userRole == "Teacher" && report.TeacherId != currentUserId)
                    return Forbid("Bu dersin raporunu görmeye yetkiniz yok.");

                return Ok(ApiResponseDto<CourseAttendanceReportDto>.SuccessResult(report));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<CourseAttendanceReportDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<CourseAttendanceReportDto>.ErrorResult(
                    "Rapor alınırken hata oluştu"));
            }
        }

        /// <summary>
        /// Öğretmenin tüm dersleri raporu
        /// </summary>
        [HttpGet("teacher/{teacherId}/all-courses")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<CourseAttendanceReportDto>>>> GetTeacherCoursesReport(
            int teacherId, [FromQuery] ReportFilterDto? filter = null)
        {
            var dateError = ValidateDateRange(filter);
            if (dateError != null) return dateError;

            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();

                if (userRole == "Teacher" && currentUserId != teacherId)
                    return Forbid();
                
                // Admin rolü için DepartmentId filtresi ReportService içinde uygulanmalıdır.
                var departmentId = userRole == "Admin" ? GetCurrentUserDepartmentId() : null;

                var reports = await _reportService.GetTeacherCoursesReportAsync(teacherId, filter, departmentId);
                return Ok(ApiResponseDto<List<CourseAttendanceReportDto>>.SuccessResult(reports));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<CourseAttendanceReportDto>>.ErrorResult(
                    "Raporlar alınırken hata oluştu"));
            }
        }

        /// <summary>
        /// Öğretmenin detaylı ders raporları
        /// </summary>
        [HttpGet("teacher/{teacherId}/detailed-courses")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<DetailedCourseReportDto>>>> GetDetailedTeacherCoursesReport(
            int teacherId, [FromQuery] ReportFilterDto? filter = null)
        {
            var dateError = ValidateDateRange(filter);
            if (dateError != null) return dateError;

            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();

                if (userRole == "Teacher" && currentUserId != teacherId)
                    return Forbid();

                // Admin rolü için DepartmentId filtresi ReportService içinde uygulanmalıdır.
                var departmentId = userRole == "Admin" ? GetCurrentUserDepartmentId() : null;
                
                var reports = await _reportService.GetDetailedTeacherCoursesReportAsync(teacherId, filter, departmentId);
                return Ok(ApiResponseDto<List<DetailedCourseReportDto>>.SuccessResult(reports));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<DetailedCourseReportDto>>.ErrorResult(
                    "Detaylı raporlar alınırken hata oluştu"));
            }
        }

        /// <summary>
        /// Öğretmenin risk özeti
        /// </summary>
        [HttpGet("teacher/{teacherId}/risk-summary")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<TeacherRiskSummaryDto>>> GetTeacherRiskSummary(
            int teacherId, [FromQuery] ReportFilterDto? filter = null)
        {
            var dateError = ValidateDateRange(filter);
            if (dateError != null) return dateError;

            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();

                if (userRole == "Teacher" && currentUserId != teacherId)
                    return Forbid();
                
                // Admin rolü için DepartmentId filtresi ReportService içinde uygulanmalıdır.
                var departmentId = userRole == "Admin" ? GetCurrentUserDepartmentId() : null;

                var summary = await _reportService.GetTeacherRiskSummaryAsync(teacherId, filter, departmentId);
                return Ok(ApiResponseDto<TeacherRiskSummaryDto>.SuccessResult(summary));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<TeacherRiskSummaryDto>.ErrorResult(
                    "Risk özeti alınırken hata oluştu"));
            }
        }

        // ============================================
        // YÖNETİCİ (ADMIN) RAPORLARI - BÖLÜM BAZLI GÜNCELLENDİ
        // ============================================

        /// <summary>
        /// Admin genel raporu (Tüm dersleri kapsar)
        /// </summary>
        [HttpGet("Admin/general-report")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<AdminReportDto>>> GetAdminReports(
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate)
        {
            if (startDate.HasValue && endDate.HasValue)
            {
                if (endDate < startDate)
                    return BadRequest(ApiResponseDto<object>.ErrorResult("Bitiş tarihi başlangıç tarihinden önce olamaz."));
                if ((endDate.Value - startDate.Value).TotalDays > 366)
                    return BadRequest(ApiResponseDto<object>.ErrorResult("Maksimum 1 yıllık rapor alınabilir."));
            }

            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return BadRequest(ApiResponseDto<AdminReportDto>.ErrorResult(
                        "Danışman bölüm bilgisi bulunamadı."));
                }

                // Rapor servisini çağır (departmentId parametresi ile)
                var report = await _reportService.GetAdminReportAsync(
                    startDate, 
                    endDate, 
                    departmentId); // Bölüm ID'sini servise ilet

                return Ok(ApiResponseDto<AdminReportDto>.SuccessResult(report));
            }
            catch (Exception ex)
            {
                // _logger'ı kullanmak için Controller'a ILogger'ı dahil etmelisiniz, ancak bu örnekte sadece ActionResult döndürüyorum.
                // _logger.LogError(ex, "Error generating admin report"); 
                return StatusCode(500, ApiResponseDto<AdminReportDto>.ErrorResult(
                    "Rapor oluşturulurken hata oluştu"));
            }
        }

        /// <summary>
        /// Admin dashboard raporu
        /// </summary>
        [HttpGet("Admin/dashboard")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<AdminAttendanceReportDto>>> GetAdminDashboardReport(
            [FromQuery] ReportFilterDto? filter = null)
        {
            var dateError = ValidateDateRange(filter);
            if (dateError != null) return dateError;

            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("Bölüm bilgisi olmayan danışman dashboard raporu alamaz.");
                }

                var report = await _reportService.GetAdminDashboardReportAsync(filter, departmentId);
                return Ok(ApiResponseDto<AdminAttendanceReportDto>.SuccessResult(report));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<AdminAttendanceReportDto>.ErrorResult(
                    "Dashboard raporu alınırken hata oluştu"));
            }
        }

        /// <summary>
        /// Admin detaylı ders raporları
        /// </summary>
        [HttpGet("Admin/detailed-courses")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<List<DetailedCourseReportDto>>>> GetDetailedAdminCoursesReport(
            [FromQuery] ReportFilterDto? filter = null)
        {
            var dateError = ValidateDateRange(filter);
            if (dateError != null) return dateError;

            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("Bölüm bilgisi olmayan danışman detaylı ders raporu alamaz.");
                }

                var reports = await _reportService.GetDetailedAdminCoursesReportAsync(filter, departmentId);
                return Ok(ApiResponseDto<List<DetailedCourseReportDto>>.SuccessResult(reports));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<DetailedCourseReportDto>>.ErrorResult(
                    "Detaylı raporlar alınırken hata oluştu"));
            }
        }

        /// <summary>
        /// Risk altındaki öğrenciler
        /// </summary>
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
                    return Forbid("Bölüm bilgisi olmayan danışman risk altındaki öğrencileri listeleyemez.");
                }

                var students = await _reportService.GetStudentsAtRiskAsync(minAttendancePercentage, departmentId);
                return Ok(ApiResponseDto<List<StudentAtRiskDetailDto>>.SuccessResult(students));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<StudentAtRiskDetailDto>>.ErrorResult(
                    "Risk raporu alınırken hata oluştu"));
            }
        }

        /// <summary>
        /// Admin risk özeti
        /// </summary>
        [HttpGet("Admin/risk-summary")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<TeacherRiskSummaryDto>>> GetAdminRiskSummary(
            [FromQuery] ReportFilterDto? filter = null)
        {
            var dateError = ValidateDateRange(filter);
            if (dateError != null) return dateError;

            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("Bölüm bilgisi olmayan danışman risk özeti alamaz.");
                }

                var summary = await _reportService.GetAdminRiskSummaryAsync(filter, departmentId);
                return Ok(ApiResponseDto<TeacherRiskSummaryDto>.SuccessResult(summary));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<TeacherRiskSummaryDto>.ErrorResult(
                    "Risk özeti alınırken hata oluştu"));
            }
        }

        // ============================================
        // OTURUM DETAYLARI
        // ============================================

        /// <summary>
        /// Oturum temel raporu
        /// </summary>
        [HttpGet("session/{sessionId}")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<SessionReportDto>>> GetSessionReport(int sessionId)
        {
            try
            {
                var userRole = GetCurrentUserRole();
                var departmentId = userRole == "Admin" ? GetCurrentUserDepartmentId() : null;
                var teacherId = userRole == "Teacher" ? GetCurrentUserId() : (int?)null;

                var report = await _reportService.GetSessionReportAsync(sessionId, departmentId, teacherId);
                return Ok(ApiResponseDto<SessionReportDto>.SuccessResult(report));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<SessionReportDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid("Bu oturum raporunu görmeye yetkiniz yok.");
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<SessionReportDto>.ErrorResult(
                    "Oturum raporu alınırken hata oluştu"));
            }
        }

        /// <summary>
        /// Detaylı oturum raporu (öğrenci listesi ile)
        /// </summary>
        [HttpGet("session/{sessionId}/detailed")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<DetailedSessionReportDto>>> GetDetailedSessionReport(int sessionId)
        {
            try
            {
                var userRole = GetCurrentUserRole();
                var departmentId = userRole == "Admin" ? GetCurrentUserDepartmentId() : null;
                var teacherId = userRole == "Teacher" ? GetCurrentUserId() : (int?)null;

                var report = await _reportService.GetDetailedSessionReportAsync(sessionId, departmentId, teacherId);
                return Ok(ApiResponseDto<DetailedSessionReportDto>.SuccessResult(report));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<DetailedSessionReportDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid("Bu detaylı oturum raporunu görmeye yetkiniz yok.");
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<DetailedSessionReportDto>.ErrorResult(
                    "Detaylı oturum raporu alınırken hata oluştu"));
            }
        }

        // ============================================
        // RİSK ANALİZİ
        // ============================================

        /// <summary>
        /// Ders risk analizi
        /// </summary>
        [HttpGet("course/{courseId}/risk-analysis")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<CourseRiskAnalysisDto>>> GetCourseRiskAnalysis(int courseId)
        {
            try
            {
                var userRole = GetCurrentUserRole();
                var departmentId = userRole == "Admin" ? GetCurrentUserDepartmentId() : null;
                var teacherId = userRole == "Teacher" ? GetCurrentUserId() : (int?)null;

                var analysis = await _reportService.GetCourseRiskAnalysisAsync(courseId, departmentId, teacherId);
                return Ok(ApiResponseDto<CourseRiskAnalysisDto>.SuccessResult(analysis));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<CourseRiskAnalysisDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid("Bu dersin risk analizini görmeye yetkiniz yok.");
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<CourseRiskAnalysisDto>.ErrorResult(
                    "Risk analizi alınırken hata oluştu"));
            }
        }

        // ============================================
        // YÖNETİCİ RAPOR SAYFASI ENDPOINTS
        // ============================================

        /// <summary>
        /// Yönetici rapor sayfası için tüm derslerin özet listesi
        /// </summary>
        [HttpGet("Admin/courses-overview")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<List<AdminCourseOverviewDto>>>> GetAdminCoursesOverview()
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("Bölüm bilgisi olmayan danışman ders özetini alamaz.");
                }

                var courses = await _reportService.GetAdminCoursesOverviewAsync(departmentId);
                return Ok(ApiResponseDto<List<AdminCourseOverviewDto>>.SuccessResult(courses));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<AdminCourseOverviewDto>>.ErrorResult(
                    "Ders listesi alınırken hata oluştu"));
            }
        }

        /// <summary>
        /// Belirli bir dersin tüm oturumlarının listesi
        /// </summary>
        [HttpGet("Admin/course/{courseId}/sessions")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<List<CourseSessionSummaryDto>>>> GetCourseSessionsSummary(int courseId)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("Bölüm bilgisi olmayan danışman oturum özetini alamaz.");
                }

                var sessions = await _reportService.GetCourseSessionsSummaryAsync(courseId, departmentId);
                return Ok(ApiResponseDto<List<CourseSessionSummaryDto>>.SuccessResult(sessions));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<List<CourseSessionSummaryDto>>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid("Bu dersin oturum listesini görmeye yetkiniz yok.");
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<CourseSessionSummaryDto>>.ErrorResult(
                    "Oturum listesi alınırken hata oluştu"));
            }
        }

        /// <summary>
        /// Oturum öğrenci yoklama detay listesi
        /// </summary>
        [HttpGet("Admin/session/{sessionId}/attendance-details")]
        [Authorize(Roles = "Admin,Teacher,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<SessionAttendanceReportDto>>> GetSessionAttendanceDetails(int sessionId)
        {
            try
            {
                var userRole = GetCurrentUserRole();
                var departmentId = userRole == "Admin" ? GetCurrentUserDepartmentId() : null;
                var teacherId = userRole == "Teacher" ? GetCurrentUserId() : (int?)null;

                var report = await _reportService.GetSessionAttendanceDetailsAsync(sessionId, departmentId, teacherId);
                
                return Ok(ApiResponseDto<SessionAttendanceReportDto>.SuccessResult(report));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<SessionAttendanceReportDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid("Bu oturumun detaylarını görmeye yetkiniz yok.");
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<SessionAttendanceReportDto>.ErrorResult(
                    "Oturum detayları alınırken hata oluştu."));
            }
        }
        /// <summary>
        /// Dönemdeki sınavların yoklama raporu
        /// </summary>
        [HttpGet("Admin/exam-attendance")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<List<ExamAttendanceReportDto>>>> GetExamAttendanceReport(
            [FromQuery] int semesterId)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("Bölüm bilgisi olmayan danışman sınav yoklama raporunu alamaz.");
                }

                var report = await _reportService.GetExamAttendanceReportAsync(semesterId, departmentId);
                return Ok(ApiResponseDto<List<ExamAttendanceReportDto>>.SuccessResult(report));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<List<ExamAttendanceReportDto>>.ErrorResult(
                    "Sınav yoklama raporu alınırken hata oluştu."));
            }
        }

        // ============================================
        // ÖĞRETİM GÖREVLİSİ RAPOR SAYFASI ENDPOINTS
        // ============================================

        /// <summary>
        /// Öğretim görevlisi rapor sayfası için tüm derslerin özet listesi
        /// </summary>
        [HttpGet("teacher/{teacherId}/courses-overview")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<TeacherCourseOverviewDto>>>> GetTeacherCoursesOverview(int teacherId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();

                // Öğretim görevlisi sadece kendi derslerini görebilir
                if (userRole == "Teacher" && currentUserId != teacherId)
                    return Forbid();

                // Admin rolü için DepartmentId filtresi ReportService içinde uygulanmalıdır.
                var departmentId = userRole == "Admin" ? GetCurrentUserDepartmentId() : null;

                var courses = await _reportService.GetTeacherCoursesOverviewAsync(teacherId, departmentId);
                return Ok(ApiResponseDto<List<TeacherCourseOverviewDto>>.SuccessResult(courses));
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid("Bu öğretmenin derslerini görmeye yetkiniz yok.");
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<TeacherCourseOverviewDto>>.ErrorResult(
                    "Ders listesi alınırken hata oluştu"));
            }
        }

        /// <summary>
        /// Öğretim görevlisinin belirli bir dersinin tüm oturumlarının listesi
        /// </summary>
        [HttpGet("teacher/{teacherId}/course/{courseId}/sessions")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<TeacherSessionSummaryDto>>>> GetTeacherCourseSessionsSummary(
            int teacherId, int courseId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();

                // Öğretim görevlisi sadece kendi derslerini görebilir
                if (userRole == "Teacher" && currentUserId != teacherId)
                    return Forbid();
                
                // Admin rolü için DepartmentId filtresi ReportService içinde uygulanmalıdır.
                var departmentId = userRole == "Admin" ? GetCurrentUserDepartmentId() : null;

                var sessions = await _reportService.GetTeacherCourseSessionsSummaryAsync(teacherId, courseId, departmentId);
                return Ok(ApiResponseDto<List<TeacherSessionSummaryDto>>.SuccessResult(sessions));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<List<TeacherSessionSummaryDto>>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid("Bu dersin oturum listesini görmeye yetkiniz yok.");
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<TeacherSessionSummaryDto>>.ErrorResult(
                    "Oturum listesi alınırken hata oluştu"));
            }
        }
    }
}