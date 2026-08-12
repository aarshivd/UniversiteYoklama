using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ExcusesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<ExcusesController> _logger;
        private readonly IAuditLogService _auditLogService;
        private readonly ISystemTimeService _timeService;
        private readonly INotificationService _notificationService;

        private const int EXCUSE_DEADLINE_DAYS = 7;

        public ExcusesController(ApplicationDbContext context, ILogger<ExcusesController> logger, IAuditLogService auditLogService, ISystemTimeService timeService, INotificationService notificationService)
        {
            _context = context;
            _logger = logger;
            _auditLogService = auditLogService;
            _timeService = timeService;
            _notificationService = notificationService;
        }

        #region Helper Methods

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                throw new UnauthorizedAccessException("GeÃ§erli kullanÄ±cÄ± kimliÄŸi bulunamadÄ±.");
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

        private DateTime GetExcuseDeadline(DateTime sessionEndTime)
        {
            return sessionEndTime.AddDays(EXCUSE_DEADLINE_DAYS);
        }

        private bool IsExcuseExpired(DateTime sessionEndTime)
        {
            return UniversiteYoklamaAPI.Helpers.TimeHelper.Now > GetExcuseDeadline(sessionEndTime);
        }

        private int GetRemainingDays(DateTime sessionEndTime)
        {
            var deadline = GetExcuseDeadline(sessionEndTime);
            var remaining = (deadline - UniversiteYoklamaAPI.Helpers.TimeHelper.Now).Days;
            return Math.Max(0, remaining);
        }

        private async Task NotifyExcuseSubmittedAsync(int excuseId, int studentId, int? teacherId, int? departmentId, string courseCode)
        {
            try
            {
                var student = await _context.Users
                    .Where(u => u.Id == studentId)
                    .Select(u => new { u.FirstName, u.LastName })
                    .FirstOrDefaultAsync();
                var studentName = student != null ? $"{student.FirstName} {student.LastName}" : "Ã–ÄŸrenci";

                if (teacherId.HasValue)
                {
                    await _notificationService.CreateCategorizedAsync(
                        teacherId.Value,
                        NotificationCategory.Excuse,
                        "ExcuseSubmitted",
                        "Yeni mazeret talebi",
                        $"{studentName} ({courseCode}) mazeret gÃ¶nderdi.",
                        "notifications.body.excuseSubmittedByStudent",
                        new { studentName, courseCode },
                        "/teacher/excuse-approvals");
                }

                if (departmentId.HasValue)
                {
                    var adminIds = await _context.Users
                        .Where(u => u.DepartmentId == departmentId.Value && u.UserType == "Admin" && u.IsActive)
                        .Select(u => u.Id)
                        .ToListAsync();
                    if (adminIds.Count > 0)
                    {
                        await _notificationService.CreateBulkAsync(
                            adminIds,
                            NotificationCategory.Excuse,
                            "ExcuseSubmitted",
                            "Yeni mazeret talebi",
                            $"{courseCode} dersi iÃ§in yeni mazeret beklemede.",
                            "notifications.body.excuseSubmittedForAdmin",
                            new { courseCode },
                            "/admin/excuses");
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send excuse submitted notification for excuse {ExcuseId}", excuseId);
            }
        }

        private async Task NotifyExcuseDecisionAsync(int studentId, bool approved, string courseCode, string? sessionDateInfo, string? adminResponse)
        {
            try
            {
                if (approved)
                {
                    var msg = string.IsNullOrEmpty(sessionDateInfo)
                        ? $"{courseCode} iÃ§in mazeretiniz onaylandÄ±."
                        : $"{courseCode} ({sessionDateInfo}) iÃ§in mazeretiniz onaylandÄ±.";
                    await _notificationService.CreateCategorizedAsync(
                        studentId,
                        NotificationCategory.Excuse,
                        "ExcuseApproved",
                        "Mazeretiniz onaylandÄ±",
                        msg,
                        "notifications.body.excuseApproved",
                        new { courseCode, sessionDateInfo = sessionDateInfo ?? string.Empty },
                        "/student/excuses");
                }
                else
                {
                    var reason = string.IsNullOrWhiteSpace(adminResponse) ? "Belirtilmedi" : adminResponse;
                    await _notificationService.CreateCategorizedAsync(
                        studentId,
                        NotificationCategory.Excuse,
                        "ExcuseRejected",
                        "Mazeretiniz reddedildi",
                        $"{courseCode} iÃ§in mazeretiniz reddedildi. Sebep: {reason}",
                        "notifications.body.excuseRejected",
                        new { courseCode, reason },
                        "/student/excuses");
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send excuse decision notification to student {StudentId}", studentId);
            }
        }

        #endregion

        #region Student Endpoints

        [HttpGet("excusable-sessions")]
        [Authorize(Roles = "Student")]
        public async Task<ActionResult<ApiResponseDto<List<ExcusableAttendanceDto>>>> GetExcusableAttendanceSessions()
        {
            try
            {
                var studentId = GetCurrentUserId();
                var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

                var oldestVisibleDate = now.AddDays(-30);
                
                var studentCourseIds = await _context.StudentCourses
                    .Where(sc => sc.StudentId == studentId && sc.IsActive)
                    .Select(sc => sc.CourseId)
                    .ToListAsync();

                var finishedSessions = await _context.AttendanceSessions
                    .Include(s => s.Course)
                        .ThenInclude(c => c!.Teacher)
                    .Include(s => s.Classroom)
                    .Where(s => studentCourseIds.Contains(s.CourseId) &&
                               s.EndTime < now &&
                               s.EndTime >= oldestVisibleDate)
                    .ToListAsync();

                if (!finishedSessions.Any())
                {
                    return Ok(ApiResponseDto<List<ExcusableAttendanceDto>>.SuccessResult(
                        new List<ExcusableAttendanceDto>(),
                        "Mazeret bildirilebilir oturum bulunmuyor."));
                }

                var sessionIds = finishedSessions.Select(s => s.Id).ToList();
                
                var existingAttendanceRecords = await _context.AttendanceRecords
                    .Where(ar => sessionIds.Contains(ar.SessionId) && ar.StudentId == studentId)
                    .ToDictionaryAsync(ar => ar.SessionId, ar => ar);

                var existingRecordIds = existingAttendanceRecords.Values.Select(ar => ar.Id).ToList();
                
                var existingExcuses = await _context.Excuses
                    .Where(e => existingRecordIds.Contains(e.AttendanceRecordId))
                    .ToDictionaryAsync(e => e.AttendanceRecordId, e => e);

                var newAttendanceRecords = new List<AttendanceRecord>();
                var sessionsNeedingRecords = new List<AttendanceSession>();

                foreach (var session in finishedSessions)
                {
                    if (!existingAttendanceRecords.ContainsKey(session.Id))
                    {
                        var newRecord = new AttendanceRecord
                        {
                            SessionId = session.Id,
                            StudentId = studentId,
                            Timestamp = session.EndTime,
                            IsPresent = false,
                            LocationLatitude = null,
                            LocationLongitude = null,
                            DistanceFromClassroom = null,
                            IsLocationValid = false,
                            IsExcused = false
                        };
                        newAttendanceRecords.Add(newRecord);
                        sessionsNeedingRecords.Add(session);
                    }
                }

                if (newAttendanceRecords.Any())
                {
                    try
                    {
                        _context.AttendanceRecords.AddRange(newAttendanceRecords);
                        await _context.SaveChangesAsync();

                        foreach (var newRecord in newAttendanceRecords)
                        {
                            existingAttendanceRecords[newRecord.SessionId] = newRecord;
                        }

                        _logger.LogInformation($"Created {newAttendanceRecords.Count} attendance records for student {studentId}");
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Error creating attendance records for excusable sessions");
                        return StatusCode(500, ApiResponseDto<List<ExcusableAttendanceDto>>.ErrorResult(
                            "Yoklama kayÄ±tlarÄ± oluÅŸturulurken hata oluÅŸtu.", ex.Message));
                    }
                }

                var result = new List<ExcusableAttendanceDto>();

                foreach (var session in finishedSessions)
                {
                    if (!existingAttendanceRecords.TryGetValue(session.Id, out var attendanceRecord))
                    {
                        continue;
                    }

                    var hasExcuse = existingExcuses.ContainsKey(attendanceRecord.Id);
                    
                    bool isFailedAttendance = false;
                    string failureReason = "";
                    
                    if (!attendanceRecord.IsPresent)
                    {
                        isFailedAttendance = true;
                        failureReason = "Yoklamaya hiÃ§ katÄ±lmadÄ±";
                    }
                    else if (!attendanceRecord.IsLocationValid)
                    {
                        isFailedAttendance = true;
                        if (attendanceRecord.DistanceFromClassroom.HasValue)
                        {
                            failureReason = $"SÄ±nÄ±f dÄ±ÅŸÄ±nda ({Math.Round(attendanceRecord.DistanceFromClassroom.Value, 0)}m uzaklÄ±kta)";
                        }
                        else
                        {
                            failureReason = "Konum geÃ§ersiz";
                        }
                    }

                    if (isFailedAttendance && !hasExcuse && !attendanceRecord.IsExcused)
                    {
                        var excuseDeadline = GetExcuseDeadline(session.EndTime);
                        var remainingDays = GetRemainingDays(session.EndTime);
                        var isExpired = IsExcuseExpired(session.EndTime);

                        var dto = new ExcusableAttendanceDto
                        {
                            AttendanceRecordId = attendanceRecord.Id,
                            SessionId = session.Id,
                            CourseName = session.Course?.CourseName ?? "Bilinmiyor",
                            CourseCode = session.Course?.CourseCode ?? "",
                            TeacherName = session.Course?.Teacher != null
                                ? $"{session.Course.Teacher.FirstName} {session.Course.Teacher.LastName}"
                                : "Bilinmiyor",
                            SessionType = session.SessionType == "Theoretical" ? "Teorik" : "UygulamalÄ±",
                            SessionDate = _timeService.ToLocalTime(session.StartTime).Date,
                            SessionStartTime = _timeService.ToLocalTime(session.StartTime),
                            SessionEndTime = _timeService.ToLocalTime(session.EndTime),
                            ClassroomName = session.Classroom?.Name ?? "BelirtilmemiÅŸ",
                            BuildingName = session.Classroom?.BuildingName ?? "",
                            IsPresent = attendanceRecord.IsPresent,
                            IsLocationValid = attendanceRecord.IsLocationValid,
                            IsExcused = attendanceRecord.IsExcused,
                            DistanceFromClassroom = attendanceRecord.DistanceFromClassroom,
                            AttendanceFailureReason = failureReason,
                            HasExcuse = false,
                            ExcuseId = null,
                            ExcuseStatus = null,
                            ExcuseDeadline = excuseDeadline,
                            RemainingDays = remainingDays,
                            IsExpired = isExpired
                        };
                        
                        result.Add(dto);
                    }
                }

                result = result.OrderByDescending(x => x.SessionDate).ToList();

                return Ok(ApiResponseDto<List<ExcusableAttendanceDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching excusable attendance sessions");
                return StatusCode(500, ApiResponseDto<List<ExcusableAttendanceDto>>.ErrorResult(
                    "Mazeret bildirilebilir oturumlar yÃ¼klenirken hata oluÅŸtu.", ex.Message));
            }
        }

        [HttpPost]
        [Authorize(Roles = "Student")]
        public async Task<ActionResult<ApiResponseDto<ExcuseDto>>> CreateExcuse([FromBody] CreateExcuseDto dto)
        {
            try
            {
                var studentId = GetCurrentUserId();

                var hasReason = !string.IsNullOrWhiteSpace(dto.Reason) && dto.Reason.Length >= 10;
                var hasFiles = dto.FileIds?.Count > 0;
                if (!hasReason && !hasFiles)
                {
                    return BadRequest(ApiResponseDto<ExcuseDto>.ErrorResult(
                        "Mazeret aÃ§Ä±klamasÄ± (en az 10 karakter) veya en az bir belge gereklidir."));
                }

                var attendanceRecord = await _context.AttendanceRecords
                    .Include(ar => ar.Session)
                        .ThenInclude(s => s!.Course)
                    .Include(ar => ar.Session!.Classroom)
                    .FirstOrDefaultAsync(ar => ar.Id == dto.AttendanceRecordId);

                if (attendanceRecord == null)
                {
                    return NotFound(ApiResponseDto<ExcuseDto>.ErrorResult("Yoklama kaydÄ± bulunamadÄ±."));
                }

                if (attendanceRecord.StudentId != studentId)
                {
                    return Forbid("Bu yoklama kaydÄ± size ait deÄŸil.");
                }

                if (attendanceRecord.Session!.EndTime >= UniversiteYoklamaAPI.Helpers.TimeHelper.Now)
                {
                    return BadRequest(ApiResponseDto<ExcuseDto>.ErrorResult(
                        "Mazeret sadece sÃ¼resi bitmiÅŸ oturumlar iÃ§in bildirilebilir."));
                }

                if (IsExcuseExpired(attendanceRecord.Session.EndTime))
                {
                    return BadRequest(ApiResponseDto<ExcuseDto>.ErrorResult(
                        $"Mazeret bildirme sÃ¼resi dolmuÅŸ. Oturum bitiminden sonra en fazla {EXCUSE_DEADLINE_DAYS} gÃ¼n iÃ§inde mazeret bildirilebilir."));
                }

                var existingExcuse = await _context.Excuses
                    .FirstOrDefaultAsync(e => e.AttendanceRecordId == dto.AttendanceRecordId);

                if (existingExcuse != null)
                {
                    return BadRequest(ApiResponseDto<ExcuseDto>.ErrorResult(
                        "Bu oturum iÃ§in zaten mazeret bildirilmiÅŸ."));
                }
                
                if (attendanceRecord.IsExcused)
                {
                    return BadRequest(ApiResponseDto<ExcuseDto>.ErrorResult(
                        "Bu oturum iÃ§in zaten onaylanmÄ±ÅŸ bir mazeretiniz bulunmaktadÄ±r."));
                }

                string failureReason;
                if (!attendanceRecord.IsPresent)
                {
                    failureReason = "Yoklamaya HiÃ§ KatÄ±lmadÄ±";
                }
                else if (!attendanceRecord.IsLocationValid && attendanceRecord.DistanceFromClassroom.HasValue)
                {
                    failureReason = $"SÄ±nÄ±f DÄ±ÅŸÄ±nda ({Math.Round(attendanceRecord.DistanceFromClassroom.Value, 0)}m uzaklÄ±kta)";
                }
                else
                {
                    failureReason = "BaÅŸarÄ±sÄ±z Yoklama GiriÅŸi";
                }

                var excuse = new Excuse
                {
                    StudentId = studentId,
                    AttendanceRecordId = dto.AttendanceRecordId,
                    Reason = dto.Reason ?? string.Empty,
                    Status = ExcuseStatus.Pending,
                    SubmittedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    AttendanceFailureReason = failureReason
                };

                _context.Excuses.Add(excuse);
                await _context.SaveChangesAsync();

                if (dto.FileIds?.Count > 0)
                {
                    var fileIdsToLink = dto.FileIds.Take(5).ToList();
                    var orphanFiles = await _context.ExcuseFiles
                        .Where(f => fileIdsToLink.Contains(f.Id) && f.ExcuseId == null)
                        .ToListAsync();

                    foreach (var file in orphanFiles)
                    {
                        file.ExcuseId = excuse.Id;
                    }
                    await _context.SaveChangesAsync();
                }

                await _auditLogService.LogAsync(AuditActions.ExcuseSubmitted, studentId,
                    $"{attendanceRecord.Session?.Course?.CourseCode} dersi iÃ§in mazeret bildirildi",
                    HttpContext, entityType: "Excuse", entityId: excuse.Id);

                await NotifyExcuseSubmittedAsync(
                    excuse.Id, studentId,
                    attendanceRecord.Session?.Course?.TeacherId,
                    attendanceRecord.Session?.Course?.DepartmentId,
                    attendanceRecord.Session?.Course?.CourseCode ?? "Bilinmeyen ders");

                var result = await GetExcuseDtoById(excuse.Id);
                return Ok(ApiResponseDto<ExcuseDto>.SuccessResult(result, "Mazeret baÅŸarÄ±yla bildirildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating excuse");
                return StatusCode(500, ApiResponseDto<ExcuseDto>.ErrorResult(
                    "Mazeret bildirimi oluÅŸturulurken hata oluÅŸtu.", ex.Message));
            }
        }

        [HttpGet("my-excuses")]
        [Authorize(Roles = "Student")]
        public async Task<ActionResult<ApiResponseDto<List<ExcuseDto>>>> GetMyExcuses([FromQuery] int? semesterId = null)
        {
            try
            {
                var studentId = GetCurrentUserId();

                var query = _context.Excuses
                    .Include(e => e.Student)
                    .Include(e => e.AttendanceRecord)
                        .ThenInclude(ar => ar!.Session)
                            .ThenInclude(s => s!.Course)
                                .ThenInclude(c => c!.Teacher)
                    .Include(e => e.AttendanceRecord!.Session!.Classroom)
                    .Include(e => e.Reviewer)
                    .Include(e => e.Files)
                    .Where(e => e.StudentId == studentId);

                if (semesterId.HasValue)
                {
                    query = query.Where(e => e.AttendanceRecord!.Session!.Course!.SemesterId == semesterId.Value);
                }

                var excuses = await query
                    .OrderByDescending(e => e.SubmittedAt)
                    .ToListAsync();

                var result = excuses.Select(e => MapToExcuseDto(e)).ToList();
                return Ok(ApiResponseDto<List<ExcuseDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching student excuses");
                return StatusCode(500, ApiResponseDto<List<ExcuseDto>>.ErrorResult(
                    "Mazeretler yÃ¼klenirken hata oluÅŸtu.", ex.Message));
            }
        }

        [HttpGet("{excuseId}/detail")]
        [Authorize(Roles = "Student")]
        public async Task<ActionResult<ApiResponseDto<ExcuseDto>>> GetExcuseDetail(int excuseId)
        {
            try
            {
                var studentId = GetCurrentUserId();

                var excuse = await _context.Excuses
                    .Include(e => e.Student)
                    .Include(e => e.AttendanceRecord)
                        .ThenInclude(ar => ar!.Session)
                            .ThenInclude(s => s!.Course)
                                .ThenInclude(c => c!.Teacher)
                    .Include(e => e.AttendanceRecord!.Session!.Classroom)
                    .Include(e => e.Reviewer)
                    .Include(e => e.Files)
                    .FirstOrDefaultAsync(e => e.Id == excuseId && e.StudentId == studentId);

                if (excuse == null)
                {
                    return NotFound(ApiResponseDto<ExcuseDto>.ErrorResult("Mazeret bulunamadÄ±."));
                }

                var result = MapToExcuseDto(excuse);
                return Ok(ApiResponseDto<ExcuseDto>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching excuse detail {excuseId}");
                return StatusCode(500, ApiResponseDto<ExcuseDto>.ErrorResult(
                    "Mazeret detayÄ± yÃ¼klenirken hata oluÅŸtu.", ex.Message));
            }
        }

        #endregion

        #region Admin Endpoints

        [HttpGet]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<List<ExcuseDto>>>> GetAllExcuses(
            [FromQuery] ExcuseStatus? status = null,
            [FromQuery] int? courseId = null,
            [FromQuery] DateTime? startDate = null,
            [FromQuery] DateTime? endDate = null)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("BÃ¶lÃ¼m bilgisi olmayan admin mazeretleri gÃ¶rÃ¼ntÃ¼leyemez.");
                }

                var query = _context.Excuses
                    .Include(e => e.Student)
                    .Include(e => e.AttendanceRecord)
                        .ThenInclude(ar => ar!.Session)
                            .ThenInclude(s => s!.Course)
                                .ThenInclude(c => c!.Teacher)
                    .Include(e => e.AttendanceRecord!.Session!.Classroom)
                    .Include(e => e.Reviewer)
                    .Include(e => e.Files)
                    .Where(e => e.AttendanceRecord!.Session!.Course!.DepartmentId == departmentId.Value)
                    .AsQueryable();

                if (status.HasValue)
                    query = query.Where(e => e.Status == status.Value);

                if (courseId.HasValue)
                {
                    var courseCheck = await _context.Courses
                        .AnyAsync(c => c.Id == courseId.Value && c.DepartmentId == departmentId.Value);

                    if (!courseCheck)
                    {
                        return BadRequest(ApiResponseDto<List<ExcuseDto>>.ErrorResult(
                            "Belirtilen ders sizin bÃ¶lÃ¼mÃ¼nÃ¼ze ait deÄŸil."));
                    }
                    query = query.Where(e => e.AttendanceRecord!.Session!.CourseId == courseId.Value);
                }

                if (startDate.HasValue)
                    query = query.Where(e => e.SubmittedAt >= startDate.Value);

                if (endDate.HasValue)
                    query = query.Where(e => e.SubmittedAt <= endDate.Value.AddDays(1));

                var excuses = await query
                    .OrderByDescending(e => e.SubmittedAt)
                    .ToListAsync();

                var result = excuses.Select(e => MapToExcuseDto(e)).ToList();

                return Ok(ApiResponseDto<List<ExcuseDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching all excuses");
                return StatusCode(500, ApiResponseDto<List<ExcuseDto>>.ErrorResult(
                    "Mazeretler yÃ¼klenirken hata oluÅŸtu.", ex.Message));
            }
        }

        [HttpGet("pending")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<List<ExcuseDto>>>> GetPendingExcuses()
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("BÃ¶lÃ¼m bilgisi olmayan admin bekleyen mazeretleri gÃ¶rÃ¼ntÃ¼leyemez.");
                }

                var excuses = await _context.Excuses
                    .Include(e => e.Student)
                    .Include(e => e.AttendanceRecord)
                        .ThenInclude(ar => ar!.Session)
                            .ThenInclude(s => s!.Course)
                                .ThenInclude(c => c!.Teacher)
                    .Include(e => e.AttendanceRecord!.Session!.Classroom)
                    .Include(e => e.Files)
                    .Where(e => e.Status == ExcuseStatus.Pending)
                    .Where(e => e.AttendanceRecord!.Session!.Course!.DepartmentId == departmentId.Value)
                    .OrderBy(e => e.SubmittedAt)
                    .ToListAsync();

                var result = excuses.Select(e => MapToExcuseDto(e)).ToList();
                return Ok(ApiResponseDto<List<ExcuseDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching pending excuses");
                return StatusCode(500, ApiResponseDto<List<ExcuseDto>>.ErrorResult(
                    "Bekleyen mazeretler yÃ¼klenirken hata oluÅŸtu.", ex.Message));
            }
        }

        [HttpGet("summary")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<ExcuseSummaryDto>>> GetExcuseSummary()
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("BÃ¶lÃ¼m bilgisi olmayan admin istatistikleri gÃ¶rÃ¼ntÃ¼leyemez.");
                }

                var excuses = await _context.Excuses
                    .Include(e => e.AttendanceRecord)
                        .ThenInclude(ar => ar!.Session)
                            .ThenInclude(s => s!.Course)
                    .Where(e => e.AttendanceRecord!.Session!.Course!.DepartmentId == departmentId.Value)
                    .ToListAsync();

                var summary = new ExcuseSummaryDto
                {
                    TotalCount = excuses.Count,
                    PendingCount = excuses.Count(e => e.Status == ExcuseStatus.Pending),
                    ApprovedCount = excuses.Count(e => e.Status == ExcuseStatus.Approved),
                    RejectedCount = excuses.Count(e => e.Status == ExcuseStatus.Rejected)
                };

                return Ok(ApiResponseDto<ExcuseSummaryDto>.SuccessResult(summary));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching excuse summary");
                return StatusCode(500, ApiResponseDto<ExcuseSummaryDto>.ErrorResult(
                    "Mazeret istatistikleri yÃ¼klenirken hata oluÅŸtu.", ex.Message));
            }
        }

        [HttpPut("{excuseId}/review")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<ExcuseDto>>> ReviewExcuse(
            int excuseId,
            [FromBody] ReviewExcuseDto dto)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return StatusCode(403, ApiResponseDto<ExcuseDto>.ErrorResult("BÃ¶lÃ¼m bilgisi olmayan admin mazeret deÄŸerlendiremez."));
                }

                var excuse = await _context.Excuses
                    .Include(e => e.AttendanceRecord)
                        .ThenInclude(ar => ar!.Session)
                            .ThenInclude(s => s!.Course)
                    .Include(e => e.Student)
                    .FirstOrDefaultAsync(e => e.Id == excuseId);

                if (excuse == null)
                {
                    return NotFound(ApiResponseDto<ExcuseDto>.ErrorResult("Mazeret kaydÄ± bulunamadÄ±."));
                }
                
                if (excuse.AttendanceRecord?.Session?.Course?.DepartmentId != departmentId.Value)
                {
                    return StatusCode(403, ApiResponseDto<ExcuseDto>.ErrorResult("Bu mazereti deÄŸerlendirme yetkiniz yok (FarklÄ± bÃ¶lÃ¼me ait)."));
                }

                var adminId = GetCurrentUserId();

                bool isOverride = excuse.Status != ExcuseStatus.Pending;
                if (isOverride)
                {
                    _logger.LogWarning(
                        "Admin override on excuse {ExcuseId} by admin {AdminId}: previous status {OldStatus} â†’ new {NewStatus}",
                        excuseId, adminId, excuse.Status, dto.IsApproved ? ExcuseStatus.Approved : ExcuseStatus.Rejected);
                }

                excuse.Status = dto.IsApproved ? ExcuseStatus.Approved : ExcuseStatus.Rejected;
                excuse.AdminResponse = dto.AdminResponse;
                excuse.ReviewedBy = adminId;
                excuse.ReviewedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

                if (dto.IsApproved && excuse.AttendanceRecord != null)
                {
                    excuse.AttendanceRecord.IsExcused = true;
                    excuse.AttendanceRecord.IsPresent = true;
                    excuse.AttendanceRecord.IsLocationValid = true;
                    excuse.AttendanceRecord.Status = AttendanceStatus.Excused;

                    _context.AttendanceRecords.Update(excuse.AttendanceRecord);
                    
                    _logger.LogInformation(
                        $"Excuse {excuseId} approved by Admin {adminId}. " +
                        $"AttendanceRecord {excuse.AttendanceRecordId} marked as excused.");
                }
                else if (!dto.IsApproved)
                {
                    _logger.LogInformation(
                        $"Excuse {excuseId} rejected by Admin {adminId}. " +
                        $"AttendanceRecord {excuse.AttendanceRecordId} remains unchanged.");
                }

                _context.Excuses.Update(excuse);
                await _context.SaveChangesAsync();

                if (dto.IsApproved)
                {
                    await _auditLogService.LogAsync(AuditActions.ExcuseApproved, adminId,
                        $"{excuse.Student?.FirstName} {excuse.Student?.LastName} Ã¶ÄŸrencisinin {excuse.AttendanceRecord?.Session?.Course?.CourseCode} dersi iÃ§in mazereti onaylandÄ±",
                        HttpContext, entityType: "Excuse", entityId: excuse.Id);
                }
                else
                {
                    await _auditLogService.LogAsync(AuditActions.ExcuseRejected, adminId,
                        $"{excuse.Student?.FirstName} {excuse.Student?.LastName} Ã¶ÄŸrencisinin {excuse.AttendanceRecord?.Session?.Course?.CourseCode} dersi iÃ§in mazereti reddedildi",
                        HttpContext, entityType: "Excuse", entityId: excuse.Id);
                }

                await NotifyExcuseDecisionAsync(
                    excuse.StudentId, dto.IsApproved,
                    excuse.AttendanceRecord?.Session?.Course?.CourseCode ?? "Bilinmeyen ders",
                    excuse.AttendanceRecord?.Session != null
                        ? _timeService.ToLocalTime(excuse.AttendanceRecord.Session.StartTime).ToString("dd.MM.yyyy")
                        : null,
                    dto.AdminResponse);

                var result = await GetExcuseDtoById(excuse.Id);

                return Ok(ApiResponseDto<ExcuseDto>.SuccessResult(result,
                    dto.IsApproved
                        ? "Mazeret onaylandÄ± ve devamsÄ±zlÄ±k durumu gÃ¼ncellendi."
                        : "Mazeret reddedildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error reviewing excuse {excuseId}");
                return StatusCode(500, ApiResponseDto<ExcuseDto>.ErrorResult(
                    "Mazeret durumu gÃ¼ncellenirken hata oluÅŸtu.", ex.Message));
            }
        }

        [HttpPost("bulk-approve")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<object>>> BulkApproveExcuses(
            [FromBody] BulkExcuseActionDto dto)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return StatusCode(403, ApiResponseDto<object>.ErrorResult("BÃ¶lÃ¼m bilgisi olmayan admin mazeret onaylayamaz."));
                }

                var adminId = GetCurrentUserId();

                var excuses = await _context.Excuses
                    .Include(e => e.AttendanceRecord)
                        .ThenInclude(ar => ar!.Session)
                            .ThenInclude(s => s!.Course)
                    .Include(e => e.Student)
                    .Where(e => dto.ExcuseIds.Contains(e.Id))
                    .ToListAsync();

                int approvedCount = 0;
                var errors = new List<string>();

                using var transaction = await _context.Database.BeginTransactionAsync();

                foreach (var excuse in excuses)
                {
                    if (excuse.AttendanceRecord?.Session?.Course?.DepartmentId != departmentId.Value)
                    {
                        errors.Add($"Mazeret #{excuse.Id}: FarklÄ± bÃ¶lÃ¼me ait, yetkiniz yok.");
                        continue;
                    }

                    if (excuse.Status != ExcuseStatus.Pending)
                    {
                        errors.Add($"Mazeret #{excuse.Id}: Zaten deÄŸerlendirilmiÅŸ ({excuse.Status}).");
                        continue;
                    }

                    excuse.Status = ExcuseStatus.Approved;
                    excuse.ReviewedBy = adminId;
                    excuse.ReviewedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

                    if (excuse.AttendanceRecord != null)
                    {
                        excuse.AttendanceRecord.IsExcused = true;
                        excuse.AttendanceRecord.IsPresent = true;
                        excuse.AttendanceRecord.IsLocationValid = true;
                        excuse.AttendanceRecord.Status = AttendanceStatus.Excused;
                        _context.AttendanceRecords.Update(excuse.AttendanceRecord);
                    }

                    _context.Excuses.Update(excuse);
                    approvedCount++;

                    await _auditLogService.LogAsync(AuditActions.ExcuseApproved, adminId,
                        $"Toplu onay: {excuse.Student?.FirstName} {excuse.Student?.LastName} Ã¶ÄŸrencisinin mazereti onaylandÄ±",
                        HttpContext, entityType: "Excuse", entityId: excuse.Id);

                    await NotifyExcuseDecisionAsync(
                        excuse.StudentId, true,
                        excuse.AttendanceRecord?.Session?.Course?.CourseCode ?? "Bilinmeyen ders",
                        excuse.AttendanceRecord?.Session != null
                            ? _timeService.ToLocalTime(excuse.AttendanceRecord.Session.StartTime).ToString("dd.MM.yyyy")
                            : null,
                        null);
                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                return Ok(ApiResponseDto<object>.SuccessResult(
                    new { approvedCount, errorCount = errors.Count, errors },
                    $"{approvedCount} mazeret onaylandÄ±."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error bulk approving excuses");
                return StatusCode(500, ApiResponseDto<object>.ErrorResult(
                    "Toplu onaylama sÄ±rasÄ±nda hata oluÅŸtu.", ex.Message));
            }
        }

        [HttpPost("bulk-reject")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<object>>> BulkRejectExcuses(
            [FromBody] BulkExcuseActionDto dto)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return StatusCode(403, ApiResponseDto<object>.ErrorResult("BÃ¶lÃ¼m bilgisi olmayan admin mazeret reddedemez."));
                }

                var adminId = GetCurrentUserId();

                var excuses = await _context.Excuses
                    .Include(e => e.AttendanceRecord)
                        .ThenInclude(ar => ar!.Session)
                            .ThenInclude(s => s!.Course)
                    .Include(e => e.Student)
                    .Where(e => dto.ExcuseIds.Contains(e.Id))
                    .ToListAsync();

                int rejectedCount = 0;
                var errors = new List<string>();

                using var transaction = await _context.Database.BeginTransactionAsync();

                foreach (var excuse in excuses)
                {
                    if (excuse.AttendanceRecord?.Session?.Course?.DepartmentId != departmentId.Value)
                    {
                        errors.Add($"Mazeret #{excuse.Id}: FarklÄ± bÃ¶lÃ¼me ait, yetkiniz yok.");
                        continue;
                    }

                    if (excuse.Status != ExcuseStatus.Pending)
                    {
                        errors.Add($"Mazeret #{excuse.Id}: Zaten deÄŸerlendirilmiÅŸ ({excuse.Status}).");
                        continue;
                    }

                    excuse.Status = ExcuseStatus.Rejected;
                    excuse.AdminResponse = dto.RejectionReason;
                    excuse.ReviewedBy = adminId;
                    excuse.ReviewedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

                    _context.Excuses.Update(excuse);
                    rejectedCount++;

                    await _auditLogService.LogAsync(AuditActions.ExcuseRejected, adminId,
                        $"Toplu red: {excuse.Student?.FirstName} {excuse.Student?.LastName} Ã¶ÄŸrencisinin mazereti reddedildi",
                        HttpContext, entityType: "Excuse", entityId: excuse.Id);

                    await NotifyExcuseDecisionAsync(
                        excuse.StudentId, false,
                        excuse.AttendanceRecord?.Session?.Course?.CourseCode ?? "Bilinmeyen ders",
                        excuse.AttendanceRecord?.Session != null
                            ? _timeService.ToLocalTime(excuse.AttendanceRecord.Session.StartTime).ToString("dd.MM.yyyy")
                            : null,
                        dto.RejectionReason);
                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                return Ok(ApiResponseDto<object>.SuccessResult(
                    new { rejectedCount, errorCount = errors.Count, errors },
                    $"{rejectedCount} mazeret reddedildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error bulk rejecting excuses");
                return StatusCode(500, ApiResponseDto<object>.ErrorResult(
                    "Toplu red sÄ±rasÄ±nda hata oluÅŸtu.", ex.Message));
            }
        }

        #endregion

        #region Teacher Endpoints

        [HttpGet("teacher/pending")]
        [Authorize(Roles = "Teacher")]
        public async Task<ActionResult<ApiResponseDto<PagedResult<ExcuseDto>>>> GetPendingForTeacher(
            int page = 1, int pageSize = 20)
        {
            try
            {
                if (page < 1) page = 1;
                if (pageSize < 1 || pageSize > 100) pageSize = 20;

                var teacherId = GetCurrentUserId();

                var baseQuery = _context.Excuses
                    .Where(e => e.Status == ExcuseStatus.Pending
                             && e.AttendanceRecord!.Session!.Course!.TeacherId == teacherId);

                var total = await baseQuery.CountAsync();

                var excuses = await baseQuery
                    .Include(e => e.Student)
                    .Include(e => e.AttendanceRecord)
                        .ThenInclude(ar => ar!.Session)
                            .ThenInclude(s => s!.Course)
                                .ThenInclude(c => c!.Teacher)
                    .Include(e => e.AttendanceRecord!.Session!.Classroom)
                    .Include(e => e.Reviewer)
                    .Include(e => e.Files)
                    .OrderByDescending(e => e.SubmittedAt)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync();

                var items = excuses.Select(MapToExcuseDto).ToList();

                return Ok(ApiResponseDto<PagedResult<ExcuseDto>>.SuccessResult(
                    new PagedResult<ExcuseDto> { Items = items, TotalCount = total, Page = page, PageSize = pageSize }));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching pending excuses for teacher");
                return StatusCode(500, ApiResponseDto<PagedResult<ExcuseDto>>.ErrorResult(
                    "Bekleyen mazeretler alÄ±nÄ±rken hata oluÅŸtu."));
            }
        }

        [HttpPut("teacher/{excuseId}/review")]
        [Authorize(Roles = "Teacher")]
        public async Task<ActionResult<ApiResponseDto<ExcuseDto>>> ReviewByTeacher(
            int excuseId, [FromBody] ReviewExcuseDto dto)
        {
            try
            {
                var teacherId = GetCurrentUserId();

                var excuse = await _context.Excuses
                    .Include(e => e.AttendanceRecord)
                        .ThenInclude(ar => ar!.Session)
                            .ThenInclude(s => s!.Course)
                    .Include(e => e.Student)
                    .FirstOrDefaultAsync(e => e.Id == excuseId);

                if (excuse == null)
                {
                    return NotFound(ApiResponseDto<ExcuseDto>.ErrorResult("Mazeret kaydÄ± bulunamadÄ±."));
                }

                if (excuse.AttendanceRecord?.Session?.Course?.TeacherId != teacherId)
                {
                    return StatusCode(403, ApiResponseDto<ExcuseDto>.ErrorResult(
                        "Bu mazereti deÄŸerlendirme yetkiniz yok (bu ders size ait deÄŸil)."));
                }

                if (excuse.Status != ExcuseStatus.Pending)
                {
                    return BadRequest(ApiResponseDto<ExcuseDto>.ErrorResult(
                        $"Bu mazeret zaten deÄŸerlendirilmiÅŸ. Mevcut durum: {excuse.Status}"));
                }

                excuse.Status = dto.IsApproved ? ExcuseStatus.Approved : ExcuseStatus.Rejected;
                excuse.AdminResponse = dto.AdminResponse;
                excuse.ReviewedBy = teacherId;
                excuse.ReviewedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

                if (dto.IsApproved && excuse.AttendanceRecord != null)
                {
                    excuse.AttendanceRecord.IsExcused = true;
                    excuse.AttendanceRecord.IsPresent = true;
                    excuse.AttendanceRecord.IsLocationValid = true;
                    excuse.AttendanceRecord.Status = AttendanceStatus.Excused;
                    _context.AttendanceRecords.Update(excuse.AttendanceRecord);
                }

                _context.Excuses.Update(excuse);
                await _context.SaveChangesAsync();

                var auditAction = dto.IsApproved
                    ? AuditActions.ExcuseApprovedByTeacher
                    : AuditActions.ExcuseRejectedByTeacher;
                var actionDesc = dto.IsApproved ? "onaylandÄ±" : "reddedildi";
                await _auditLogService.LogAsync(auditAction, teacherId,
                    $"{excuse.Student?.FirstName} {excuse.Student?.LastName} Ã¶ÄŸrencisinin {excuse.AttendanceRecord?.Session?.Course?.CourseCode} dersi iÃ§in mazereti Ã¶ÄŸretmen tarafÄ±ndan {actionDesc}",
                    HttpContext, entityType: "Excuse", entityId: excuse.Id);

                await NotifyExcuseDecisionAsync(
                    excuse.StudentId, dto.IsApproved,
                    excuse.AttendanceRecord?.Session?.Course?.CourseCode ?? "Bilinmeyen ders",
                    excuse.AttendanceRecord?.Session != null
                        ? _timeService.ToLocalTime(excuse.AttendanceRecord.Session.StartTime).ToString("dd.MM.yyyy")
                        : null,
                    dto.AdminResponse);

                var result = await GetExcuseDtoById(excuse.Id);
                return Ok(ApiResponseDto<ExcuseDto>.SuccessResult(result,
                    dto.IsApproved
                        ? "Mazeret onaylandÄ± ve devamsÄ±zlÄ±k durumu gÃ¼ncellendi."
                        : "Mazeret reddedildi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error reviewing excuse {excuseId} by teacher");
                return StatusCode(500, ApiResponseDto<ExcuseDto>.ErrorResult(
                    "Mazeret deÄŸerlendirilirken hata oluÅŸtu.", ex.Message));
            }
        }

        #endregion

        #region Mapping Helpers

        private ExcuseDto MapToExcuseDto(Excuse excuse)
        {
            var ar = excuse.AttendanceRecord!;
            var session = ar.Session!;
            var course = session.Course!;

            string attendanceStatus;
            if (ar.IsExcused)
            {
                attendanceStatus = "Mazeretli";
            }
            else if (!ar.IsPresent)
            {
                attendanceStatus = "KatÄ±lmadÄ±";
            }
            else if (!ar.IsLocationValid && ar.DistanceFromClassroom.HasValue)
            {
                attendanceStatus = $"SÄ±nÄ±f DÄ±ÅŸÄ±nda ({ar.DistanceFromClassroom:F0}m)";
            }
            else
            {
                attendanceStatus = "BaÅŸarÄ±sÄ±z GiriÅŸ";
            }

            var excuseDeadline = GetExcuseDeadline(session.EndTime);

            return new ExcuseDto
            {
                Id = excuse.Id,
                StudentId = excuse.StudentId,
                StudentName = excuse.Student != null
                    ? $"{excuse.Student.FirstName} {excuse.Student.LastName}"
                    : "Bilinmiyor",
                StudentNumber = excuse.Student?.StudentNumber ?? "",
                AttendanceRecordId = excuse.AttendanceRecordId,
                SessionId = session.Id,
                CourseName = course.CourseName,
                CourseCode = course.CourseCode,
                TeacherName = course.Teacher != null
                    ? $"{course.Teacher.FirstName} {course.Teacher.LastName}"
                    : "Bilinmiyor",
                SessionType = session.SessionType == "Theoretical" ? "Teorik" : "UygulamalÄ±",
                SessionDate = _timeService.ToLocalTime(session.StartTime).Date,
                SessionStartTime = _timeService.ToLocalTime(session.StartTime),
                SessionEndTime = _timeService.ToLocalTime(session.EndTime),
                ClassroomName = session.Classroom?.Name ?? "BelirtilmemiÅŸ",
                BuildingName = session.Classroom?.BuildingName ?? "",
                IsPresent = ar.IsPresent,
                IsLocationValid = ar.IsLocationValid,
                DistanceFromClassroom = ar.DistanceFromClassroom,
                AttendanceStatus = attendanceStatus,
                AttendanceFailureReason = excuse.AttendanceFailureReason ?? attendanceStatus,
                Reason = excuse.Reason,
                Files = excuse.Files.Select(f => new ExcuseFileDto
                {
                    Id = f.Id,
                    OriginalFileName = f.OriginalFileName,
                    FileSize = f.FileSize,
                    ContentType = f.ContentType,
                    UploadedAt = f.UploadedAt,
                }).ToList(),
                Status = excuse.Status.ToString(),
                AdminResponse = excuse.AdminResponse,
                SubmittedAt = excuse.SubmittedAt,
                ReviewedBy = excuse.ReviewedBy,
                ReviewerName = excuse.Reviewer != null
                    ? $"{excuse.Reviewer.FirstName} {excuse.Reviewer.LastName}"
                    : null,
                ReviewedAt = excuse.ReviewedAt,
                IsExcused = ar.IsExcused,
                ExcuseDeadline = excuseDeadline,
                IsExpired = UniversiteYoklamaAPI.Helpers.TimeHelper.Now > excuseDeadline
            };
        }

        private async Task<ExcuseDto> GetExcuseDtoById(int excuseId)
        {
            var excuse = await _context.Excuses
                .Include(e => e.Student)
                .Include(e => e.AttendanceRecord)
                    .ThenInclude(ar => ar!.Session)
                        .ThenInclude(s => s!.Course)
                            .ThenInclude(c => c!.Teacher)
                .Include(e => e.AttendanceRecord!.Session!.Classroom)
                .Include(e => e.Reviewer)
                .Include(e => e.Files)
                .FirstOrDefaultAsync(e => e.Id == excuseId);

            return MapToExcuseDto(excuse!);
        }

        #endregion
    }
}
