using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ScheduleController : ControllerBase
    {
        private readonly IScheduleService _scheduleService;
        private readonly ISchedulePlannerService _schedulePlannerService;
        private readonly ApplicationDbContext _context;
        private readonly ILogger<ScheduleController> _logger;
        private readonly ISystemTimeService _timeService;

        public ScheduleController(
            IScheduleService scheduleService,
            ISchedulePlannerService schedulePlannerService,
            ApplicationDbContext context,
            ILogger<ScheduleController> logger,
            ISystemTimeService timeService)
        {
            _scheduleService = scheduleService;
            _schedulePlannerService = schedulePlannerService;
            _context = context;
            _logger = logger;
            _timeService = timeService;
        }

        #region Helper Methods

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                throw new UnauthorizedAccessException("Geçerli kullanıcı kimliği bulunamadı.");
            }
            return userId;
        }

        private string GetCurrentUserRole()
        {
            return User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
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

        #endregion

        #region Genişletilmiş Oturum Listesi

        /// <summary>
        /// Tarih aralığına göre oturumları genişletilmiş formatta getirir
        /// Rol bazlı filtreleme uygulanır
        /// </summary>
        [HttpGet("expanded")]
        public async Task<ActionResult<ApiResponseDto<List<ExpandedSessionDto>>>> GetExpandedSchedule(
            [FromQuery] DateTime? startDate, 
            [FromQuery] DateTime? endDate,
            [FromQuery] int? courseId)
        {
            try
            {
                var turkeyNow = _timeService.GetNow();
                var start = startDate ?? turkeyNow.Date;
                var end = endDate ?? turkeyNow.Date.AddDays(7);

                var userId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();
                
                var sessions = await _scheduleService.GetExpandedScheduleAsync(
                    start, end, courseId, userId, userRole, departmentId);

                return Ok(ApiResponseDto<List<ExpandedSessionDto>>.SuccessResult(sessions));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching expanded schedule");
                return StatusCode(500, ApiResponseDto<List<ExpandedSessionDto>>.ErrorResult(
                    "Program yüklenirken hata oluştu.", ex.Message));
            }
        }

        #endregion

        #region Haftalık Program

        /// <summary>
        /// Haftalık programı getirir (Öğrenci, Öğretmen veya Admin için)
        /// </summary>
        [HttpGet("weekly")]
        public async Task<ActionResult<ApiResponseDto<WeeklyScheduleDto>>> GetWeeklySchedule()
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                
                WeeklyScheduleDto? schedule = null;

                if (userRole == "Student")
                {
                    schedule = await _scheduleService.GetStudentWeeklyScheduleAsync(currentUserId);
                }
                else if (userRole == "Teacher")
                {
                    schedule = await _scheduleService.GetTeacherWeeklyScheduleAsync(currentUserId);
                }
                else if (userRole == "Admin")
                {
                    var departmentId = GetCurrentUserDepartmentId();
                    if (departmentId.HasValue)
                    {
                        schedule = await _scheduleService.GetDepartmentWeeklyScheduleAsync(departmentId.Value);
                    }
                    else
                    {
                        return BadRequest(ApiResponseDto<WeeklyScheduleDto>.ErrorResult(
                            "Admin kullanıcısının bölüm bilgisi bulunamadı."));
                    }
                }

                if (schedule == null)
                {
                    return NotFound(ApiResponseDto<WeeklyScheduleDto>.ErrorResult(
                        "Haftalık program bulunamadı."));
                }

                return Ok(ApiResponseDto<WeeklyScheduleDto>.SuccessResult(schedule));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching weekly schedule");
                return StatusCode(500, ApiResponseDto<WeeklyScheduleDto>.ErrorResult(
                    "Haftalık program yüklenirken hata oluştu.", ex.Message));
            }
        }

        #endregion

        #region Öğretmen Oturumları

        /// <summary>
        /// Belirtilen öğretmenin oturumlarını getirir
        /// Yetkilendirme: Sadece kendi oturumları veya Admin (aynı bölüm)
        /// </summary>
        [HttpGet("teacher/{teacherId}/sessions")]
        [Authorize(Roles = "Teacher,Admin")]
        public async Task<ActionResult<ApiResponseDto<List<ExpandedSessionDto>>>> GetTeacherSessions(
            int teacherId,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                // Yetkilendirme kontrolü
                if (userRole == "Teacher" && currentUserId != teacherId)
                {
                    return Forbid("Sadece kendi oturumlarınızı görüntüleyebilirsiniz.");
                }

                if (userRole == "Admin")
                {
                    // Admin sadece kendi bölümündeki öğretmenlerin oturumlarını görebilir
                    var teacher = await _context.Users
                        .FirstOrDefaultAsync(u => u.Id == teacherId && u.UserType == "Teacher");

                    if (teacher == null)
                    {
                        return NotFound(ApiResponseDto<List<ExpandedSessionDto>>.ErrorResult(
                            "Öğretmen bulunamadı."));
                    }

                    if (departmentId.HasValue && teacher.DepartmentId != departmentId.Value)
                    {
                        return Forbid("Bu öğretmenin oturumlarını görüntüleme yetkiniz yok.");
                    }
                }

                var turkeyToday = _timeService.GetNow().Date;
                var start = startDate ?? turkeyToday;
                var end = endDate ?? turkeyToday.AddDays(7);

                var courses = await _scheduleService.GetTeacherCoursesAsync(teacherId, start, end);
                var expandedSessions = await _scheduleService.GetExpandedScheduleAsync(start, end, courses);

                return Ok(ApiResponseDto<List<ExpandedSessionDto>>.SuccessResult(
                    expandedSessions, "Öğretmen oturumları başarıyla getirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching sessions for teacher {teacherId}");
                return StatusCode(500, ApiResponseDto<List<ExpandedSessionDto>>.ErrorResult(
                    "Öğretmen oturumları yüklenirken hata oluştu.", ex.Message));
            }
        }

        #endregion

        #region Öğrenci Oturumları

        /// <summary>
        /// Belirtilen öğrencinin oturumlarını getirir
        /// Yetkilendirme: Sadece kendi oturumları veya Admin (aynı bölüm)
        /// </summary>
        [HttpGet("student/{studentId}/sessions")]
        [Authorize(Roles = "Student,Admin")]
        public async Task<ActionResult<ApiResponseDto<List<ExpandedSessionDto>>>> GetStudentSessions(
            int studentId,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                // Yetkilendirme kontrolü
                if (userRole == "Student" && currentUserId != studentId)
                {
                    return Forbid("Sadece kendi oturumlarınızı görüntüleyebilirsiniz.");
                }

                if (userRole == "Admin")
                {
                    // Admin sadece kendi bölümündeki öğrencilerin oturumlarını görebilir
                    var student = await _context.Users
                        .FirstOrDefaultAsync(u => u.Id == studentId && u.UserType == "Student");

                    if (student == null)
                    {
                        return NotFound(ApiResponseDto<List<ExpandedSessionDto>>.ErrorResult(
                            "Öğrenci bulunamadı."));
                    }

                    if (departmentId.HasValue && student.DepartmentId != departmentId.Value)
                    {
                        return Forbid("Bu öğrencinin oturumlarını görüntüleme yetkiniz yok.");
                    }
                }

                var turkeyToday = _timeService.GetNow().Date;
                var start = startDate ?? turkeyToday;
                var end = endDate ?? turkeyToday.AddDays(7);

                var courses = await _scheduleService.GetStudentCoursesAsync(studentId, start, end);
                var expandedSessions = await _scheduleService.GetExpandedScheduleAsync(start, end, courses);

                return Ok(ApiResponseDto<List<ExpandedSessionDto>>.SuccessResult(
                    expandedSessions, "Öğrenci oturumları başarıyla getirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching sessions for student {studentId}");
                return StatusCode(500, ApiResponseDto<List<ExpandedSessionDto>>.ErrorResult(
                    "Öğrenci oturumları yüklenirken hata oluştu.", ex.Message));
            }
        }

        #endregion

        #region Çakışma Kontrolleri

        /// <summary>
        /// Oturum çakışma kontrolü yapar
        /// </summary>
        [HttpGet("check-conflict")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<ConflictCheckResult>>> CheckSessionConflict(
            [FromQuery] int courseId,
            [FromQuery] int teacherId,
            [FromQuery] int classroomId,
            [FromQuery] int dayOfWeek,
            [FromQuery] string startTime,
            [FromQuery] string endTime)
        {
            try
            {
                if (!TimeSpan.TryParse(startTime, out var start) || 
                    !TimeSpan.TryParse(endTime, out var end))
                {
                    return BadRequest(ApiResponseDto<ConflictCheckResult>.ErrorResult(
                        "Geçersiz saat formatı. HH:mm formatında gönderiniz."));
                }

                var result = await _scheduleService.CheckSessionTemplateConflictAsync(
                    courseId, teacherId, classroomId, dayOfWeek, start, end);

                return Ok(ApiResponseDto<ConflictCheckResult>.SuccessResult(
                    result, result.HasConflict ? "Çakışma bulundu." : "Çakışma yok."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking session conflict");
                return StatusCode(500, ApiResponseDto<ConflictCheckResult>.ErrorResult(
                    "Çakışma kontrolü yapılırken hata oluştu.", ex.Message));
            }
        }

        /// <summary>
        /// Tek seferlik oturum için çakışma kontrolü yapar
        /// </summary>
        [HttpGet("check-single-session-conflict")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<ConflictCheckResult>>> CheckSingleSessionConflict(
            [FromQuery] int courseId,
            [FromQuery] int teacherId,
            [FromQuery] int classroomId,
            [FromQuery] DateTime startDateTime,
            [FromQuery] DateTime endDateTime,
            [FromQuery] int? excludeTemplateId = null,
            [FromQuery] int? excludeSingleSessionId = null)
        {
            try
            {
                var startUtc = _timeService.ToUtcTime(startDateTime);
                var endUtc = _timeService.ToUtcTime(endDateTime);
                var result = await _scheduleService.CheckSingleSessionConflictAsync(
                    courseId, teacherId, classroomId, startUtc, endUtc,
                    excludeSingleSessionId, excludeTemplateId);

                return Ok(ApiResponseDto<ConflictCheckResult>.SuccessResult(
                    result, result.HasConflict ? "Çakışma bulundu." : "Çakışma yok."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking single session conflict");
                return StatusCode(500, ApiResponseDto<ConflictCheckResult>.ErrorResult(
                    "Çakışma kontrolü yapılırken hata oluştu.", ex.Message));
            }
        }

        #endregion

        #region Program Planlama (Batch İşlemler)

        /// <summary>
        /// Taslak ders programını toplu doğrular (çakışma kontrolü)
        /// Tüm taslak dersler/oturumlar arasında ve DB'deki mevcut kayıtlarla çakışma arar
        /// </summary>
        [HttpPost("validate-batch")]
        [Authorize(Policy = "AdminOrAbove")]
        public async Task<ActionResult<ApiResponseDto<BatchValidationResultDto>>> ValidateBatch(
            [FromBody] BatchValidationRequestDto request)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                var result = await _schedulePlannerService.ValidateBatchAsync(request, departmentId);

                var message = result.IsValid
                    ? "Doğrulama başarılı, çakışma bulunamadı."
                    : $"{result.ConflictCount} çakışma bulundu.";

                return Ok(ApiResponseDto<BatchValidationResultDto>.SuccessResult(result, message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Toplu doğrulama sırasında hata oluştu");
                return StatusCode(500, ApiResponseDto<BatchValidationResultDto>.ErrorResult(
                    "Doğrulama yapılırken hata oluştu.", ex.Message));
            }
        }

        /// <summary>
        /// Taslak ders programını toplu uygular (DB'ye kayıt)
        /// Önce doğrulama yapar, hata varsa reddeder
        /// </summary>
        [HttpPost("apply-batch")]
        [Authorize(Policy = "AdminOrAbove")]
        public async Task<ActionResult<ApiResponseDto<BatchApplyResultDto>>> ApplyBatch(
            [FromBody] BatchValidationRequestDto request)
        {
            try
            {
                var userId = GetCurrentUserId();
                var departmentId = GetCurrentUserDepartmentId();
                var result = await _schedulePlannerService.ApplyBatchAsync(request, userId, departmentId);

                if (!result.Success)
                {
                    return BadRequest(ApiResponseDto<BatchApplyResultDto>.ErrorResult(
                        result.ErrorMessage ?? "Program uygulanırken hata oluştu."));
                }

                return Ok(ApiResponseDto<BatchApplyResultDto>.SuccessResult(
                    result,
                    $"{result.CoursesCreated} ders ve {result.SessionsCreated} oturum başarıyla oluşturuldu."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Toplu uygulama sırasında hata oluştu");
                return StatusCode(500, ApiResponseDto<BatchApplyResultDto>.ErrorResult(
                    "Program uygulanırken hata oluştu.", ex.Message));
            }
        }

        #endregion

        #region Ders Bazlı Oturumlar

        /// <summary>
        /// Belirtilen dersin oturumlarını getirir
        /// </summary>
        [HttpGet("course/{courseId}/sessions")]
        public async Task<ActionResult<ApiResponseDto<List<ExpandedSessionDto>>>> GetCourseSessions(
            int courseId,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = GetCurrentUserRole();
                var departmentId = GetCurrentUserDepartmentId();

                // Ders kontrolü
                var course = await _context.Courses
                    .Include(c => c.Teacher)
                    .Include(c => c.StudentCourses)
                    .FirstOrDefaultAsync(c => c.Id == courseId && c.IsActive);

                if (course == null)
                {
                    return NotFound(ApiResponseDto<List<ExpandedSessionDto>>.ErrorResult(
                        "Ders bulunamadı."));
                }

                // Yetkilendirme
                if (userRole == "Student")
                {
                    var isEnrolled = course.StudentCourses.Any(sc => 
                        sc.StudentId == currentUserId && sc.IsActive);
                    if (!isEnrolled)
                    {
                        return Forbid("Bu dersin oturumlarını görüntüleme yetkiniz yok.");
                    }
                }
                else if (userRole == "Teacher")
                {
                    if (course.TeacherId != currentUserId)
                    {
                        return Forbid("Bu dersin oturumlarını görüntüleme yetkiniz yok.");
                    }
                }
                else if (userRole == "Admin")
                {
                    if (departmentId.HasValue && course.DepartmentId != departmentId.Value)
                    {
                        return Forbid("Bu dersin oturumlarını görüntüleme yetkiniz yok.");
                    }
                }

                var turkeyToday = _timeService.GetNow().Date;
                var start = startDate ?? turkeyToday;
                var end = endDate ?? turkeyToday.AddDays(30);

                var sessions = await _scheduleService.GetExpandedScheduleAsync(
                    start, end, courseId, currentUserId, userRole, departmentId);

                return Ok(ApiResponseDto<List<ExpandedSessionDto>>.SuccessResult(sessions));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching sessions for course {courseId}");
                return StatusCode(500, ApiResponseDto<List<ExpandedSessionDto>>.ErrorResult(
                    "Ders oturumları yüklenirken hata oluştu.", ex.Message));
            }
        }

        #endregion
    }
}