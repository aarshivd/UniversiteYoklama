using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Policy = "SuperAdminOnly")]
    public class SuperAdminController : ControllerBase
    {
        private readonly ISuperAdminService _superAdminService;
        private readonly ILogger<SuperAdminController> _logger;

        public SuperAdminController(ISuperAdminService superAdminService, ILogger<SuperAdminController> logger)
        {
            _superAdminService = superAdminService;
            _logger = logger;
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

        private int GetCurrentUserFacultyId()
        {
            var facultyIdClaim = User.FindFirstValue("FacultyId");
            if (string.IsNullOrEmpty(facultyIdClaim) || !int.TryParse(facultyIdClaim, out var facultyId))
            {
                throw new UnauthorizedAccessException("Fakülte bilgisi bulunamadı.");
            }
            return facultyId;
        }


        [HttpPost("departments")]
        public async Task<ActionResult<ApiResponseDto<DepartmentDetailDto>>> CreateDepartment([FromBody] SuperAdminCreateDepartmentDto dto)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var facultyId = GetCurrentUserFacultyId();

                var department = await _superAdminService.CreateDepartmentAsync(dto, facultyId, currentUserId);
                return Ok(ApiResponseDto<DepartmentDetailDto>.SuccessResult(department, "Bölüm başarıyla oluşturuldu."));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<DepartmentDetailDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Bölüm oluşturulurken hata oluştu");
                return StatusCode(500, ApiResponseDto<DepartmentDetailDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpGet("departments")]
        public async Task<ActionResult<ApiResponseDto<List<DepartmentDetailDto>>>> GetDepartments()
        {
            try
            {
                var facultyId = GetCurrentUserFacultyId();
                var departments = await _superAdminService.GetFacultyDepartmentsAsync(facultyId);
                return Ok(ApiResponseDto<List<DepartmentDetailDto>>.SuccessResult(departments));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Bölümler listelenirken hata oluştu");
                return StatusCode(500, ApiResponseDto<List<DepartmentDetailDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpGet("departments/{departmentId}")]
        public async Task<ActionResult<ApiResponseDto<DepartmentDetailDto>>> GetDepartmentDetail(int departmentId)
        {
            try
            {
                var facultyId = GetCurrentUserFacultyId();
                var department = await _superAdminService.GetDepartmentDetailAsync(departmentId, facultyId);
                
                if (department == null)
                {
                    return NotFound(ApiResponseDto<DepartmentDetailDto>.ErrorResult("Bölüm bulunamadı veya yetkiniz dışında."));
                }

                return Ok(ApiResponseDto<DepartmentDetailDto>.SuccessResult(department));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Bölüm detayı alınırken hata oluştu");
                return StatusCode(500, ApiResponseDto<DepartmentDetailDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpPut("departments/{departmentId}")]
        public async Task<ActionResult<ApiResponseDto<DepartmentDetailDto>>> UpdateDepartment(int departmentId, [FromBody] SuperAdminUpdateDepartmentDto dto)
        {
            try
            {
                var facultyId = GetCurrentUserFacultyId();
                var department = await _superAdminService.UpdateDepartmentAsync(departmentId, dto, facultyId);
                return Ok(ApiResponseDto<DepartmentDetailDto>.SuccessResult(department, "Bölüm başarıyla güncellendi."));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<DepartmentDetailDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Bölüm güncellenirken hata oluştu");
                return StatusCode(500, ApiResponseDto<DepartmentDetailDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpDelete("departments/{departmentId}")]
        public async Task<ActionResult<ApiResponseDto<bool>>> DeleteDepartment(int departmentId)
        {
            try
            {
                var facultyId = GetCurrentUserFacultyId();
                await _superAdminService.DeleteDepartmentAsync(departmentId, facultyId);
                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Bölüm başarıyla silindi."));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<bool>.ErrorResult("Sunucu hatasi."));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponseDto<bool>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Bölüm silinirken hata oluştu");
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası"));
            }
        }


        [HttpGet("reports/overview")]
        public async Task<ActionResult<ApiResponseDto<FacultyAttendanceOverviewDto>>> GetFacultyOverview()
        {
            try
            {
                var facultyId = GetCurrentUserFacultyId();
                var overview = await _superAdminService.GetFacultyAttendanceOverviewAsync(facultyId);
                return Ok(ApiResponseDto<FacultyAttendanceOverviewDto>.SuccessResult(overview));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<FacultyAttendanceOverviewDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Fakülte özeti alınırken hata oluştu");
                return StatusCode(500, ApiResponseDto<FacultyAttendanceOverviewDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpGet("reports/courses")]
        public async Task<ActionResult<ApiResponseDto<List<FacultyCourseAttendanceDto>>>> GetCoursesAttendance([FromQuery] int? departmentId = null)
        {
            try
            {
                var facultyId = GetCurrentUserFacultyId();
                var courses = await _superAdminService.GetFacultyCourseAttendanceAsync(facultyId, departmentId);
                return Ok(ApiResponseDto<List<FacultyCourseAttendanceDto>>.SuccessResult(courses));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Ders devamsızlık detayları alınırken hata oluştu");
                return StatusCode(500, ApiResponseDto<List<FacultyCourseAttendanceDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpGet("reports/departments/{departmentId}")]
        public async Task<ActionResult<ApiResponseDto<DepartmentAttendanceSummaryDto>>> GetDepartmentAttendance(int departmentId)
        {
            try
            {
                var facultyId = GetCurrentUserFacultyId();
                var summary = await _superAdminService.GetDepartmentAttendanceSummaryAsync(departmentId, facultyId);
                
                if (summary == null)
                {
                    return NotFound(ApiResponseDto<DepartmentAttendanceSummaryDto>.ErrorResult("Bölüm bulunamadı veya yetkiniz dışında."));
                }

                return Ok(ApiResponseDto<DepartmentAttendanceSummaryDto>.SuccessResult(summary));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Bölüm devamsızlık özeti alınırken hata oluştu");
                return StatusCode(500, ApiResponseDto<DepartmentAttendanceSummaryDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpGet("reports/students-at-risk")]
        public async Task<ActionResult<ApiResponseDto<List<FacultyStudentRiskDetailDto>>>> GetStudentsAtRisk([FromQuery] int? departmentId = null)
        {
            try
            {
                var facultyId = GetCurrentUserFacultyId();
                var students = await _superAdminService.GetFacultyStudentsAtRiskAsync(facultyId, departmentId);
                return Ok(ApiResponseDto<List<FacultyStudentRiskDetailDto>>.SuccessResult(students));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Risk altındaki öğrenciler listelenirken hata oluştu");
                return StatusCode(500, ApiResponseDto<List<FacultyStudentRiskDetailDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpGet("reports/complete")]
        public async Task<ActionResult<ApiResponseDto<FacultyCompleteReportDto>>> GetCompleteReport()
        {
            try
            {
                var facultyId = GetCurrentUserFacultyId();
                var report = await _superAdminService.GetFacultyCompleteReportAsync(facultyId);
                return Ok(ApiResponseDto<FacultyCompleteReportDto>.SuccessResult(report));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<FacultyCompleteReportDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Tam kapsamlı rapor alınırken hata oluştu");
                return StatusCode(500, ApiResponseDto<FacultyCompleteReportDto>.ErrorResult("Sunucu hatası"));
            }
        }


        [HttpGet("users")]
        public async Task<ActionResult<ApiResponseDto<List<UserManagementDto>>>> GetFacultyUsers([FromQuery] string? userType = null)
        {
            try
            {
                var facultyId = GetCurrentUserFacultyId();
                var users = await _superAdminService.GetFacultyUsersAsync(facultyId, userType);
                return Ok(ApiResponseDto<List<UserManagementDto>>.SuccessResult(users));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Fakülte kullanıcıları listelenirken hata oluştu");
                return StatusCode(500, ApiResponseDto<List<UserManagementDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpGet("teachers/promotable")]
        public async Task<ActionResult<ApiResponseDto<List<FacultyTeacherDto>>>> GetPromotableTeachers()
        {
            try
            {
                var facultyId = GetCurrentUserFacultyId();
                var teachers = await _superAdminService.GetPromotableTeachersAsync(facultyId);
                return Ok(ApiResponseDto<List<FacultyTeacherDto>>.SuccessResult(teachers));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Terfi edilebilir öğretmenler listelenirken hata oluştu");
                return StatusCode(500, ApiResponseDto<List<FacultyTeacherDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpPost("departments/{departmentId}/assign-advisor")]
        public async Task<ActionResult<ApiResponseDto<RoleChangeResultDto>>> AssignDepartmentAdvisor(int departmentId, [FromBody] int teacherId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var facultyId = GetCurrentUserFacultyId();

                var result = await _superAdminService.AssignDepartmentAdvisorAsync(teacherId, departmentId, currentUserId, facultyId);

                if (!result.Success)
                {
                    return BadRequest(ApiResponseDto<RoleChangeResultDto>.ErrorResult(result.Message ?? "Atama başarısız."));
                }

                return Ok(ApiResponseDto<RoleChangeResultDto>.SuccessResult(result, result.Message ?? "Danışman başarıyla atandı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Danışman atanırken hata oluştu");
                return StatusCode(500, ApiResponseDto<RoleChangeResultDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpPost("admins/{adminId}/remove-advisor")]
        public async Task<ActionResult<ApiResponseDto<RoleChangeResultDto>>> RemoveDepartmentAdvisor(int adminId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var facultyId = GetCurrentUserFacultyId();

                var result = await _superAdminService.RemoveDepartmentAdvisorAsync(adminId, currentUserId, facultyId);

                if (!result.Success)
                {
                    return BadRequest(ApiResponseDto<RoleChangeResultDto>.ErrorResult(result.Message ?? "Kaldırma başarısız."));
                }

                return Ok(ApiResponseDto<RoleChangeResultDto>.SuccessResult(result, result.Message ?? "Danışman başarıyla kaldırıldı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Danışman kaldırılırken hata oluştu");
                return StatusCode(500, ApiResponseDto<RoleChangeResultDto>.ErrorResult("Sunucu hatası"));
            }
        }
    }
}
