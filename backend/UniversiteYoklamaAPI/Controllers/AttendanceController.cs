using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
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
    public class AttendanceController : ControllerBase
    {
        private readonly IAttendanceService _attendanceService;
        private readonly ApplicationDbContext _context;
        private readonly ILocationService _locationService;
        private readonly ILogger<AttendanceController> _logger;
        private readonly IAuditLogService _auditLogService;
        private readonly ISystemTimeService _timeService;

        public AttendanceController(
            IAttendanceService attendanceService,
            ApplicationDbContext context,
            ILocationService locationService,
            ILogger<AttendanceController> logger,
            IAuditLogService auditLogService,
            ISystemTimeService timeService)
        {
            _attendanceService = attendanceService;
            _context = context;
            _locationService = locationService;
            _logger = logger;
            _auditLogService = auditLogService;
            _timeService = timeService;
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

        [HttpPost("start-session")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<AttendanceSessionDto>>> StartSession([FromBody] StartAttendanceDto startDto)
        {
            try
            {
                var teacherId = GetCurrentUserId();

                if (startDto.SessionTemplateId <= 0)
                {
                    return BadRequest(ApiResponseDto<AttendanceSessionDto>.ErrorResult(
                        "Geçersiz oturum şablonu ID."));
                }

                if (startDto.DurationMinutes < 5 || startDto.DurationMinutes > 120)
                {
                    return BadRequest(ApiResponseDto<AttendanceSessionDto>.ErrorResult(
                        "Yoklama süresi 5 ile 120 dakika arasında olmalıdır."));
                }

                var sessionTemplate = await _context.SessionTemplates
                    .Include(st => st.Course)
                    .Include(st => st.Classroom)
                    .FirstOrDefaultAsync(st => st.Id == startDto.SessionTemplateId);

                if (sessionTemplate == null)
                {
                    return NotFound(ApiResponseDto<AttendanceSessionDto>.ErrorResult(
                        "Oturum şablonu bulunamadı."));
                }

                if (sessionTemplate.Course.TeacherId != teacherId)
                {
                    return Forbid();
                }

                var courseId = sessionTemplate.CourseId;
                var classroomId = sessionTemplate.ClassroomId;

                _logger.LogInformation($"[StartSession] TeacherId: {teacherId}, SessionTemplateId: {startDto.SessionTemplateId}, CourseId: {courseId}, ClassroomId: {classroomId}");

                var result = await _attendanceService.StartAttendanceSessionAsync(
                    courseId,
                    teacherId,
                    classroomId,
                    startDto.DurationMinutes
                );

                _logger.LogInformation($"[StartSession] Başarılı - SessionId: {result.Id}");

                await _auditLogService.LogAsync(AuditActions.SessionStarted, teacherId,
                    $"Yoklama başlatıldı: {result.CourseName} - Oturum #{result.Id}",
                    HttpContext, entityType: "AttendanceSession", entityId: result.Id);

                return Ok(ApiResponseDto<AttendanceSessionDto>.SuccessResult(
                    result,
                    "Yoklama oturumu başarıyla başlatıldı."));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning($"[StartSession] UnauthorizedAccessException: {ex.Message}");
                return Unauthorized(ApiResponseDto<AttendanceSessionDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning($"[StartSession] ArgumentException: {ex.Message}");
                return BadRequest(ApiResponseDto<AttendanceSessionDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (InvalidOperationException ex)
            {
                _logger.LogWarning($"[StartSession] InvalidOperationException: {ex.Message}");
                return Conflict(ApiResponseDto<AttendanceSessionDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"[StartSession] Exception: {ex.Message}");
                return StatusCode(500, ApiResponseDto<AttendanceSessionDto>.ErrorResult(
                    "Sunucu hatası: Yoklama başlatılamadı.",
                    "Sunucu hatasi."));
            }
        }

        [HttpPost("submit")]
        [Authorize(Roles = "Student")]
        [Filters.IdempotencyKey]
        public async Task<ActionResult<ApiResponseDto<AttendanceRecordDto>>> SubmitAttendance([FromBody] SubmitAttendanceDto submitDto)
        {
            try
            {
                var studentId = GetCurrentUserId();

                _logger.LogInformation($"[SubmitAttendance] StudentId: {studentId}, QRData length: {submitDto.QrCodeData?.Length ?? 0}");

                var result = await _attendanceService.SubmitAttendanceAsync(submitDto, studentId, HttpContext);

                _logger.LogInformation($"[SubmitAttendance] Başarılı - RecordId: {result.Id}");

                await _auditLogService.LogAsync(AuditActions.AttendanceSubmitted, studentId,
                    $"Yoklama verildi: Oturum #{submitDto.QrCodeData?[..Math.Min(20, submitDto.QrCodeData?.Length ?? 0)]}...",
                    HttpContext, entityType: "AttendanceRecord", entityId: result.Id);

                return Ok(ApiResponseDto<AttendanceRecordDto>.SuccessResult(result, "Yoklama başarıyla verildi."));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning($"[SubmitAttendance] UnauthorizedAccessException: {ex.Message}");
                return Unauthorized(ApiResponseDto<AttendanceRecordDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning($"[SubmitAttendance] ArgumentException: {ex.Message}");
                return BadRequest(ApiResponseDto<AttendanceRecordDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (InvalidOperationException ex)
            {
                _logger.LogWarning($"[SubmitAttendance] InvalidOperationException: {ex.Message}");
                return Conflict(ApiResponseDto<AttendanceRecordDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"[SubmitAttendance] Exception: {ex.Message}");
                return StatusCode(500, ApiResponseDto<AttendanceRecordDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpPost("submit-with-code")]
        [Authorize(Roles = "Student")]
        [Filters.IdempotencyKey]
        public async Task<ActionResult<AttendanceResponseDto>> SubmitAttendanceWithCode([FromBody] AttendanceSubmitDto dto)
        {
            try
            {
                var studentId = GetCurrentUserId();

                AttendanceSession? session;

                if (dto.SessionId > 0)
                {
                    session = await _context.AttendanceSessions
                        .Include(s => s.Course)
                        .Include(s => s.Classroom)
                        .FirstOrDefaultAsync(s => s.Id == dto.SessionId && s.IsActive);
                }
                else
                {
                    session = await _context.AttendanceSessions
                        .Include(s => s.Course)
                        .Include(s => s.Classroom)
                        .FirstOrDefaultAsync(s => s.SessionCode == dto.SessionCode && s.IsActive);
                }

                if (session == null)
                {
                    return NotFound(ApiResponseDto<AttendanceResponseDto>.ErrorResult("Geçersiz oturum."));
                }

                _logger.LogInformation("[QR] Session={Id}, Student={StudentId}, StartTime={StartTime:O}, EndTime={EndTime:O}, UtcNow={Now:O}, Classroom={Cls}, ClassroomLat={Lat}, ClassroomLon={Lon}, Tolerance={Tol}",
                    session.Id, studentId, session.StartTime, session.EndTime, DateTime.UtcNow,
                    session.Classroom?.Name ?? "NULL",
                    session.Classroom?.Latitude ?? 0,
                    session.Classroom?.Longitude ?? 0,
                    session.Classroom?.Tolerance ?? 0);

                if (session.SessionCode != dto.SessionCode)
                {
                    await CreateAttendanceAttempt(dto.SessionId, studentId, dto.Latitude, dto.Longitude,
                        false, "Hatalı oturum kodu", null, HttpContext);

                    return BadRequest(ApiResponseDto<AttendanceResponseDto>.ErrorResult("Hatalı oturum kodu."));
                }

                var now = DateTime.UtcNow;
                if (now < session.StartTime || now > session.EndTime)
                {
                    await CreateAttendanceAttempt(dto.SessionId, studentId, dto.Latitude, dto.Longitude,
                        false, "Yoklama süresi dışında", null, HttpContext);
                    
                    return BadRequest(ApiResponseDto<AttendanceResponseDto>.ErrorResult("Yoklama süresi dışındasınız."));
                }

                var studentCourse = await _context.StudentCourses
                    .FirstOrDefaultAsync(sc =>
                        sc.StudentId == studentId &&
                        sc.CourseId == session.CourseId &&
                        sc.IsActive);

                if (studentCourse == null)
                {
                    return BadRequest(ApiResponseDto<AttendanceResponseDto>.ErrorResult("Bu derse kayıtlı değilsiniz."));
                }

                bool isLocationValid = true;
                decimal? distanceFromClassroom = null;
                string failureReason = null;

                if (session.Classroom != null && dto.Latitude.HasValue && dto.Longitude.HasValue
                    && session.Classroom.Latitude != 0 && session.Classroom.Longitude != 0
                    && session.Classroom.Tolerance > 0)
                {
                    var distance = _locationService.CalculateDistance(
                        (double)dto.Latitude.Value,
                        (double)dto.Longitude.Value,
                        (double)session.Classroom.Latitude,
                        (double)session.Classroom.Longitude
                    );

                    distanceFromClassroom = (decimal)distance;

                    isLocationValid = distance <= (double)session.Classroom.Tolerance;

                    if (!isLocationValid)
                    {
                        failureReason = $"Sınıf dışında - {distanceFromClassroom:F0}m uzaklıkta";
                    }
                }

                var existingRecord = await _context.AttendanceRecords
                    .FirstOrDefaultAsync(ar =>
                        ar.SessionId == session.Id &&
                        ar.StudentId == studentId);

                var attendanceStatus = isLocationValid ? AttendanceStatus.PresentOnTime : AttendanceStatus.PresentInvalidLocation;

                var (clientIp, clientUa, clientDeviceHash) = Services.AttendanceService.ExtractClientContext(HttpContext);

                if (existingRecord != null)
                {
                    existingRecord.Timestamp = now;
                    existingRecord.IsPresent = false;
                    existingRecord.Status = attendanceStatus;
                    existingRecord.LocationLatitude = dto.Latitude;
                    existingRecord.LocationLongitude = dto.Longitude;
                    existingRecord.DistanceFromClassroom = distanceFromClassroom;
                    existingRecord.IsLocationValid = isLocationValid;
                    existingRecord.IpAddress = clientIp;
                    existingRecord.UserAgent = clientUa;
                    existingRecord.DeviceHash = clientDeviceHash;

                    _context.AttendanceRecords.Update(existingRecord);
                }
                else
                {
                    var attendanceRecord = new AttendanceRecord
                    {
                        SessionId = session.Id,
                        StudentId = studentId,
                        Timestamp = now,
                        IsPresent = false,
                        Status = attendanceStatus,
                        LocationLatitude = dto.Latitude,
                        LocationLongitude = dto.Longitude,
                        DistanceFromClassroom = distanceFromClassroom,
                        IsLocationValid = isLocationValid,
                        IsExcused = false,
                        IpAddress = clientIp,
                        UserAgent = clientUa,
                        DeviceHash = clientDeviceHash,
                    };

                    _context.AttendanceRecords.Add(attendanceRecord);
                }

                await CreateAttendanceAttempt(session.Id, studentId, dto.Latitude, dto.Longitude,
                    isLocationValid, failureReason, distanceFromClassroom, HttpContext);

                await _context.SaveChangesAsync();

                var response = new AttendanceResponseDto
                {
                    Success = true,
                    Message = isLocationValid ?
                        "Yoklama başarıyla kaydedildi." :
                        $"Yoklama kaydedildi ancak konumunuz sınıf dışında ({distanceFromClassroom:F0}m uzaklıkta).",
                    SessionId = session.Id,
                    IsLocationValid = isLocationValid,
                    DistanceFromClassroom = distanceFromClassroom
                };

                return Ok(ApiResponseDto<AttendanceResponseDto>.SuccessResult(response, response.Message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Yoklama girişi sırasında hata");
                return StatusCode(500, ApiResponseDto<AttendanceResponseDto>.ErrorResult("Yoklama işlemi sırasında hata oluştu."));
            }
        }

        [HttpPost("mark")]
        [Authorize(Roles = "Student")]
        public async Task<IActionResult> MarkAttendance([FromBody] MarkAttendanceDto dto)
        {
            try
            {
                var session = await _context.AttendanceSessions
                    .Include(s => s.Classroom)
                    .Include(s => s.Course)
                    .FirstOrDefaultAsync(s => s.Id == dto.SessionId);

                if (session == null)
                    return NotFound(new { message = "Oturum bulunamadı." });

                var now = DateTime.UtcNow;
                if (now < session.StartTime || now > session.EndTime)
                {
                    return BadRequest(new {
                        message = "Yoklama süresi dışındasınız.",
                        startTime = session.StartTime,
                        endTime = session.EndTime,
                        currentTime = now
                    });
                }

                var studentCourse = await _context.StudentCourses
                    .FirstOrDefaultAsync(sc =>
                        sc.StudentId == dto.StudentId &&
                        sc.CourseId == session.CourseId &&
                        sc.IsActive);

                if (studentCourse == null)
                    return BadRequest(new { message = "Bu derse kayıtlı değilsiniz." });

                bool isLocationValid = true;
                decimal? distanceFromClassroom = null;

                if (session.Classroom != null && dto.Latitude.HasValue && dto.Longitude.HasValue)
                {
                    var distance = _locationService.CalculateDistance(
                        (double)dto.Latitude.Value,
                        (double)dto.Longitude.Value,
                        (double)session.Classroom.Latitude,
                        (double)session.Classroom.Longitude
                    );

                    distanceFromClassroom = (decimal)distance;

                    isLocationValid = distance <= (double)session.Classroom.Tolerance;
                }

                var existingRecord = await _context.AttendanceRecords
                    .FirstOrDefaultAsync(ar =>
                        ar.SessionId == dto.SessionId &&
                        ar.StudentId == dto.StudentId);

                var attendanceStatus = isLocationValid ? AttendanceStatus.PresentOnTime : AttendanceStatus.PresentInvalidLocation;

                var (markClientIp, markClientUa, markClientDeviceHash) = Services.AttendanceService.ExtractClientContext(HttpContext);

                if (existingRecord != null)
                {
                    existingRecord.Timestamp = now;
                    existingRecord.IsPresent = false;
                    existingRecord.Status = attendanceStatus;
                    existingRecord.LocationLatitude = dto.Latitude;
                    existingRecord.LocationLongitude = dto.Longitude;
                    existingRecord.DistanceFromClassroom = distanceFromClassroom;
                    existingRecord.IsLocationValid = isLocationValid;
                    existingRecord.IpAddress = markClientIp;
                    existingRecord.UserAgent = markClientUa;
                    existingRecord.DeviceHash = markClientDeviceHash;

                    _context.AttendanceRecords.Update(existingRecord);
                }
                else
                {
                    var attendanceRecord = new AttendanceRecord
                    {
                        SessionId = dto.SessionId,
                        StudentId = dto.StudentId,
                        Timestamp = now,
                        IsPresent = false,
                        Status = attendanceStatus,
                        LocationLatitude = dto.Latitude,
                        LocationLongitude = dto.Longitude,
                        DistanceFromClassroom = distanceFromClassroom,
                        IsLocationValid = isLocationValid,
                        IsExcused = false,
                        IpAddress = markClientIp,
                        UserAgent = markClientUa,
                        DeviceHash = markClientDeviceHash,
                    };

                    _context.AttendanceRecords.Add(attendanceRecord);
                }

                var (markIp, markUa, markDeviceHash) = Services.AttendanceService.ExtractClientContext(HttpContext);
                var attemptRecord = new AttendanceAttempt
                {
                    SessionId = dto.SessionId,
                    StudentId = dto.StudentId,
                    AttemptTime = now,
                    LocationLatitude = dto.Latitude,
                    LocationLongitude = dto.Longitude,
                    DistanceFromClassroom = distanceFromClassroom,
                    IsLocationValid = isLocationValid,
                    IsSuccessful = isLocationValid,
                    FailureReason = !isLocationValid ?
                        $"Sınıf dışında - {distanceFromClassroom:F0}m uzaklıkta" : null,
                    IpAddress = markIp,
                    UserAgent = markUa,
                    DeviceHash = markDeviceHash
                };

                _context.AttendanceAttempts.Add(attemptRecord);
                await _context.SaveChangesAsync();

                var response = new AttendanceResponseDto
                {
                    Success = true,
                    Message = isLocationValid ?
                        "Yoklama başarıyla kaydedildi." :
                        $"Yoklama kaydedildi ancak konumunuz sınıf dışında ({distanceFromClassroom:F0}m uzaklıkta).",
                    IsLocationValid = isLocationValid,
                    DistanceFromClassroom = distanceFromClassroom,
                    Timestamp = now,
                    SessionInfo = new SessionInfoDto
                    {
                        SessionId = session.Id,
                        CourseName = session.Course?.CourseName,
                        ClassroomName = session.Classroom?.Name,
                        StartTime = _timeService.ToLocalTime(session.StartTime),
                        EndTime = _timeService.ToLocalTime(session.EndTime)
                    }
                };

                return Ok(response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Yoklama kaydı oluşturulurken hata oluştu.");
                return StatusCode(500, new {
                    message = "Yoklama kaydı oluşturulurken hata oluştu.",
                    error = "Sunucu hatasi."
                });
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("teacher-courses-status/{teacherId}")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<AttendanceSessionDto>>>> GetTeacherCoursesWithStatus(int teacherId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = User.FindFirstValue(ClaimTypes.Role);

                if (userRole == "Teacher" && currentUserId != teacherId)
                {
                    return Forbid();
                }

                var result = await _attendanceService.GetTeacherCoursesWithStatusAsync(teacherId);

                return Ok(ApiResponseDto<List<AttendanceSessionDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error in GetTeacherCoursesWithStatus: {ex.Message}");
                return StatusCode(500, ApiResponseDto<List<AttendanceSessionDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("student-history/{studentId}/{courseId}")]
        [Authorize(Roles = "Student,Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<StudentAttendanceDto>>>> GetStudentAttendanceHistory(int studentId, int courseId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = User.FindFirstValue(ClaimTypes.Role);

                if (userRole == "Student" && currentUserId != studentId)
                {
                    return Forbid();
                }

                var result = await _attendanceService.GetStudentAttendanceHistoryAsync(studentId, courseId);

                return Ok(ApiResponseDto<List<StudentAttendanceDto>>.SuccessResult(result));
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(ApiResponseDto<List<StudentAttendanceDto>>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error in GetStudentAttendanceHistory: {ex.Message}");
                return StatusCode(500, ApiResponseDto<List<StudentAttendanceDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("student/{studentId}")]
        [Authorize]
        public async Task<IActionResult> GetStudentAllAttendanceHistory(
            int studentId,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 50,
            [FromQuery] int? semesterId = null)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = User.FindFirstValue(ClaimTypes.Role);

                if (userRole == "Student" && currentUserId != studentId)
                    return Forbid();

                if (page < 1) page = 1;
                if (pageSize < 1 || pageSize > 200) pageSize = 50;

                var baseQuery = _context.AttendanceRecords
                    .AsNoTracking()
                    .Where(ar => ar.StudentId == studentId);

                if (semesterId.HasValue)
                {
                    baseQuery = baseQuery.Where(ar => ar.Session != null && ar.Session.SemesterId == semesterId.Value);
                }

                var totalCount = await baseQuery.CountAsync();

                var records = await baseQuery
                    .OrderByDescending(ar => ar.Session != null ? ar.Session.StartTime : DateTime.MinValue)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .Select(ar => new StudentAttendanceDto
                    {
                        Id = ar.Id,
                        SessionId = ar.SessionId,
                        CourseName = ar.Session != null && ar.Session.Course != null ? ar.Session.Course.CourseName : string.Empty,
                        CourseCode = ar.Session != null && ar.Session.Course != null ? ar.Session.Course.CourseCode : string.Empty,
                        SessionDate = ar.Session != null ? ar.Session.StartTime.Date : DateTime.MinValue,
                        SessionType = ar.Session != null ? ar.Session.SessionType ?? string.Empty : string.Empty,
                        ClassroomName = ar.Session != null && ar.Session.Classroom != null ? ar.Session.Classroom.Name : string.Empty,
                        BuildingName = ar.Session != null && ar.Session.Classroom != null ? ar.Session.Classroom.BuildingName : string.Empty,
                        IsPresent = ar.IsPresent,
                        IsLocationValid = ar.IsLocationValid,
                        DistanceFromClassroom = ar.DistanceFromClassroom,
                        Timestamp = ar.Timestamp,
                        IsExcused = ar.IsExcused,
                        AttendanceStatus = ar.IsExcused ? "Excused" : ar.IsPresent ? "Present" : "Absent",
                        IpAddress = ar.IpAddress,
                        UserAgent = ar.UserAgent,
                        DeviceHash = ar.DeviceHash,
                    })
                    .ToListAsync();

                return Ok(new { success = true, data = records, totalCount, page, pageSize });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex,
                    "Yoklama geçmişi alınırken hata oluştu. StudentId={StudentId} ExceptionType={ExceptionType} Inner={Inner}",
                    studentId, ex.GetType().Name, ex.InnerException?.Message);
                return StatusCode(500, new {
                    success = false,
                    message = "Yoklama geçmişi alınırken hata oluştu.",
                    error = "Sunucu hatasi."
                });
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("student/{studentId}/pending-attendance")]
        [Authorize(Roles = "Student,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<IActionResult> GetStudentPendingAttendance(int studentId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = User.FindFirstValue(ClaimTypes.Role);
                if (userRole == "Student" && currentUserId != studentId)
                {
                    return Forbid();
                }

                var now = _timeService.GetNow();
                var startOfDay = now.Date;
                var endOfDay = startOfDay.AddDays(1);

                var pending = await _context.AttendanceRecords
                    .AsNoTracking()
                    .Include(ar => ar.Session)
                        .ThenInclude(s => s.Course)
                    .Include(ar => ar.Session.Classroom)
                    .Where(ar => ar.StudentId == studentId
                                 && ar.Timestamp >= startOfDay
                                 && ar.Timestamp < endOfDay
                                 && ar.Session.IsActive
                                 && !ar.Session.IsFinalized)
                    .OrderByDescending(ar => ar.Timestamp)
                    .Select(ar => new
                    {
                        recordId = ar.Id,
                        sessionId = ar.SessionId,
                        courseCode = ar.Session.Course.CourseCode,
                        courseName = ar.Session.Course.CourseName,
                        classroomName = ar.Session.Classroom != null ? ar.Session.Classroom.Name : "",
                        sessionType = ar.Session.SessionType,
                        scannedAt = ar.Timestamp,
                        sessionEndTime = ar.Session.EndTime,
                        isLocationValid = ar.IsLocationValid,
                        distanceFromClassroom = ar.DistanceFromClassroom,
                    })
                    .FirstOrDefaultAsync();

                return Ok(new { success = true, data = pending });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Bekleyen yoklama bilgisi alınırken hata oluştu.");
                return StatusCode(500, new { success = false, message = "Sunucu hatası" });
            }
        }

        [HttpPost("end-session/{sessionId}")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<string>>> EndAttendanceSession(int sessionId)
        {
            try
            {
                var teacherId = GetCurrentUserId();

                var result = await _attendanceService.EndAttendanceSessionAsync(sessionId, teacherId);

                if (result)
                {
                    await _auditLogService.LogAsync(AuditActions.SessionEnded, teacherId,
                        $"Yoklama sonlandırıldı: Oturum #{sessionId}",
                        HttpContext, entityType: "AttendanceSession", entityId: sessionId);

                    return Ok(ApiResponseDto<string>.SuccessResult("success", "Yoklama oturumu sonlandırıldı."));
                }

                return NotFound(ApiResponseDto<string>.ErrorResult("Oturum bulunamadı veya sonlandırma yetkiniz yok."));
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(ApiResponseDto<string>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error in EndAttendanceSession: {ex.Message}");
                return StatusCode(500, ApiResponseDto<string>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpPost("session/{sessionId}/refresh-qr")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<AttendanceSessionDto>>> RefreshQRCode(int sessionId)
        {
            try
            {
                var teacherId = GetCurrentUserId();

                var result = await _attendanceService.RefreshQRCodeAsync(sessionId, teacherId);

                return Ok(new ApiResponseDto<AttendanceSessionDto>
                {
                    Success = true,
                    Message = "QR kod başarıyla yenilendi",
                    Data = result
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "QR kod yenileme yetki hatası: SessionId={SessionId}", sessionId);
                return StatusCode(403, new ApiResponseDto<AttendanceSessionDto>
                {
                    Success = false,
                    Message = "Sunucu hatasi."
                });
            }
            catch (InvalidOperationException ex)
            {
                _logger.LogWarning(ex, "QR kod yenileme geçersiz işlem: SessionId={SessionId}", sessionId);
                return BadRequest(new ApiResponseDto<AttendanceSessionDto>
                {
                    Success = false,
                    Message = "Sunucu hatasi."
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "QR kod yenileme hatası: SessionId={SessionId}", sessionId);
                return StatusCode(500, new ApiResponseDto<AttendanceSessionDto>
                {
                    Success = false,
                    Message = "Sunucu hatasi."
                });
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("upcoming-sessions")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<UpcomingSessionDto>>>> GetUpcomingSessions()
        {
            try
            {
                var teacherId = GetCurrentUserId();
                var result = await _attendanceService.GetUpcomingSessionsAsync(teacherId);

                return Ok(ApiResponseDto<List<UpcomingSessionDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Yaklaşan oturumlar alınırken hata");
                return StatusCode(500, ApiResponseDto<List<UpcomingSessionDto>>.ErrorResult(
                    "Sunucu hatası"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("upcoming-exams")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<UpcomingExamSessionDto>>>> GetUpcomingExams()
        {
            try
            {
                var teacherId = GetCurrentUserId();
                var now = _timeService.GetNow();
                var horizon = now.AddDays(14);

                var exams = await _context.ExamSessions
                    .AsNoTracking()
                    .Include(e => e.Classroom)
                    .Include(e => e.Course)
                    .Where(e => e.IsActive
                                && (e.TeacherId == teacherId || e.Course!.TeacherId == teacherId)
                                && e.EndDateTime >= now
                                && e.StartDateTime <= horizon)
                    .OrderBy(e => e.StartDateTime)
                    .ToListAsync();

                var examIds = exams.Select(e => e.Id).ToList();
                var activeAttendances = await _context.AttendanceSessions
                    .AsNoTracking()
                    .Where(a => a.IsActive && a.ExamSessionId.HasValue && examIds.Contains(a.ExamSessionId.Value))
                    .Select(a => new { a.Id, a.ExamSessionId, a.IsFinalized })
                    .ToListAsync();

                var result = exams.Select(e =>
                {
                    var startLocal = _timeService.ToLocalTime(e.StartDateTime);
                    var endLocal = _timeService.ToLocalTime(e.EndDateTime);
                    var minutesUntil = (startLocal - now).TotalMinutes;
                    var active = activeAttendances.FirstOrDefault(a => a.ExamSessionId == e.Id && !a.IsFinalized);

                    return new UpcomingExamSessionDto
                    {
                        ExamSessionId = e.Id,
                        CourseId = e.CourseId,
                        CourseName = e.Course?.CourseName ?? "",
                        CourseCode = e.Course?.CourseCode ?? "",
                        ClassroomName = e.Classroom?.Name,
                        BuildingName = e.Classroom?.BuildingName,
                        ExamType = e.ExamType,
                        ExamTypeName = e.ExamType switch
                        {
                            "Midterm" => "Vize",
                            "Final" => "Final",
                            "Makeup" => "Bütünleme",
                            _ => e.ExamType,
                        },
                        StartDateTime = startLocal,
                        EndDateTime = endLocal,
                        DurationMinutes = (int)Math.Round((endLocal - startLocal).TotalMinutes),
                        IsReady = minutesUntil <= 30 && endLocal >= now,
                        MinutesUntilStart = minutesUntil,
                        HasActiveSession = active != null,
                        ActiveSessionId = active?.Id,
                        Notes = e.Notes,
                    };
                }).ToList();

                return Ok(ApiResponseDto<List<UpcomingExamSessionDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Yaklaşan sınavlar alınırken hata");
                return StatusCode(500, ApiResponseDto<List<UpcomingExamSessionDto>>.ErrorResult(
                    "Sunucu hatası"));
            }
        }

        [HttpPost("start-from-template")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<AttendanceSessionDto>>> StartFromTemplate([FromBody] StartAttendanceDto startDto)
        {
            try
            {
                var teacherId = GetCurrentUserId();

                if (startDto.SessionTemplateId <= 0)
                {
                    return BadRequest(ApiResponseDto<AttendanceSessionDto>.ErrorResult(
                        "Geçersiz oturum şablonu ID."));
                }

                if (startDto.DurationMinutes < 5 || startDto.DurationMinutes > 120)
                {
                    return BadRequest(ApiResponseDto<AttendanceSessionDto>.ErrorResult(
                        "Yoklama süresi 5 ile 120 dakika arasında olmalıdır."));
                }

                var result = await _attendanceService.StartAttendanceFromTemplateAsync(
                    startDto.SessionTemplateId,
                    teacherId,
                    startDto.DurationMinutes
                );

                return Ok(ApiResponseDto<AttendanceSessionDto>.SuccessResult(
                    result,
                    "Yoklama oturumu başarıyla başlatıldı."));
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(ApiResponseDto<AttendanceSessionDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<AttendanceSessionDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(ApiResponseDto<AttendanceSessionDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Template ile yoklama başlatma hatası");
                return StatusCode(500, ApiResponseDto<AttendanceSessionDto>.ErrorResult(
                    "Sunucu hatası"));
            }
        }

        [HttpPost("start-block")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<BlockAttendanceSessionDto>>> StartBlock(
            [FromBody] StartBlockAttendanceDto dto)
        {
            try
            {
                var teacherId = GetCurrentUserId();
                var result = await _attendanceService.StartBlockAttendanceAsync(
                    teacherId, dto.SessionTemplateIds, dto.DurationMinutes);
                return Ok(ApiResponseDto<BlockAttendanceSessionDto>.SuccessResult(
                    result, "Blok yoklama başarıyla başlatıldı."));
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(ApiResponseDto<BlockAttendanceSessionDto>.ErrorResult(ex.Message));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<BlockAttendanceSessionDto>.ErrorResult(ex.Message));
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(ApiResponseDto<BlockAttendanceSessionDto>.ErrorResult(ex.Message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Blok yoklama başlatma hatası");
                return StatusCode(500, ApiResponseDto<BlockAttendanceSessionDto>.ErrorResult(
                    "Blok yoklama başlatılırken bir hata oluştu."));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("session/{sessionId}/block-members")]
        [Authorize]
        public async Task<ActionResult<ApiResponseDto<List<BlockMemberDto>>>> GetBlockMembers(int sessionId)
        {
            try
            {
                var members = await _attendanceService.GetBlockMembersAsync(sessionId);
                return Ok(ApiResponseDto<List<BlockMemberDto>>.SuccessResult(
                    members, "Blok üyeleri getirildi."));
            }
            catch (ArgumentException ex)
            {
                return NotFound(ApiResponseDto<List<BlockMemberDto>>.ErrorResult(ex.Message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Block members getirme hatası, sessionId={SessionId}", sessionId);
                return StatusCode(500, ApiResponseDto<List<BlockMemberDto>>.ErrorResult(
                    "Blok üyeleri alınırken bir hata oluştu."));
            }
        }

        [HttpPost("start-exam-session")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<AttendanceSessionDto>>> StartExamAttendanceSession([FromBody] StartExamAttendanceDto dto)
        {
            try
            {
                var currentUserId = GetCurrentUserId();

                var examSession = await _context.ExamSessions
                    .Include(e => e.Course)
                        .ThenInclude(c => c!.Teacher)
                    .Include(e => e.Classroom)
                    .Include(e => e.Teacher)
                    .FirstOrDefaultAsync(e => e.Id == dto.ExamSessionId && e.IsActive);

                if (examSession == null)
                {
                    return NotFound(ApiResponseDto<AttendanceSessionDto>.ErrorResult(
                        "Sınav oturumu bulunamadı."));
                }

                var resolvedTeacherId = examSession.TeacherId ?? examSession.Course!.TeacherId;
                if (!resolvedTeacherId.HasValue)
                {
                    return BadRequest(ApiResponseDto<AttendanceSessionDto>.ErrorResult(
                        "Sınav oturumu için gözetmen veya ders öğretmeni bulunamadı."));
                }
                var teacherId = resolvedTeacherId.Value;

                var userRole = User.FindFirstValue(ClaimTypes.Role);
                if (userRole == "Teacher" && currentUserId != teacherId)
                {
                    return Forbid();
                }

                var result = await _attendanceService.StartAttendanceSessionAsync(
                    examSession.CourseId,
                    teacherId,
                    examSession.ClassroomId,
                    dto.DurationMinutes
                );

                var attendanceSession = await _context.AttendanceSessions
                    .FirstOrDefaultAsync(s => s.Id == result.Id);

                if (attendanceSession != null)
                {
                    attendanceSession.ExamSessionId = examSession.Id;
                    attendanceSession.ExamType = examSession.ExamType;
                    attendanceSession.SemesterId = examSession.SemesterId;
                    await _context.SaveChangesAsync();
                }

                _logger.LogInformation(
                    "[StartExamSession] Sınav yoklaması başlatıldı - ExamSessionId: {ExamSessionId}, AttendanceSessionId: {AttendanceSessionId}, ExamType: {ExamType}",
                    examSession.Id, result.Id, examSession.ExamType);

                await _auditLogService.LogAsync(AuditActions.SessionStarted, currentUserId,
                    $"Sınav yoklaması başlatıldı: {examSession.Course!.CourseName} - {examSession.ExamTypeName} - Oturum #{result.Id}",
                    HttpContext, entityType: "AttendanceSession", entityId: result.Id);

                return Ok(ApiResponseDto<AttendanceSessionDto>.SuccessResult(
                    result,
                    $"{examSession.ExamTypeName} sınav yoklaması başarıyla başlatıldı."));
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning(ex, "[StartExamSession] UnauthorizedAccessException: {Message}", ex.Message);
                return Unauthorized(ApiResponseDto<AttendanceSessionDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning(ex, "[StartExamSession] ArgumentException: {Message}", ex.Message);
                return BadRequest(ApiResponseDto<AttendanceSessionDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (InvalidOperationException ex)
            {
                _logger.LogWarning(ex, "[StartExamSession] InvalidOperationException: {Message}", ex.Message);
                return Conflict(ApiResponseDto<AttendanceSessionDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[StartExamSession] Exception: {Message}", ex.Message);
                return StatusCode(500, ApiResponseDto<AttendanceSessionDto>.ErrorResult(
                    "Sunucu hatası: Sınav yoklaması başlatılamadı."));
            }
        }

        [HttpGet("session/{sessionId}/live")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        [OutputCache(PolicyName = "LiveSession5s")]
        public async Task<ActionResult<ApiResponseDto<LiveSessionDto>>> GetSessionLive(int sessionId, CancellationToken cancellationToken = default)
        {
            try
            {
                var teacherId = GetCurrentUserId();
                var result = await _attendanceService.GetSessionLiveAsync(sessionId, teacherId);
                return Ok(ApiResponseDto<LiveSessionDto>.SuccessResult(result));
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(ApiResponseDto<LiveSessionDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponseDto<LiveSessionDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Canlı oturum bilgisi alınırken hata. SessionId: {SessionId}", sessionId);
                return StatusCode(500, ApiResponseDto<LiveSessionDto>.ErrorResult(
                    "Sunucu hatası"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("teacher/{teacherId}/sessions")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<PaginatedResponseDto<TeacherSessionHistoryItemDto>>>> GetTeacherSessions(
            int teacherId,
            [FromQuery] int? courseId = null,
            [FromQuery] DateTime? startDate = null,
            [FromQuery] DateTime? endDate = null,
            [FromQuery] string? status = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            CancellationToken cancellationToken = default)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = User.FindFirstValue(ClaimTypes.Role);
                if (userRole == "Teacher" && currentUserId != teacherId)
                    return Forbid();

                if (page < 1) page = 1;
                if (pageSize < 1 || pageSize > 100) pageSize = 20;

                var q = _context.AttendanceSessions
                    .AsNoTracking()
                    .Where(s => s.TeacherId == teacherId);

                if (courseId.HasValue)
                    q = q.Where(s => s.CourseId == courseId.Value);
                if (startDate.HasValue)
                    q = q.Where(s => s.StartTime >= startDate.Value);
                if (endDate.HasValue)
                    q = q.Where(s => s.StartTime <= endDate.Value);
                if (!string.IsNullOrEmpty(status) && status != "all")
                {
                    q = status switch
                    {
                        "active" => q.Where(s => s.IsActive),
                        "finalized" => q.Where(s => s.IsFinalized),
                        "completed" => q.Where(s => !s.IsActive && !s.IsFinalized),
                        _ => q,
                    };
                }

                q = q.OrderByDescending(s => s.StartTime);
                var totalCount = await q.CountAsync(cancellationToken);

                var enrollments = await _context.StudentCourses
                    .Where(sc => sc.IsActive)
                    .GroupBy(sc => sc.CourseId)
                    .Select(g => new { CourseId = g.Key, Count = g.Count() })
                    .ToDictionaryAsync(x => x.CourseId, x => x.Count);

                var rows = await q
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .Select(s => new
                    {
                        s.Id,
                        s.CourseId,
                        s.StartTime,
                        s.EndTime,
                        s.SessionType,
                        s.IsActive,
                        s.IsFinalized,
                        s.ExamType,
                        CourseCode = s.Course != null ? s.Course.CourseCode : string.Empty,
                        CourseName = s.Course != null ? s.Course.CourseName : string.Empty,
                        ClassroomName = s.Classroom != null ? s.Classroom.Name : string.Empty,
                        PresentCount = s.AttendanceRecords.Count(r => r.IsPresent),
                        ExcusedCount = s.AttendanceRecords.Count(r => r.IsExcused)
                    })
                    .ToListAsync();

                var items = rows.Select(s =>
                {
                    var totalEnrolled = enrollments.TryGetValue(s.CourseId, out var e) ? e : 0;
                    var absent = Math.Max(0, totalEnrolled - s.PresentCount);
                    var rate = totalEnrolled > 0
                        ? Math.Round((double)s.PresentCount / totalEnrolled * 100.0, 1)
                        : 0.0;
                    return new TeacherSessionHistoryItemDto
                    {
                        SessionId = s.Id,
                        CourseId = s.CourseId,
                        CourseCode = s.CourseCode,
                        CourseName = s.CourseName,
                        ClassroomName = s.ClassroomName,
                        SessionDate = _timeService.ToLocalTime(s.StartTime),
                        StartTime = _timeService.ToLocalTime(s.StartTime).ToString("HH:mm"),
                        EndTime = _timeService.ToLocalTime(s.EndTime).ToString("HH:mm"),
                        SessionType = s.SessionType ?? string.Empty,
                        TotalEnrolled = totalEnrolled,
                        PresentCount = s.PresentCount,
                        AbsentCount = absent,
                        ExcusedCount = s.ExcusedCount,
                        AttendanceRate = rate,
                        IsActive = s.IsActive,
                        IsFinalized = s.IsFinalized,
                        ExamType = s.ExamType?.ToString(),
                    };
                }).ToList();

                var result = new PaginatedResponseDto<TeacherSessionHistoryItemDto>
                {
                    Items = items,
                    TotalCount = totalCount,
                    Page = page,
                    PageSize = pageSize,
                };
                return Ok(ApiResponseDto<PaginatedResponseDto<TeacherSessionHistoryItemDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Öğretmen oturum geçmişi alınırken hata. TeacherId: {TeacherId}", teacherId);
                return StatusCode(500, ApiResponseDto<PaginatedResponseDto<TeacherSessionHistoryItemDto>>.ErrorResult(
                    "Sunucu hatası"));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("session/{sessionId}/detail")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<SessionDetailDto>>> GetSessionDetail(int sessionId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = User.FindFirstValue(ClaimTypes.Role);

                var session = await _context.AttendanceSessions
                    .AsNoTracking()
                    .Include(s => s.Course)
                    .Include(s => s.Classroom)
                    .Include(s => s.AttendanceRecords)
                        .ThenInclude(r => r.Student)
                    .Include(s => s.AttendanceRecords)
                        .ThenInclude(r => r.Excuse)
                    .Include(s => s.AttendanceRecords)
                        .ThenInclude(r => r.MarkedBy)
                    .FirstOrDefaultAsync(s => s.Id == sessionId);

                if (session == null)
                    return NotFound(ApiResponseDto<SessionDetailDto>.ErrorResult("Oturum bulunamadı"));

                if (userRole == "Teacher" && session.TeacherId != currentUserId)
                    return Forbid();

                var enrolledStudents = await _context.StudentCourses
                    .Include(sc => sc.Student)
                    .Where(sc => sc.CourseId == session.CourseId && sc.IsActive)
                    .Select(sc => sc.Student!)
                    .ToListAsync();

                var recordByStudentId = session.AttendanceRecords
                    .Where(r => r.Student != null)
                    .ToDictionary(r => r.StudentId);

                var records = enrolledStudents.Select(s =>
                {
                    if (recordByStudentId.TryGetValue(s.Id, out var rec))
                    {
                        return new SessionDetailRecordDto
                        {
                            StudentId = s.Id,
                            StudentNumber = s.StudentNumber ?? string.Empty,
                            FullName = $"{s.FirstName} {s.LastName}".Trim(),
                            Status = (int)rec.Status,
                            StatusText = rec.Status.ToString(),
                            IsPresent = rec.IsPresent,
                            IsExcused = rec.IsExcused,
                            IsLocationValid = rec.IsLocationValid,
                            CheckinTime = _timeService.ToLocalTime(rec.Timestamp),
                            DistanceFromClassroom = rec.DistanceFromClassroom,
                            ExcuseReason = rec.Excuse?.Reason,
                            MarkSource = rec.MarkSource.ToString(),
                            MarkedByName = rec.MarkedBy != null
                                ? $"{rec.MarkedBy.FirstName} {rec.MarkedBy.LastName}".Trim()
                                : null,
                            IpAddress = rec.IpAddress,
                            UserAgent = rec.UserAgent,
                            DeviceHash = rec.DeviceHash,
                            ProfilePhotoUpdatedAt = s.ProfilePhotoUpdatedAt,
                        };
                    }
                    return new SessionDetailRecordDto
                    {
                        StudentId = s.Id,
                        StudentNumber = s.StudentNumber ?? string.Empty,
                        FullName = $"{s.FirstName} {s.LastName}".Trim(),
                        Status = (int)AttendanceStatus.Absent,
                        StatusText = AttendanceStatus.Absent.ToString(),
                        IsPresent = false,
                        IsExcused = false,
                        IsLocationValid = false,
                        CheckinTime = null,
                        DistanceFromClassroom = null,
                        ExcuseReason = null,
                        MarkSource = "Qr",
                        MarkedByName = null,
                        ProfilePhotoUpdatedAt = s.ProfilePhotoUpdatedAt,
                    };
                }).OrderBy(r => r.StudentNumber).ToList();

                var presentCount = records.Count(r => r.IsPresent);
                var excusedCount = records.Count(r => r.IsExcused);
                var totalEnrolled = enrolledStudents.Count;
                var absentCount = Math.Max(0, totalEnrolled - presentCount);
                var rate = totalEnrolled > 0
                    ? Math.Round((double)presentCount / totalEnrolled * 100.0, 1)
                    : 0.0;

                var result = new SessionDetailDto
                {
                    Session = new TeacherSessionHistoryItemDto
                    {
                        SessionId = session.Id,
                        CourseId = session.CourseId,
                        CourseCode = session.Course?.CourseCode ?? string.Empty,
                        CourseName = session.Course?.CourseName ?? string.Empty,
                        ClassroomName = session.Classroom?.Name ?? string.Empty,
                        SessionDate = _timeService.ToLocalTime(session.StartTime),
                        StartTime = _timeService.ToLocalTime(session.StartTime).ToString("HH:mm"),
                        EndTime = _timeService.ToLocalTime(session.EndTime).ToString("HH:mm"),
                        SessionType = session.SessionType ?? string.Empty,
                        TotalEnrolled = totalEnrolled,
                        PresentCount = presentCount,
                        AbsentCount = absentCount,
                        ExcusedCount = excusedCount,
                        AttendanceRate = rate,
                        IsActive = session.IsActive,
                        IsFinalized = session.IsFinalized,
                        ExamType = session.ExamType?.ToString(),
                    },
                    Records = records,
                };
                return Ok(ApiResponseDto<SessionDetailDto>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Oturum detayı alınırken hata. SessionId: {SessionId}", sessionId);
                return StatusCode(500, ApiResponseDto<SessionDetailDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpPost("{sessionId}/refresh-qr")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<RefreshQrResultDto>>> RefreshQrSimple(int sessionId)
        {
            try
            {
                var teacherId = GetCurrentUserId();
                var result = await _attendanceService.RefreshQrCodeSimpleAsync(sessionId, teacherId);

                if (!result.Success)
                {
                    return BadRequest(ApiResponseDto<RefreshQrResultDto>.ErrorResult(result.ErrorMessage ?? "Hata oluştu"));
                }

                return Ok(ApiResponseDto<RefreshQrResultDto>.SuccessResult(result, "QR kod yenilendi"));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "QR kod yenileme hatası: SessionId={SessionId}", sessionId);
                return StatusCode(500, ApiResponseDto<RefreshQrResultDto>.ErrorResult(
                    "Sunucu hatası"));
            }
        }

        [HttpPost("{sessionId}/auto-refresh")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<bool>>> SetAutoRefresh(
            int sessionId, [FromBody] SetAutoRefreshDto dto)
        {
            try
            {
                var teacherId = GetCurrentUserId();
                await _attendanceService.SetAutoRefreshAsync(sessionId, teacherId, dto.Enabled);
                return Ok(ApiResponseDto<bool>.SuccessResult(dto.Enabled,
                    dto.Enabled ? "Otomatik yenileme aktif." : "Otomatik yenileme pasif."));
            }
            catch (UnauthorizedAccessException ex)
            {
                return StatusCode(403, ApiResponseDto<bool>.ErrorResult(ex.Message));
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(ApiResponseDto<bool>.ErrorResult(ex.Message));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponseDto<bool>.ErrorResult(ex.Message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SetAutoRefresh hatası: SessionId={SessionId}", sessionId);
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpPost("session/{sessionId}/finalize")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<IActionResult> FinalizeSession(int sessionId, [FromBody] FinalizeAttendanceDto dto)
        {
            try
            {
                var teacherId = GetCurrentUserId();
                var result = await _attendanceService.FinalizeAttendanceAsync(sessionId, teacherId, dto);

                await _auditLogService.LogAsync(AuditActions.SessionFinalized, teacherId,
                    $"Yoklama sonuçlandırıldı: Oturum #{sessionId} - Onaylanan: {result.VerifiedCount}, Reddedilen: {result.RejectedCount}, Devamsız: {result.AbsentCount}",
                    HttpContext, entityType: "AttendanceSession", entityId: sessionId);

                return Ok(ApiResponseDto<object>.SuccessResult(
                    new
                    {
                        verifiedCount = result.VerifiedCount,
                        rejectedCount = result.RejectedCount,
                        absentCount = result.AbsentCount
                    },
                    "Yoklama başarıyla sonuçlandırıldı."
                ));
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(ApiResponseDto<object>.ErrorResult("Sunucu hatasi."));
            }
            catch (UnauthorizedAccessException ex)
            {
                return Forbid();
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponseDto<object>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Yoklama sonuçlandırma sırasında hata: SessionId={SessionId}", sessionId);
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("İşlem sırasında hata oluştu."));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("student/{studentId}/unexcused")]
        [Authorize(Roles = "Student,Admin")]
        public async Task<ActionResult<ApiResponseDto<List<AttendanceRecordDto>>>> GetStudentUnexcusedRecords(int studentId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = User.FindFirstValue(ClaimTypes.Role);

                if (userRole == "Student" && currentUserId != studentId)
                {
                    return Forbid();
                }

                var records = await _attendanceService.GetStudentUnexcusedAttendanceRecordsAsync(studentId);

                return Ok(ApiResponseDto<List<AttendanceRecordDto>>.SuccessResult(records));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error in GetStudentUnexcusedRecords: {ex.Message}");
                return StatusCode(500, ApiResponseDto<List<AttendanceRecordDto>>.ErrorResult("Kayıtlar getirilirken hata oluştu."));
            }
        }

        [OutputCache(PolicyName = "AuthScoped30s")]
        [HttpGet("attempts/{sessionId}/{studentId}")]
        [Authorize]
        public async Task<IActionResult> GetAttendanceAttempts(int sessionId, int studentId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = User.FindFirstValue(ClaimTypes.Role);

                if (userRole == "Student" && currentUserId != studentId)
                {
                    return Forbid();
                }

                var attempts = await _context.AttendanceAttempts
                    .Where(aa => aa.SessionId == sessionId && aa.StudentId == studentId)
                    .OrderBy(aa => aa.AttemptTime)
                    .Select(aa => new AttendanceAttemptDto
                    {
                        Id = aa.Id,
                        AttemptTime = aa.AttemptTime,
                        LocationLatitude = aa.LocationLatitude,
                        LocationLongitude = aa.LocationLongitude,
                        DistanceFromClassroom = aa.DistanceFromClassroom,
                        IsLocationValid = aa.IsLocationValid,
                        IsSuccessful = aa.IsSuccessful,
                        FailureReason = aa.FailureReason,
                        IpAddress = aa.IpAddress,
                        UserAgent = aa.UserAgent,
                        DeviceHash = aa.DeviceHash
                    })
                    .ToListAsync();

                return Ok(new { success = true, data = attempts });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Yoklama denemeleri alınırken hata oluştu.");
                return StatusCode(500, new {
                    success = false,
                    message = "Yoklama denemeleri alınırken hata oluştu.",
                    error = "Sunucu hatasi."
                });
            }
        }

        private async Task CreateAttendanceAttempt(int sessionId, int studentId,
            decimal? latitude, decimal? longitude, bool isSuccessful,
            string failureReason, decimal? distance, HttpContext? httpContext = null)
        {
            var (ip, ua, deviceHash) = Services.AttendanceService.ExtractClientContext(httpContext);
            var attempt = new AttendanceAttempt
            {
                SessionId = sessionId,
                StudentId = studentId,
                AttemptTime = DateTime.UtcNow,
                LocationLatitude = latitude,
                LocationLongitude = longitude,
                DistanceFromClassroom = distance,
                IsLocationValid = isSuccessful,
                IsSuccessful = isSuccessful,
                FailureReason = failureReason,
                IpAddress = ip,
                UserAgent = ua,
                DeviceHash = deviceHash
            };

            _context.AttendanceAttempts.Add(attempt);
            await _context.SaveChangesAsync();
        }

        private static string DetermineAttendanceStatus(AttendanceRecord ar)
        {
            if (ar.IsExcused)
                return "Mazeretli";
            
            if (!ar.IsPresent)
                return "Katılmadı";
            
            if (!ar.IsLocationValid)
                return $"Sınıf Dışında ({ar.DistanceFromClassroom:F0}m)";
            
            return "Katıldı";
        }


        [HttpPut("admin/bulk-update-status")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> AdminBulkUpdateStatus([FromBody] AdminBulkUpdateAttendanceDto dto)
        {
            try
            {
                var adminId = GetCurrentUserId();
                var result = await _attendanceService.AdminBulkUpdateAttendanceAsync(dto, adminId);

                await _auditLogService.LogAsync(
                    AuditActions.AttendanceStatusUpdatedByAdmin,
                    adminId,
                    $"SessionId={dto.SessionId}, Updated={result.UpdatedCount}, Failed={result.FailedCount}",
                    HttpContext,
                    entityType: "AttendanceSession",
                    entityId: dto.SessionId);

                return Ok(new { success = true, data = result, message = $"{result.UpdatedCount} yoklama kaydı güncellendi." });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { success = false, message = "Sunucu hatasi." });
            }
            catch (UnauthorizedAccessException ex)
            {
                return StatusCode(403, new { success = false, message = "Sunucu hatasi." });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { success = false, message = "Sunucu hatasi." });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Admin yoklama güncelleme hatası");
                return StatusCode(500, new { success = false, message = "Yoklama güncelleme sırasında bir hata oluştu." });
            }
        }
    }
}
