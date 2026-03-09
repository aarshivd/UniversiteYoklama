using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    /// <summary>
    /// AlfaAdmin (Rektör) işlemleri için controller
    /// Üniversite geneli yönetim, raporlama ve fakülte yönetimi
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Policy = "AlfaAdminOnly")]
    public class AlfaAdminController : ControllerBase
    {
        private readonly IAlfaAdminService _alfaAdminService;
        private readonly ILogger<AlfaAdminController> _logger;

        public AlfaAdminController(IAlfaAdminService alfaAdminService, ILogger<AlfaAdminController> logger)
        {
            _alfaAdminService = alfaAdminService;
            _logger = logger;
        }

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId) || userId <= 0)
            {
                _logger.LogWarning("Geçersiz kullanıcı kimliği: UserIdClaim={UserIdClaim}", userIdClaim ?? "null");
                throw new UnauthorizedAccessException("Kullanıcı kimliği bulunamadı.");
            }
            return userId;
        }

        // ============================================
        // ÜNİVERSİTE RAPORLARI
        // ============================================

        /// <summary>
        /// Üniversite genel devamsızlık özetini getirir
        /// </summary>
        [HttpGet("reports/overview")]
        public async Task<ActionResult<ApiResponseDto<UniversityAttendanceOverviewDto>>> GetUniversityOverview()
        {
            try
            {
                var overview = await _alfaAdminService.GetUniversityAttendanceOverviewAsync();
                return Ok(ApiResponseDto<UniversityAttendanceOverviewDto>.SuccessResult(overview));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz erişim denemesi - Üniversite özeti");
                return Unauthorized(ApiResponseDto<UniversityAttendanceOverviewDto>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Üniversite özeti alınırken beklenmeyen hata oluştu");
                return StatusCode(500, ApiResponseDto<UniversityAttendanceOverviewDto>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Tüm fakültelerin devamsızlık özetlerini getirir
        /// </summary>
        [HttpGet("reports/faculties")]
        public async Task<ActionResult<ApiResponseDto<List<FacultyAttendanceSummaryDto>>>> GetAllFacultyAttendance()
        {
            try
            {
                var summaries = await _alfaAdminService.GetAllFacultyAttendanceSummariesAsync();
                return Ok(ApiResponseDto<List<FacultyAttendanceSummaryDto>>.SuccessResult(summaries));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz erişim denemesi - Fakülte devamsızlık özetleri");
                return Unauthorized(ApiResponseDto<List<FacultyAttendanceSummaryDto>>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Fakülte devamsızlık özetleri alınırken beklenmeyen hata oluştu");
                return StatusCode(500, ApiResponseDto<List<FacultyAttendanceSummaryDto>>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Belirli bir fakültenin detaylı devamsızlık raporunu getirir
        /// </summary>
        [HttpGet("reports/faculties/{facultyId}")]
        public async Task<ActionResult<ApiResponseDto<FacultyAttendanceOverviewDto>>> GetFacultyDetailedReport(int facultyId)
        {
            try
            {
                var report = await _alfaAdminService.GetFacultyDetailedReportAsync(facultyId);
                return Ok(ApiResponseDto<FacultyAttendanceOverviewDto>.SuccessResult(report));
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning(ex, "Fakülte detaylı raporu - geçersiz fakülte: FacultyId={FacultyId}", facultyId);
                return NotFound(ApiResponseDto<FacultyAttendanceOverviewDto>.ErrorResult("Fakülte bulunamadı."));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz erişim denemesi - Fakülte raporu: FacultyId={FacultyId}", facultyId);
                return Unauthorized(ApiResponseDto<FacultyAttendanceOverviewDto>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Fakülte detaylı raporu alınırken beklenmeyen hata oluştu: FacultyId={FacultyId}", facultyId);
                return StatusCode(500, ApiResponseDto<FacultyAttendanceOverviewDto>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Üniversite genelinde risk altındaki öğrencileri listeler
        /// </summary>
        [HttpGet("reports/students-at-risk")]
        public async Task<ActionResult<ApiResponseDto<List<StudentRiskDto>>>> GetStudentsAtRisk(
            [FromQuery] int? facultyId = null, [FromQuery] int? departmentId = null)
        {
            try
            {
                var students = await _alfaAdminService.GetUniversityStudentsAtRiskAsync(facultyId, departmentId);
                return Ok(ApiResponseDto<List<StudentRiskDto>>.SuccessResult(students));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz erişim denemesi - Risk altındaki öğrenciler");
                return Unauthorized(ApiResponseDto<List<StudentRiskDto>>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Risk altındaki öğrenciler listelenirken beklenmeyen hata oluştu");
                return StatusCode(500, ApiResponseDto<List<StudentRiskDto>>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Tüm derslerin devamsızlık detaylarını getirir
        /// </summary>
        [HttpGet("reports/courses")]
        public async Task<ActionResult<ApiResponseDto<List<FacultyCourseAttendanceDto>>>> GetAllCoursesAttendance(
            [FromQuery] int? facultyId = null, [FromQuery] int? departmentId = null)
        {
            try
            {
                var courses = await _alfaAdminService.GetAllCoursesAttendanceAsync(facultyId, departmentId);
                return Ok(ApiResponseDto<List<FacultyCourseAttendanceDto>>.SuccessResult(courses));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz erişim denemesi - Ders devamsızlık detayları");
                return Unauthorized(ApiResponseDto<List<FacultyCourseAttendanceDto>>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Ders devamsızlık detayları alınırken beklenmeyen hata oluştu");
                return StatusCode(500, ApiResponseDto<List<FacultyCourseAttendanceDto>>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Sistem istatistiklerini getirir
        /// </summary>
        [HttpGet("statistics")]
        public async Task<ActionResult<ApiResponseDto<SystemStatisticsDto>>> GetSystemStatistics()
        {
            try
            {
                var statistics = await _alfaAdminService.GetSystemStatisticsAsync();
                return Ok(ApiResponseDto<SystemStatisticsDto>.SuccessResult(statistics));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz erişim denemesi - Sistem istatistikleri");
                return Unauthorized(ApiResponseDto<SystemStatisticsDto>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Sistem istatistikleri alınırken beklenmeyen hata oluştu");
                return StatusCode(500, ApiResponseDto<SystemStatisticsDto>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        // ============================================
        // KULLANICI VE ROL YÖNETİMİ
        // ============================================

        /// <summary>
        /// Kullanıcı rol dağılımını getirir
        /// </summary>
        [HttpGet("users/role-distribution")]
        public async Task<ActionResult<ApiResponseDto<UserRoleDistributionDto>>> GetRoleDistribution()
        {
            try
            {
                var distribution = await _alfaAdminService.GetUserRoleDistributionAsync();
                return Ok(ApiResponseDto<UserRoleDistributionDto>.SuccessResult(distribution));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz erişim denemesi - Rol dağılımı");
                return Unauthorized(ApiResponseDto<UserRoleDistributionDto>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Rol dağılımı alınırken beklenmeyen hata oluştu");
                return StatusCode(500, ApiResponseDto<UserRoleDistributionDto>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Tüm SuperAdminleri (Dekanları) listeler
        /// </summary>
        [HttpGet("superadmins")]
        public async Task<ActionResult<ApiResponseDto<List<SuperAdminListDto>>>> GetAllSuperAdmins()
        {
            try
            {
                var superAdmins = await _alfaAdminService.GetAllSuperAdminsAsync();
                return Ok(ApiResponseDto<List<SuperAdminListDto>>.SuccessResult(superAdmins));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz erişim denemesi - SuperAdmin listesi");
                return Unauthorized(ApiResponseDto<List<SuperAdminListDto>>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SuperAdmin listesi alınırken beklenmeyen hata oluştu");
                return StatusCode(500, ApiResponseDto<List<SuperAdminListDto>>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Tüm Adminleri (Bölüm Danışmanları) listeler
        /// </summary>
        [HttpGet("admins")]
        public async Task<ActionResult<ApiResponseDto<List<UserManagementDto>>>> GetAllAdmins([FromQuery] int? facultyId = null)
        {
            try
            {
                var admins = await _alfaAdminService.GetAllAdminsAsync(facultyId);
                return Ok(ApiResponseDto<List<UserManagementDto>>.SuccessResult(admins));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz erişim denemesi - Admin listesi");
                return Unauthorized(ApiResponseDto<List<UserManagementDto>>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Admin listesi alınırken beklenmeyen hata oluştu");
                return StatusCode(500, ApiResponseDto<List<UserManagementDto>>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Tüm Öğretmenleri listeler
        /// </summary>
        [HttpGet("teachers")]
        public async Task<ActionResult<ApiResponseDto<List<UserManagementDto>>>> GetAllTeachers(
            [FromQuery] int? facultyId = null, [FromQuery] int? departmentId = null)
        {
            try
            {
                var teachers = await _alfaAdminService.GetAllTeachersAsync(facultyId, departmentId);
                return Ok(ApiResponseDto<List<UserManagementDto>>.SuccessResult(teachers));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz erişim denemesi - Öğretmen listesi");
                return Unauthorized(ApiResponseDto<List<UserManagementDto>>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Öğretmen listesi alınırken beklenmeyen hata oluştu");
                return StatusCode(500, ApiResponseDto<List<UserManagementDto>>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Dekan atanabilecek Adminleri listeler
        /// </summary>
        [HttpGet("admins/promotable")]
        public async Task<ActionResult<ApiResponseDto<List<UserManagementDto>>>> GetPromotableToSuperAdmin()
        {
            try
            {
                var admins = await _alfaAdminService.GetPromotableToSuperAdminAsync();
                return Ok(ApiResponseDto<List<UserManagementDto>>.SuccessResult(admins));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz erişim denemesi - Terfi edilebilir adminler");
                return Unauthorized(ApiResponseDto<List<UserManagementDto>>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Terfi edilebilir adminler listelenirken beklenmeyen hata oluştu");
                return StatusCode(500, ApiResponseDto<List<UserManagementDto>>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Fakülteye dekan atar (Admin'i SuperAdmin yapar)
        /// </summary>
        [HttpPost("faculties/{facultyId}/assign-dean")]
        public async Task<ActionResult<ApiResponseDto<RoleChangeResultDto>>> AssignFacultyDean(int facultyId, [FromBody] int adminId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var result = await _alfaAdminService.AssignFacultyDeanAsync(adminId, facultyId, currentUserId);

                if (!result.Success)
                {
                    return BadRequest(ApiResponseDto<RoleChangeResultDto>.ErrorResult(result.Message ?? "Atama başarısız."));
                }

                return Ok(ApiResponseDto<RoleChangeResultDto>.SuccessResult(result, result.Message ?? "Dekan başarıyla atandı."));
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning(ex, "Dekan atama - geçersiz argüman: FacultyId={FacultyId}, AdminId={AdminId}", facultyId, adminId);
                return BadRequest(ApiResponseDto<RoleChangeResultDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (InvalidOperationException ex)
            {
                _logger.LogWarning(ex, "Dekan atama - geçersiz işlem: FacultyId={FacultyId}, AdminId={AdminId}", facultyId, adminId);
                return BadRequest(ApiResponseDto<RoleChangeResultDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz dekan atama denemesi: FacultyId={FacultyId}, AdminId={AdminId}", facultyId, adminId);
                return Unauthorized(ApiResponseDto<RoleChangeResultDto>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dekan atanırken beklenmeyen hata oluştu: FacultyId={FacultyId}, AdminId={AdminId}", facultyId, adminId);
                return StatusCode(500, ApiResponseDto<RoleChangeResultDto>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Fakülte dekanını kaldırır (SuperAdmin'i Admin yapar)
        /// </summary>
        [HttpPost("superadmins/{superAdminId}/remove-dean")]
        public async Task<ActionResult<ApiResponseDto<RoleChangeResultDto>>> RemoveFacultyDean(int superAdminId, [FromBody] int targetDepartmentId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var result = await _alfaAdminService.RemoveFacultyDeanAsync(superAdminId, targetDepartmentId, currentUserId);

                if (!result.Success)
                {
                    return BadRequest(ApiResponseDto<RoleChangeResultDto>.ErrorResult(result.Message ?? "Kaldırma başarısız."));
                }

                return Ok(ApiResponseDto<RoleChangeResultDto>.SuccessResult(result, result.Message ?? "Dekan başarıyla kaldırıldı."));
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning(ex, "Dekan kaldırma - geçersiz argüman: SuperAdminId={SuperAdminId}, DepartmentId={DepartmentId}", superAdminId, targetDepartmentId);
                return BadRequest(ApiResponseDto<RoleChangeResultDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (InvalidOperationException ex)
            {
                _logger.LogWarning(ex, "Dekan kaldırma - geçersiz işlem: SuperAdminId={SuperAdminId}, DepartmentId={DepartmentId}", superAdminId, targetDepartmentId);
                return BadRequest(ApiResponseDto<RoleChangeResultDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz dekan kaldırma denemesi: SuperAdminId={SuperAdminId}, DepartmentId={DepartmentId}", superAdminId, targetDepartmentId);
                return Unauthorized(ApiResponseDto<RoleChangeResultDto>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dekan kaldırılırken beklenmeyen hata oluştu: SuperAdminId={SuperAdminId}, DepartmentId={DepartmentId}", superAdminId, targetDepartmentId);
                return StatusCode(500, ApiResponseDto<RoleChangeResultDto>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Dekanı farklı bir fakülteye atar
        /// </summary>
        [HttpPost("superadmins/{superAdminId}/reassign-faculty")]
        public async Task<ActionResult<ApiResponseDto<RoleChangeResultDto>>> ReassignFacultyDean(int superAdminId, [FromBody] int newFacultyId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var result = await _alfaAdminService.ReassignFacultyDeanAsync(superAdminId, newFacultyId, currentUserId);

                if (!result.Success)
                {
                    return BadRequest(ApiResponseDto<RoleChangeResultDto>.ErrorResult(result.Message ?? "Yeniden atama başarısız."));
                }

                return Ok(ApiResponseDto<RoleChangeResultDto>.SuccessResult(result, result.Message ?? "Dekan başarıyla yeniden atandı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dekan yeniden atanırken beklenmeyen hata oluştu: SuperAdminId={SuperAdminId}, NewFacultyId={NewFacultyId}", superAdminId, newFacultyId);
                return StatusCode(500, ApiResponseDto<RoleChangeResultDto>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Dekan atamalarındaki veri tutarsızlıklarını düzeltir
        /// </summary>
        [HttpPost("fix-dean-assignments")]
        public async Task<ActionResult<ApiResponseDto<int>>> FixDeanAssignments()
        {
            try
            {
                var fixedCount = await _alfaAdminService.FixDeanAssignmentsAsync();
                return Ok(ApiResponseDto<int>.SuccessResult(fixedCount, $"{fixedCount} dekan ataması düzeltildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dekan atamaları düzeltilirken beklenmeyen hata oluştu");
                return StatusCode(500, ApiResponseDto<int>.ErrorResult("İşlem sırasında bir hata oluştu."));
            }
        }

        /// <summary>
        /// Öğretmeni Danışman (Admin) yapar
        /// </summary>
        [HttpPost("teachers/{teacherId}/promote-to-admin")]
        public async Task<ActionResult<ApiResponseDto<RoleChangeResultDto>>> PromoteTeacherToAdmin(int teacherId, [FromBody] int departmentId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var result = await _alfaAdminService.PromoteTeacherToAdminAsync(teacherId, departmentId, currentUserId);

                if (!result.Success)
                {
                    return BadRequest(ApiResponseDto<RoleChangeResultDto>.ErrorResult(result.Message ?? "Terfi başarısız."));
                }

                return Ok(ApiResponseDto<RoleChangeResultDto>.SuccessResult(result, result.Message ?? "Öğretmen başarıyla danışman yapıldı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Öğretmen danışman yapılırken hata: TeacherId={TeacherId}, DepartmentId={DepartmentId}", teacherId, departmentId);
                return StatusCode(500, ApiResponseDto<RoleChangeResultDto>.ErrorResult("İşlem sırasında bir hata oluştu."));
            }
        }

        /// <summary>
        /// Danışmanı (Admin) Öğretmene düşürür
        /// </summary>
        [HttpPost("admins/{adminId}/demote-to-teacher")]
        public async Task<ActionResult<ApiResponseDto<RoleChangeResultDto>>> DemoteAdminToTeacher(int adminId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var result = await _alfaAdminService.DemoteAdminToTeacherAsync(adminId, currentUserId);

                if (!result.Success)
                {
                    return BadRequest(ApiResponseDto<RoleChangeResultDto>.ErrorResult(result.Message ?? "Tenzil başarısız."));
                }

                return Ok(ApiResponseDto<RoleChangeResultDto>.SuccessResult(result, result.Message ?? "Danışman başarıyla öğretmene düşürüldü."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Danışman öğretmene düşürülürken hata: AdminId={AdminId}", adminId);
                return StatusCode(500, ApiResponseDto<RoleChangeResultDto>.ErrorResult("İşlem sırasında bir hata oluştu."));
            }
        }

        /// <summary>
        /// Kullanıcıları duruma göre filtreler
        /// </summary>
        [HttpGet("users")]
        public async Task<ActionResult<ApiResponseDto<List<UserManagementDto>>>> GetUsersByStatus(
            [FromQuery] bool? isActive = null,
            [FromQuery] bool? isEmailVerified = null,
            [FromQuery] string? userType = null)
        {
            try
            {
                var users = await _alfaAdminService.GetUsersByStatusAsync(isActive, isEmailVerified, userType);
                return Ok(ApiResponseDto<List<UserManagementDto>>.SuccessResult(users));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz erişim denemesi - Kullanıcı listesi");
                return Unauthorized(ApiResponseDto<List<UserManagementDto>>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Kullanıcılar listelenirken beklenmeyen hata oluştu");
                return StatusCode(500, ApiResponseDto<List<UserManagementDto>>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        // ============================================
        // FAKÜLTE YÖNETİMİ
        // ============================================

        /// <summary>
        /// Tüm fakülteleri listeler
        /// </summary>
        [HttpGet("faculties")]
        public async Task<ActionResult<ApiResponseDto<List<FacultyDetailDto>>>> GetAllFaculties()
        {
            try
            {
                var faculties = await _alfaAdminService.GetAllFacultiesAsync();
                return Ok(ApiResponseDto<List<FacultyDetailDto>>.SuccessResult(faculties));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz erişim denemesi - Fakülte listesi");
                return Unauthorized(ApiResponseDto<List<FacultyDetailDto>>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Fakülteler listelenirken beklenmeyen hata oluştu");
                return StatusCode(500, ApiResponseDto<List<FacultyDetailDto>>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Fakülte detaylarını getirir
        /// </summary>
        [HttpGet("faculties/{facultyId}")]
        public async Task<ActionResult<ApiResponseDto<FacultyDetailDto>>> GetFacultyDetail(int facultyId)
        {
            try
            {
                var faculty = await _alfaAdminService.GetFacultyDetailAsync(facultyId);
                if (faculty == null)
                {
                    return NotFound(ApiResponseDto<FacultyDetailDto>.ErrorResult("Fakülte bulunamadı."));
                }
                return Ok(ApiResponseDto<FacultyDetailDto>.SuccessResult(faculty));
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning(ex, "Fakülte detayı - geçersiz fakülte: FacultyId={FacultyId}", facultyId);
                return NotFound(ApiResponseDto<FacultyDetailDto>.ErrorResult("Fakülte bulunamadı."));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz erişim denemesi - Fakülte detayı: FacultyId={FacultyId}", facultyId);
                return Unauthorized(ApiResponseDto<FacultyDetailDto>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Fakülte detayı alınırken beklenmeyen hata oluştu: FacultyId={FacultyId}", facultyId);
                return StatusCode(500, ApiResponseDto<FacultyDetailDto>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Yeni fakülte oluşturur
        /// </summary>
        [HttpPost("faculties")]
        public async Task<ActionResult<ApiResponseDto<FacultyDetailDto>>> CreateFaculty([FromBody] CreateFacultyDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = string.Join(", ", ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage));
                return BadRequest(ApiResponseDto<FacultyDetailDto>.ErrorResult($"Geçersiz veri: {errors}"));
            }

            try
            {
                var currentUserId = GetCurrentUserId();
                var faculty = await _alfaAdminService.CreateFacultyAsync(dto, currentUserId);
                return Ok(ApiResponseDto<FacultyDetailDto>.SuccessResult(faculty, "Fakülte başarıyla oluşturuldu."));
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning(ex, "Fakülte oluşturma - geçersiz argüman: FacultyName={FacultyName}", dto.Name);
                return BadRequest(ApiResponseDto<FacultyDetailDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (InvalidOperationException ex)
            {
                _logger.LogWarning(ex, "Fakülte oluşturma - geçersiz işlem: FacultyName={FacultyName}", dto.Name);
                return BadRequest(ApiResponseDto<FacultyDetailDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz fakülte oluşturma denemesi");
                return Unauthorized(ApiResponseDto<FacultyDetailDto>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Fakülte oluşturulurken beklenmeyen hata oluştu: FacultyName={FacultyName}", dto.Name);
                return StatusCode(500, ApiResponseDto<FacultyDetailDto>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Fakülte bilgilerini günceller
        /// </summary>
        [HttpPut("faculties/{facultyId}")]
        public async Task<ActionResult<ApiResponseDto<FacultyDetailDto>>> UpdateFaculty(int facultyId, [FromBody] UpdateFacultyDto dto)
        {
            if (!ModelState.IsValid)
            {
                var errors = string.Join(", ", ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage));
                return BadRequest(ApiResponseDto<FacultyDetailDto>.ErrorResult($"Geçersiz veri: {errors}"));
            }

            try
            {
                var faculty = await _alfaAdminService.UpdateFacultyAsync(facultyId, dto);
                return Ok(ApiResponseDto<FacultyDetailDto>.SuccessResult(faculty, "Fakülte başarıyla güncellendi."));
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning(ex, "Fakülte güncelleme - geçersiz argüman: FacultyId={FacultyId}", facultyId);
                return BadRequest(ApiResponseDto<FacultyDetailDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (InvalidOperationException ex)
            {
                _logger.LogWarning(ex, "Fakülte güncelleme - geçersiz işlem: FacultyId={FacultyId}", facultyId);
                return BadRequest(ApiResponseDto<FacultyDetailDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Fakülte güncellenirken beklenmeyen hata oluştu: FacultyId={FacultyId}", facultyId);
                return StatusCode(500, ApiResponseDto<FacultyDetailDto>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }

        /// <summary>
        /// Fakülteyi siler (soft delete)
        /// </summary>
        [HttpDelete("faculties/{facultyId}")]
        public async Task<ActionResult<ApiResponseDto<bool>>> DeleteFaculty(int facultyId)
        {
            try
            {
                await _alfaAdminService.DeleteFacultyAsync(facultyId);
                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Fakülte başarıyla silindi."));
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning(ex, "Fakülte silme - geçersiz argüman: FacultyId={FacultyId}", facultyId);
                return BadRequest(ApiResponseDto<bool>.ErrorResult("Sunucu hatasi."));
            }
            catch (InvalidOperationException ex)
            {
                _logger.LogWarning(ex, "Fakülte silme - geçersiz işlem: FacultyId={FacultyId}", facultyId);
                return BadRequest(ApiResponseDto<bool>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "Yetkisiz fakülte silme denemesi: FacultyId={FacultyId}", facultyId);
                return Unauthorized(ApiResponseDto<bool>.ErrorResult("Yetkisiz erişim."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Fakülte silinirken beklenmeyen hata oluştu: FacultyId={FacultyId}", facultyId);
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("İşlem sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz."));
            }
        }
    }
}