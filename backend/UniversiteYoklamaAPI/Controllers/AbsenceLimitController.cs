using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Services;
using System.Security.Claims;

namespace UniversiteYoklamaAPI.Controllers
{
    /// <summary>
    /// ✅ Task 3: Devamsızlık limiti yönetimi ve sorgulama endpoint'leri
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class AbsenceLimitsController : ControllerBase
    {
        private readonly IAbsenceLimitService _absenceLimitService;
        private readonly ILogger<AbsenceLimitsController> _logger;

        public AbsenceLimitsController(
            IAbsenceLimitService absenceLimitService,
            ILogger<AbsenceLimitsController> logger)
        {
            _absenceLimitService = absenceLimitService;
            _logger = logger;
        }

        /// <summary>
        /// Öğrencinin bir dersteki devamsızlık durumunu getirir
        /// </summary>
        [HttpGet("student/{studentId}/course/{courseId}")]
        [Authorize(Roles = "Student,Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<StudentAbsenceLimitDto>>> GetStudentCourseAbsenceLimit(
            int studentId,
            int courseId)
        {
            try
            {
                _ = int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out int currentUserId);
                var userRole = User.FindFirst(ClaimTypes.Role)?.Value;

                // Öğrenciler sadece kendi bilgilerini görebilir
                if (userRole == "Student" && currentUserId != studentId)
                {
                    return StatusCode(403, new ApiResponseDto<StudentAbsenceLimitDto>
                    {
                        Success = false,
                        Message = "Sadece kendi devamsızlık bilgilerinizi görüntüleyebilirsiniz"
                    });
                }

                var result = await _absenceLimitService.GetStudentAbsenceLimitAsync(studentId, courseId);

                return Ok(new ApiResponseDto<StudentAbsenceLimitDto>
                {
                    Success = true,
                    Message = "Devamsızlık bilgisi başarıyla getirildi",
                    Data = result
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Devamsızlık bilgisi getirilirken hata: StudentId={StudentId}, CourseId={CourseId}",
                    studentId, courseId);

                return StatusCode(500, new ApiResponseDto<StudentAbsenceLimitDto>
                {
                    Success = false,
                    Message = "Sunucu hatasi."
                });
            }
        }

        /// <summary>
        /// Öğrencinin tüm derslerindeki devamsızlık durumunu getirir
        /// </summary>
        [HttpGet("student/{studentId}")]
        [Authorize(Roles = "Student,Admin")]
        public async Task<ActionResult<ApiResponseDto<List<StudentAbsenceLimitDto>>>> GetStudentAllAbsenceLimits(int studentId)
        {
            try
            {
                _ = int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out int currentUserId);
                var userRole = User.FindFirst(ClaimTypes.Role)?.Value;

                // Öğrenciler sadece kendi bilgilerini görebilir
                if (userRole == "Student" && currentUserId != studentId)
                {
                    return StatusCode(403, new ApiResponseDto<List<StudentAbsenceLimitDto>>
                    {
                        Success = false,
                        Message = "Sadece kendi devamsızlık bilgilerinizi görüntüleyebilirsiniz"
                    });
                }

                var results = await _absenceLimitService.GetStudentAllAbsenceLimitsAsync(studentId);

                return Ok(new ApiResponseDto<List<StudentAbsenceLimitDto>>
                {
                    Success = true,
                    Message = "Tüm ders devamsızlık bilgileri başarıyla getirildi",
                    Data = results
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Öğrenci devamsızlık bilgileri getirilirken hata: StudentId={StudentId}", studentId);

                return StatusCode(500, new ApiResponseDto<List<StudentAbsenceLimitDto>>
                {
                    Success = false,
                    Message = "Sunucu hatasi."
                });
            }
        }

        /// <summary>
        /// Bir dersteki tüm öğrencilerin devamsızlık durumunu getirir
        /// </summary>
        [HttpGet("course/{courseId}")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<StudentAbsenceLimitDto>>>> GetCourseAbsenceLimits(int courseId)
        {
            try
            {
                var results = await _absenceLimitService.GetCourseAbsenceLimitsAsync(courseId);

                return Ok(new ApiResponseDto<List<StudentAbsenceLimitDto>>
                {
                    Success = true,
                    Message = "Ders devamsızlık bilgileri başarıyla getirildi",
                    Data = results
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Ders devamsızlık bilgileri getirilirken hata: CourseId={CourseId}", courseId);

                return StatusCode(500, new ApiResponseDto<List<StudentAbsenceLimitDto>>
                {
                    Success = false,
                    Message = "Sunucu hatasi."
                });
            }
        }

        /// <summary>
        /// Risk altındaki öğrencileri getirir (opsiyonel departman filtresi ile)
        /// </summary>
        [HttpGet("at-risk")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<List<StudentAbsenceLimitDto>>>> GetAtRiskStudents(
            [FromQuery] int? departmentId = null)
        {
            try
            {
                var results = await _absenceLimitService.GetAtRiskStudentsAsync(departmentId);

                return Ok(new ApiResponseDto<List<StudentAbsenceLimitDto>>
                {
                    Success = true,
                    Message = $"Risk altındaki {results.Count} öğrenci bulundu",
                    Data = results
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Risk altındaki öğrenciler getirilirken hata: DepartmentId={DepartmentId}", departmentId);

                return StatusCode(500, new ApiResponseDto<List<StudentAbsenceLimitDto>>
                {
                    Success = false,
                    Message = "Sunucu hatasi."
                });
            }
        }

        /// <summary>
        /// Öğrencinin kendi devamsızlık bilgilerini getiren kolaylık endpoint'i
        /// </summary>
        [HttpGet("my-absences")]
        [Authorize(Roles = "Student")]
        public async Task<ActionResult<ApiResponseDto<List<StudentAbsenceLimitDto>>>> GetMyAbsenceLimits()
        {
            try
            {
                _ = int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out int currentUserId);
                var results = await _absenceLimitService.GetStudentAllAbsenceLimitsAsync(currentUserId);

                return Ok(new ApiResponseDto<List<StudentAbsenceLimitDto>>
                {
                    Success = true,
                    Message = "Devamsızlık bilgileriniz başarıyla getirildi",
                    Data = results
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Öğrenci devamsızlık bilgileri getirilirken hata");

                return StatusCode(500, new ApiResponseDto<List<StudentAbsenceLimitDto>>
                {
                    Success = false,
                    Message = "Sunucu hatasi."
                });
            }
        }
    }
}