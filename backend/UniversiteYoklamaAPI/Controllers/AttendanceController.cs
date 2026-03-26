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

                // Validasyon kontrolleri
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

                // SessionTemplate'den ders ve sınıf bilgilerini al
                var sessionTemplate = await _context.SessionTemplates
                    .Include(st => st.Course)
                    .Include(st => st.Classroom)
                    .FirstOrDefaultAsync(st => st.Id == startDto.SessionTemplateId);

                if (sessionTemplate == null)
                {
                    return NotFound(ApiResponseDto<AttendanceSessionDto>.ErrorResult(
                        "Oturum şablonu bulunamadı."));
                }

                // Öğretmen bu derse yetkili mi kontrol et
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
        public async Task<ActionResult<ApiResponseDto<AttendanceRecordDto>>> SubmitAttendance([FromBody] SubmitAttendanceDto submitDto)
        {
            try
            {
                var studentId = GetCurrentUserId();

                _logger.LogInformation($"[SubmitAttendance] StudentId: {studentId}, QRData length: {submitDto.QrCodeData?.Length ?? 0}");

                var result = await _attendanceService.SubmitAttendanceAsync(submitDto, studentId);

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

        /// <summary>
        /// Öğrenci: Oturum kodu ile yoklama girişi yap
        /// </summary>
        [HttpPost("submit-with-code")]
        [Authorize(Roles = "Student")]
        public async Task<ActionResult<AttendanceResponseDto>> SubmitAttendanceWithCode([FromBody] AttendanceSubmitDto dto)
        {
            try
            {
                var studentId = GetCurrentUserId();

                // Session kontrolü
                AttendanceSession? session;

                if (dto.SessionId > 0)
                {
                    // Öncelikle SessionId ile ara
                    session = await _context.AttendanceSessions
                        .Include(s => s.Course)
                        .Include(s => s.Classroom)
                        .FirstOrDefaultAsync(s => s.Id == dto.SessionId && s.IsActive);
                }
                else
                {
                    // SessionId yoksa SessionCode ile ara (QR parse fallback)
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

                // Oturum kodu kontrolü
                if (session.SessionCode != dto.SessionCode)
                {
                    // Başarısız deneme kaydı oluştur
                    await CreateAttendanceAttempt(dto.SessionId, studentId, dto.Latitude, dto.Longitude,
                        false, "Hatalı oturum kodu", null);

                    return BadRequest(ApiResponseDto<AttendanceResponseDto>.ErrorResult("Hatalı oturum kodu."));
                }

                // ✅ FIX: Use DateTime.UtcNow for timezone safety
                // Yoklama süresi kontrolü
                var now = DateTime.UtcNow;
                if (now < session.StartTime || now > session.EndTime)
                {
                    // Başarısız deneme kaydı oluştur
                    await CreateAttendanceAttempt(dto.SessionId, studentId, dto.Latitude, dto.Longitude, 
                        false, "Yoklama süresi dışında", null);
                    
                    return BadRequest(ApiResponseDto<AttendanceResponseDto>.ErrorResult("Yoklama süresi dışındasınız."));
                }

                // Öğrenci ders kaydı kontrolü
                var studentCourse = await _context.StudentCourses
                    .FirstOrDefaultAsync(sc => 
                        sc.StudentId == studentId && 
                        sc.CourseId == session.CourseId && 
                        sc.IsActive);

                if (studentCourse == null)
                {
                    return BadRequest(ApiResponseDto<AttendanceResponseDto>.ErrorResult("Bu derse kayıtlı değilsiniz."));
                }

                // Konum doğrulama ve mesafe hesaplama
                bool isLocationValid = true;
                decimal? distanceFromClassroom = null;
                string failureReason = null;

                // Sadece sınıf koordinatları geçerliyse (0,0 değilse) ve tolerans > 0 ise mesafe kontrolü yap
                if (session.Classroom != null && dto.Latitude.HasValue && dto.Longitude.HasValue
                    && session.Classroom.Latitude != 0 && session.Classroom.Longitude != 0
                    && session.Classroom.Tolerance > 0)
                {
                    // Mesafe hesapla (metre cinsinden)
                    var distance = _locationService.CalculateDistance(
                        (double)dto.Latitude.Value,
                        (double)dto.Longitude.Value,
                        (double)session.Classroom.Latitude,
                        (double)session.Classroom.Longitude
                    );

                    distanceFromClassroom = (decimal)distance;

                    // Tolerans kontrolü
                    isLocationValid = distance <= (double)session.Classroom.Tolerance;

                    if (!isLocationValid)
                    {
                        failureReason = $"Sınıf dışında - {distanceFromClassroom:F0}m uzaklıkta";
                    }
                }

                // Mevcut yoklama kaydını kontrol et (session.Id kullan, dto.SessionId 0 olabilir)
                var existingRecord = await _context.AttendanceRecords
                    .FirstOrDefaultAsync(ar =>
                        ar.SessionId == session.Id &&
                        ar.StudentId == studentId);

                var attendanceStatus = isLocationValid ? AttendanceStatus.PresentOnTime : AttendanceStatus.PresentInvalidLocation;

                if (existingRecord != null)
                {
                    // Mevcut kaydı güncelle
                    existingRecord.Timestamp = now;
                    existingRecord.IsPresent = false;  // Öğretmen onayı ile true olur
                    existingRecord.Status = attendanceStatus;
                    existingRecord.LocationLatitude = dto.Latitude;
                    existingRecord.LocationLongitude = dto.Longitude;
                    existingRecord.DistanceFromClassroom = distanceFromClassroom;
                    existingRecord.IsLocationValid = isLocationValid;

                    _context.AttendanceRecords.Update(existingRecord);
                }
                else
                {
                    // Yeni kayıt oluştur
                    var attendanceRecord = new AttendanceRecord
                    {
                        SessionId = session.Id,
                        StudentId = studentId,
                        Timestamp = now,
                        IsPresent = false,  // Öğretmen onayı ile true olur
                        Status = attendanceStatus,
                        LocationLatitude = dto.Latitude,
                        LocationLongitude = dto.Longitude,
                        DistanceFromClassroom = distanceFromClassroom,
                        IsLocationValid = isLocationValid,
                        IsExcused = false
                    };

                    _context.AttendanceRecords.Add(attendanceRecord);
                }

                // Her yoklama denemesi için kayıt oluştur (başarılı veya başarısız)
                await CreateAttendanceAttempt(session.Id, studentId, dto.Latitude, dto.Longitude,
                    isLocationValid, failureReason, distanceFromClassroom);

                await _context.SaveChangesAsync();

                // Yanıt hazırla — yoklama kaydedildiyse Success her zaman true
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

        /// <summary>
        /// Öğrenci yoklama kaydı oluştur - Konum bilgisi ve mesafe hesaplaması dahil
        /// </summary>
        [HttpPost("mark")]
        [Authorize(Roles = "Student")]
        public async Task<IActionResult> MarkAttendance([FromBody] MarkAttendanceDto dto)
        {
            try
            {
                // Oturum kontrolü
                var session = await _context.AttendanceSessions
                    .Include(s => s.Classroom)
                    .Include(s => s.Course)
                    .FirstOrDefaultAsync(s => s.Id == dto.SessionId);

                if (session == null)
                    return NotFound(new { message = "Oturum bulunamadı." });

                // ✅ FIX: Use DateTime.UtcNow for timezone safety
                // Yoklama süresi kontrolü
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

                // Öğrenci ders kaydı kontrolü
                var studentCourse = await _context.StudentCourses
                    .FirstOrDefaultAsync(sc => 
                        sc.StudentId == dto.StudentId && 
                        sc.CourseId == session.CourseId && 
                        sc.IsActive);

                if (studentCourse == null)
                    return BadRequest(new { message = "Bu derse kayıtlı değilsiniz." });

                // Konum doğrulama ve mesafe hesaplama
                bool isLocationValid = true;
                decimal? distanceFromClassroom = null;

                if (session.Classroom != null && dto.Latitude.HasValue && dto.Longitude.HasValue)
                {
                    // Mesafe hesapla (metre cinsinden)
                    var distance = _locationService.CalculateDistance(
                        (double)dto.Latitude.Value,
                        (double)dto.Longitude.Value,
                        (double)session.Classroom.Latitude,
                        (double)session.Classroom.Longitude
                    );

                    distanceFromClassroom = (decimal)distance;

                    // Tolerans kontrolü
                    isLocationValid = distance <= (double)session.Classroom.Tolerance;
                }

                // Mevcut yoklama kaydını kontrol et (güncelleme için)
                var existingRecord = await _context.AttendanceRecords
                    .FirstOrDefaultAsync(ar =>
                        ar.SessionId == dto.SessionId &&
                        ar.StudentId == dto.StudentId);

                var attendanceStatus = isLocationValid ? AttendanceStatus.PresentOnTime : AttendanceStatus.PresentInvalidLocation;

                if (existingRecord != null)
                {
                    // Mevcut kaydı güncelle
                    existingRecord.Timestamp = now;
                    existingRecord.IsPresent = false;  // Öğretmen onayı ile true olur
                    existingRecord.Status = attendanceStatus;
                    existingRecord.LocationLatitude = dto.Latitude;
                    existingRecord.LocationLongitude = dto.Longitude;
                    existingRecord.DistanceFromClassroom = distanceFromClassroom;
                    existingRecord.IsLocationValid = isLocationValid;

                    _context.AttendanceRecords.Update(existingRecord);
                }
                else
                {
                    // Yeni kayıt oluştur
                    var attendanceRecord = new AttendanceRecord
                    {
                        SessionId = dto.SessionId,
                        StudentId = dto.StudentId,
                        Timestamp = now,
                        IsPresent = false,  // Öğretmen onayı ile true olur
                        Status = attendanceStatus,
                        LocationLatitude = dto.Latitude,
                        LocationLongitude = dto.Longitude,
                        DistanceFromClassroom = distanceFromClassroom,
                        IsLocationValid = isLocationValid,
                        IsExcused = false
                    };

                    _context.AttendanceRecords.Add(attendanceRecord);
                }

                // Yoklama deneme kaydı oluştur (her deneme için)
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
                        $"Sınıf dışında - {distanceFromClassroom:F0}m uzaklıkta" : null
                };

                _context.AttendanceAttempts.Add(attemptRecord);
                await _context.SaveChangesAsync();

                // Yanıt hazırla — yoklama kaydedildiyse Success her zaman true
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

        [HttpGet("teacher-courses-status/{teacherId}")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<AttendanceSessionDto>>>> GetTeacherCoursesWithStatus(int teacherId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = User.FindFirstValue(ClaimTypes.Role);

                // Öğretmen sadece kendi derslerini görebilir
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

        [HttpGet("student-history/{studentId}/{courseId}")]
        [Authorize(Roles = "Student,Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<List<StudentAttendanceDto>>>> GetStudentAttendanceHistory(int studentId, int courseId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = User.FindFirstValue(ClaimTypes.Role);

                // Öğrenci sadece kendi geçmişini görebilir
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

        /// <summary>
        /// Öğrenci yoklama geçmişi - Mazeret durumu dahil
        /// </summary>
        [HttpGet("student/{studentId}")]
        [Authorize]
        public async Task<IActionResult> GetStudentAllAttendanceHistory(int studentId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = User.FindFirstValue(ClaimTypes.Role);

                // Öğrenci sadece kendi geçmişini görebilir
                if (userRole == "Student" && currentUserId != studentId)
                {
                    return Forbid();
                }

                var records = await _context.AttendanceRecords
                    .Include(ar => ar.Session)
                        .ThenInclude(s => s.Course)
                    .Include(ar => ar.Session.Classroom)
                    .Where(ar => ar.StudentId == studentId)
                    .Select(ar => new StudentAttendanceDto
                    {
                        Id = ar.Id,
                        SessionId = ar.SessionId,
                        CourseName = ar.Session.Course.CourseName,
                        CourseCode = ar.Session.Course.CourseCode,
                        SessionDate = ar.Session.StartTime.Date,
                        SessionType = ar.Session.SessionType,
                        ClassroomName = ar.Session.Classroom.Name,
                        BuildingName = ar.Session.Classroom.BuildingName,
                        IsPresent = ar.IsPresent,
                        IsLocationValid = ar.IsLocationValid,
                        DistanceFromClassroom = ar.DistanceFromClassroom,
                        Timestamp = ar.Timestamp,
                        IsExcused = ar.IsExcused,
                        AttendanceStatus = DetermineAttendanceStatus(ar)
                    })
                    .OrderByDescending(ar => ar.SessionDate)
                    .ToListAsync();

                return Ok(new { success = true, data = records });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Yoklama geçmişi alınırken hata oluştu.");
                return StatusCode(500, new { 
                    success = false, 
                    message = "Yoklama geçmişi alınırken hata oluştu.", 
                    error = "Sunucu hatasi." 
                });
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

        /// <summary>
        /// ✅ Task 4: QR kodunu yeniler (oturum aktif ise)
        /// Sadece oturumu başlatan öğretmen yenileyebilir
        /// </summary>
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

        /// <summary>
        /// Yaklaşan oturumları getirir (öğretmen için)
        /// Sadece 30 dakika içinde başlayacak veya şu an devam eden oturumları döndürür
        /// </summary>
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

        /// <summary>
        /// SessionTemplate ID ile yoklama başlatır (sadeleştirilmiş)
        /// </summary>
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

        /// <summary>
        /// Sınav oturumu için yoklama başlatır
        /// ExamSession bilgileri üzerinden AttendanceSession oluşturur
        /// </summary>
        [HttpPost("start-exam-session")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<AttendanceSessionDto>>> StartExamAttendanceSession([FromBody] StartExamAttendanceDto dto)
        {
            try
            {
                var currentUserId = GetCurrentUserId();

                // ExamSession bilgilerini al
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

                // Gözetmen: ExamSession.TeacherId varsa onu, yoksa dersin öğretmenini kullan
                var resolvedTeacherId = examSession.TeacherId ?? examSession.Course!.TeacherId;
                if (!resolvedTeacherId.HasValue)
                {
                    return BadRequest(ApiResponseDto<AttendanceSessionDto>.ErrorResult(
                        "Sınav oturumu için gözetmen veya ders öğretmeni bulunamadı."));
                }
                var teacherId = resolvedTeacherId.Value;

                // Yetki kontrolü: Sadece gözetmen veya admin başlatabilir
                var userRole = User.FindFirstValue(ClaimTypes.Role);
                if (userRole == "Teacher" && currentUserId != teacherId)
                {
                    return Forbid();
                }

                // Mevcut yoklama servisini kullanarak yoklama oturumu başlat
                var result = await _attendanceService.StartAttendanceSessionAsync(
                    examSession.CourseId,
                    teacherId,
                    examSession.ClassroomId,
                    dto.DurationMinutes
                );

                // Oluşturulan AttendanceSession'a sınav bilgilerini ekle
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

        /// <summary>
        /// Aktif oturum canlı bilgilerini getirir (polling için)
        /// </summary>
        [HttpGet("session/{sessionId}/live")]
        [Authorize(Roles = "Teacher,Admin,SuperAdmin,AlfaAdmin")]
        public async Task<ActionResult<ApiResponseDto<LiveSessionDto>>> GetSessionLive(int sessionId)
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

        /// <summary>
        /// QR kodunu yeniler ve sadece yeni QR verilerini döndürür (basitleştirilmiş)
        /// </summary>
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

        /// <summary>
        /// Öğretmen yoklamayı doğrular ve oturumu sonlandırır
        /// Onaylanan öğrencilerin kaydı korunur, diğerleri geçersiz sayılır
        /// </summary>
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

        [HttpGet("student/{studentId}/unexcused")]
        [Authorize(Roles = "Student,Admin")]
        public async Task<ActionResult<ApiResponseDto<List<AttendanceRecordDto>>>> GetStudentUnexcusedRecords(int studentId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = User.FindFirstValue(ClaimTypes.Role);

                // Öğrenci sadece kendi kayıtlarını görebilir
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

        /// <summary>
        /// Öğrenci yoklama denemeleri listesi
        /// </summary>
        [HttpGet("attempts/{sessionId}/{studentId}")]
        [Authorize]
        public async Task<IActionResult> GetAttendanceAttempts(int sessionId, int studentId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                var userRole = User.FindFirstValue(ClaimTypes.Role);

                // Öğrenci sadece kendi denemelerini görebilir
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
                        FailureReason = aa.FailureReason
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

        /// <summary>
        /// Yoklama deneme kaydı oluştur
        /// </summary>
        private async Task CreateAttendanceAttempt(int sessionId, int studentId, 
            decimal? latitude, decimal? longitude, bool isSuccessful, 
            string failureReason, decimal? distance)
        {
            // ✅ FIX: Use DateTime.UtcNow for timezone safety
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
                FailureReason = failureReason
            };

            _context.AttendanceAttempts.Add(attempt);
            await _context.SaveChangesAsync();
        }

        /// <summary>
        /// Yoklama durumunu belirle
        /// </summary>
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

        // ═══════════════════════════════════════════════════════════════════════════
        // ADMIN ATTENDANCE MANAGEMENT
        // ═══════════════════════════════════════════════════════════════════════════

        /// <summary>
        /// Admin: Yoklama durumlarını toplu güncelle
        /// Sadece aktif dönemdeki oturumlarda değişiklik yapılabilir
        /// </summary>
        [HttpPut("admin/bulk-update-status")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> AdminBulkUpdateStatus([FromBody] AdminBulkUpdateAttendanceDto dto)
        {
            try
            {
                var adminId = GetCurrentUserId();
                var result = await _attendanceService.AdminBulkUpdateAttendanceAsync(dto, adminId);

                // Audit log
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