// Controllers/ScheduleController.cs
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Services;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging; // ILogger için eklendi

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ScheduleController : ControllerBase
    {
        private readonly IScheduleService _scheduleService;
        private readonly ApplicationDbContext _context; // Admin DepartmentId'yi çekmek için eklendi
        private readonly ILogger<ScheduleController> _logger; // Loglama için eklendi

        public ScheduleController(IScheduleService scheduleService, ApplicationDbContext context, ILogger<ScheduleController> logger)
        {
            _scheduleService = scheduleService;
            _context = context;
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

        /// <summary>
        /// Tarih aralığına göre oturumları genişletilmiş formatta getirir.
        /// </summary>
        [HttpGet("expanded")]
        public async Task<ActionResult<ApiResponseDto<List<ExpandedSessionDto>>>> GetExpandedSchedule(
            [FromQuery] DateTime? startDate, 
            [FromQuery] DateTime? endDate,
            [FromQuery] int? courseId)
        {
            try
            {
                var start = startDate ?? DateTime.Today;
                var end = endDate ?? DateTime.Today.AddDays(7);
                
                var userId = GetCurrentUserId();
                var userRole = User.FindFirstValue(ClaimTypes.Role);
                
                var sessions = await _scheduleService.GetExpandedScheduleAsync(
                    start, 
                    end, 
                    courseId, 
                    userId, 
                    userRole);

                return Ok(ApiResponseDto<List<ExpandedSessionDto>>.SuccessResult(sessions));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching expanded schedule");
                return StatusCode(500, ApiResponseDto<List<ExpandedSessionDto>>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Haftalık programı getirir (Öğrenci, Öğretmen veya Bölüm Danışmanı için)
        /// </summary>
        [HttpGet("weekly")]
        [Authorize]
        public async Task<ActionResult<ApiResponseDto<WeeklyScheduleDto>>> GetWeeklySchedule()
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = User.FindFirstValue(ClaimTypes.Role);
                
                WeeklyScheduleDto schedule = null;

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
                    // Admin için kendi bölümünün DepartmentId'sini al
var admin = await _context.Users
                        .Where(u => u.Id == currentUserId)
                        .Select(u => new { u.DepartmentId })
                        .FirstOrDefaultAsync();

                    if (admin?.DepartmentId != null)
                    {
                        // Bölüm programını getir
                        schedule = await _scheduleService.GetDepartmentWeeklyScheduleAsync(admin.DepartmentId.Value);
                    }
                }

                if (schedule == null)
                {
                    return NotFound(ApiResponseDto<WeeklyScheduleDto>.ErrorResult(
                        "Haftalık program bulunamadı veya yetkiniz yok."));
                }

                return Ok(ApiResponseDto<WeeklyScheduleDto>.SuccessResult(schedule));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching weekly schedule");
                return StatusCode(500, ApiResponseDto<WeeklyScheduleDto>.ErrorResult(
                    "Haftalık program yüklenirken hata oluştu", ex.Message));
            }
        }

        /// <summary>
        /// Yeni bir oturumun (Session Template veya Single Session) çakışma kontrolünü yapar.
        /// </summary>
        [HttpGet("check-conflict")]
        public async Task<ActionResult<ApiResponseDto<bool>>> CheckSessionConflict(
            [FromQuery] int courseId,
            [FromQuery] DateTime date,
            [FromQuery] string startTime,
            [FromQuery] string endTime)
        {
            try
            {
                var start = TimeSpan.Parse(startTime);
                var end = TimeSpan.Parse(endTime);

                var hasConflict = await _scheduleService.CheckSessionConflictAsync(
                    courseId,
                    date,
                    start,
                    end);

                return Ok(ApiResponseDto<bool>.SuccessResult(
                    hasConflict,
                    hasConflict ? "Çakışma bulundu" : "Çakışma yok"));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking session conflict");
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası", ex.Message));
            }
        }
        
        /// <summary>
        /// Belirtilen öğretmenin oturumlarını getirir (genişletilmiş format)
        /// </summary>
        [HttpGet("teacher/{teacherId}/sessions")]
        public async Task<ActionResult<ApiResponseDto<List<ExpandedSessionDto>>>> GetTeacherSessions(
            int teacherId,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate)
        {
            try
            {
                var start = startDate ?? DateTime.Today;
                var end = endDate ?? DateTime.Today.AddDays(7);

                // Öğretmenin derslerini getir (Service katmanında bu derslerin detayları çekilmeli)
                var courses = await _scheduleService.GetTeacherCoursesAsync(teacherId, start, end);

                var expandedSessions = await _scheduleService.GetExpandedScheduleAsync(start, end, courses);

                return Ok(ApiResponseDto<List<ExpandedSessionDto>>.SuccessResult(
                    expandedSessions,
                    "Öğretmen oturumları başarıyla getirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching sessions for teacher {teacherId}");
                return StatusCode(500, ApiResponseDto<List<ExpandedSessionDto>>.ErrorResult(
                    "Sunucu hatası", ex.Message));
            }
        }

        /// <summary>
        /// Belirtilen öğrencinin oturumlarını getirir (genişletilmiş format)
        /// </summary>
        [HttpGet("student/{studentId}/sessions")]
        public async Task<ActionResult<ApiResponseDto<List<ExpandedSessionDto>>>> GetStudentSessions(
            int studentId,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate)
        {
            try
            {
                var start = startDate ?? DateTime.Today;
                var end = endDate ?? DateTime.Today.AddDays(7);

                // Öğrencinin kayıtlı olduğu dersleri getir (Service katmanında bu derslerin detayları çekilmeli)
                var courses = await _scheduleService.GetStudentCoursesAsync(studentId, start, end);

                var expandedSessions = await _scheduleService.GetExpandedScheduleAsync(start, end, courses);

                return Ok(ApiResponseDto<List<ExpandedSessionDto>>.SuccessResult(
                    expandedSessions,
                    "Öğrenci oturumları başarıyla getirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching sessions for student {studentId}");
                return StatusCode(500, ApiResponseDto<List<ExpandedSessionDto>>.ErrorResult(
                    "Sunucu hatası", ex.Message));
            }
        }
    }
}