using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ExcusesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<ExcusesController> _logger;

        public ExcusesController(ApplicationDbContext context, ILogger<ExcusesController> logger)
        {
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

        private int? GetCurrentUserDepartmentId()
        {
            var departmentClaim = User.FindFirstValue("DepartmentId");
            if (string.IsNullOrEmpty(departmentClaim) || !int.TryParse(departmentClaim, out int departmentId))
            {
                return null;
            }
            return departmentId;
        }

        /// <summary>
        /// Öğrenci: Mazeret bildirilebilir oturumları getir
        /// Yoklama süresi bitmiş ve başarısız olan oturumlar
        /// </summary>
        [HttpGet("excusable-sessions/{studentId}")]
        [Authorize(Roles = "Student")]
        public async Task<ActionResult<ApiResponseDto<List<ExcusableAttendanceDto>>>> GetExcusableAttendanceSessions(int studentId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                if (currentUserId != studentId)
                {
                    return Forbid("Bu öğrenciye ait oturumları görüntüleme yetkiniz yok.");
                }

                var now = DateTime.Now;
                
                // Öğrencinin kayıtlı olduğu derslerin bitmiş oturumlarını al
                var studentCourseIds = await _context.StudentCourses
                    .Where(sc => sc.StudentId == studentId && sc.IsActive)
                    .Select(sc => sc.CourseId)
                    .ToListAsync();

                var finishedSessions = await _context.AttendanceSessions
                    .Include(s => s.Course)
                        .ThenInclude(c => c.Teacher)
                    .Include(s => s.Classroom)
                    .Where(s => studentCourseIds.Contains(s.CourseId) && 
                               s.EndTime < now &&
                               s.IsActive)
                    .ToListAsync();

                // Tüm yoklama kayıtlarını ve mazeretleri bir seferde çek (performans için)
                var sessionIds = finishedSessions.Select(s => s.Id).ToList();
                var attendanceRecords = await _context.AttendanceRecords
                    .Where(ar => sessionIds.Contains(ar.SessionId) && ar.StudentId == studentId)
                    .ToDictionaryAsync(ar => ar.SessionId, ar => ar);

                var attendanceRecordIds = attendanceRecords.Values.Select(ar => ar.Id).ToList();
                var excuses = await _context.Excuses
                    .Where(e => attendanceRecordIds.Contains(e.AttendanceRecordId))
                    .ToDictionaryAsync(e => e.AttendanceRecordId, e => e);

                var result = new List<ExcusableAttendanceDto>();
                var newAttendanceRecords = new List<AttendanceRecord>();

                foreach (var session in finishedSessions)
                {
                    AttendanceRecord? attendanceRecord = null;
                    bool hasExcuse = false;
                    
                    // Yoklama kaydını kontrol et
                    if (attendanceRecords.TryGetValue(session.Id, out var existingRecord))
                    {
                        attendanceRecord = existingRecord;
                        hasExcuse = excuses.ContainsKey(attendanceRecord.Id);
                    }
                    
                    // Başarısız yoklama durumlarını belirle
                    bool isFailedAttendance = false;
                    string failureReason = "";
                    
                    if (attendanceRecord == null)
                    {
                        // Hiç yoklama girişi yok - yeni kayıt oluştur
                        isFailedAttendance = true;
                        failureReason = "Yoklamaya hiç katılmadı";
                        
                        // Yeni kayıt oluştur (batch olarak eklenecek)
                        attendanceRecord = new AttendanceRecord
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
                        
                        newAttendanceRecords.Add(attendanceRecord);
                    }
                    else if (!attendanceRecord.IsPresent)
                    {
                        // Katılmamış
                        isFailedAttendance = true;
                        failureReason = "Yoklamaya katılmadı";
                    }
                    else if (!attendanceRecord.IsLocationValid)
                    {
                        // Konum geçersiz
                        isFailedAttendance = true;
                        if (attendanceRecord.DistanceFromClassroom.HasValue)
                        {
                            failureReason = $"Sınıf dışında ({Math.Round(attendanceRecord.DistanceFromClassroom.Value, 0)}m uzaklıkta)";
                        }
                        else
                        {
                            failureReason = "Konum geçersiz";
                        }
                    }

                    // Başarısız yoklama ve henüz mazeret bildirilmemiş ise listeye ekle
                    // Ayrıca, eğer IsExcused zaten true ise mazeret bildirilmesine izin verme.
                    if (isFailedAttendance && !hasExcuse && !attendanceRecord.IsExcused)
                    {
                        var excuseStatus = hasExcuse ? excuses[attendanceRecord.Id].Status.ToString() : null;
                        var excuseId = hasExcuse ? (int?)excuses[attendanceRecord.Id].Id : null;

                        var dto = new ExcusableAttendanceDto
                        {
                            // Yeni eklenen kayıtlarda ID henüz 0 olabilir, bu daha sonra güncellenmeli.
                            AttendanceRecordId = attendanceRecord.Id, 
                            SessionId = session.Id,
                            CourseName = session.Course.CourseName,
                            CourseCode = session.Course.CourseCode,
                            TeacherName = $"{session.Course.Teacher.FirstName} {session.Course.Teacher.LastName}",
                            SessionType = session.SessionType == "Theoretical" ? "Teorik" : "Uygulamalı",
                            SessionDate = session.StartTime.Date,
                            SessionStartTime = session.StartTime,
                            SessionEndTime = session.EndTime,
                            ClassroomName = session.Classroom?.Name ?? "Belirtilmemiş",
                            BuildingName = session.Classroom?.BuildingName ?? "",
                            IsPresent = attendanceRecord.IsPresent,
                            IsLocationValid = attendanceRecord.IsLocationValid,
                            DistanceFromClassroom = attendanceRecord.DistanceFromClassroom,
                            AttendanceFailureReason = failureReason,
                            HasExcuse = hasExcuse, // hasExcuse kontrolü zaten yapıldı ama field'ı set edelim
                            ExcuseId = excuseId,
                            ExcuseStatus = excuseStatus
                        };
                        
                        result.Add(dto);
                    }
                }

                // Yeni attendance record'ları toplu olarak ekle
                if (newAttendanceRecords.Any())
                {
                    using var transaction = await _context.Database.BeginTransactionAsync();
                    try
                    {
                        _context.AttendanceRecords.AddRange(newAttendanceRecords);
                        await _context.SaveChangesAsync();
                        await transaction.CommitAsync();

                        // Yeni eklenen kayıtların ID'lerini güncelle
                        foreach (var newRecord in newAttendanceRecords)
                        {
                            var matchingDto = result.FirstOrDefault(r => 
                                r.SessionId == newRecord.SessionId && r.AttendanceRecordId == 0); // Sadece ID'si 0 olanları güncelle
                            if (matchingDto != null)
                            {
                                matchingDto.AttendanceRecordId = newRecord.Id;
                            }
                        }
                    }
                    catch (Exception ex)
                    {
                        await transaction.RollbackAsync();
                        _logger.LogError(ex, "Error creating attendance records for excusable sessions");
                        // Hata durumunda bile mevcut (veya yeni oluşturulan ID'siz) kayıtları döndür
                    }
                }

                // Tarihe göre sırala (en yeni önce)
                result = result.OrderByDescending(x => x.SessionDate).ToList();

                return Ok(ApiResponseDto<List<ExcusableAttendanceDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching excusable attendance sessions");
                return StatusCode(500, ApiResponseDto<List<ExcusableAttendanceDto>>.ErrorResult(
                    "Mazeret bildirilebilir oturumlar yüklenirken hata oluştu", ex.Message));
            }
        }

        /// <summary>
        /// Öğrenci: Mazeret bildir
        /// </summary>
        [HttpPost]
        [Authorize(Roles = "Student")]
        public async Task<ActionResult<ApiResponseDto<ExcuseDto>>> CreateExcuse([FromBody] CreateExcuseDto dto)
        {
            using var transaction = await _context.Database.BeginTransactionAsync();
            
            try
            {
                var currentUserId = GetCurrentUserId();
                if (currentUserId != dto.StudentId)
                {
                    return Forbid("Bu öğrenciye mazeret bildirme yetkiniz yok.");
                }

                // Yoklama kaydını kontrol et
                var attendanceRecord = await _context.AttendanceRecords
                    .Include(ar => ar.Session)
                        .ThenInclude(s => s.Course)
                    .Include(ar => ar.Session.Classroom)
                    .FirstOrDefaultAsync(ar => ar.Id == dto.AttendanceRecordId);

                if (attendanceRecord == null)
                {
                    return NotFound(ApiResponseDto<ExcuseDto>.ErrorResult("Yoklama kaydı bulunamadı."));
                }

                // Öğrenciye ait mi kontrol et
                if (attendanceRecord.StudentId != dto.StudentId)
                {
                    return Forbid("Yoklama kaydı size ait değil.");
                }

                // Oturum süresi bitmiş mi kontrol et
                if (attendanceRecord.Session.EndTime >= DateTime.Now)
                {
                    return BadRequest(ApiResponseDto<ExcuseDto>.ErrorResult(
                        "Mazeret sadece süresi bitmiş oturumlar için bildirilebilir."));
                }

                // Daha önce mazeret bildirilmiş mi veya zaten mazeretli mi?
                var existingExcuse = await _context.Excuses
                    .FirstOrDefaultAsync(e => e.AttendanceRecordId == dto.AttendanceRecordId);

                if (existingExcuse != null)
                {
                    return BadRequest(ApiResponseDto<ExcuseDto>.ErrorResult(
                        "Bu oturum için zaten mazeret bildirilmiş."));
                }
                
                if (attendanceRecord.IsExcused)
                {
                    return BadRequest(ApiResponseDto<ExcuseDto>.ErrorResult(
                        "Bu oturum için zaten onaylanmış bir mazeretiniz bulunmaktadır."));
                }


                // Katılamama nedenini belirle
                string failureReason;
                if (!attendanceRecord.IsPresent)
                {
                    failureReason = "Yoklamaya Hiç Katılmadı";
                }
                else if (!attendanceRecord.IsLocationValid && attendanceRecord.DistanceFromClassroom.HasValue)
                {
                    failureReason = $"Sınıf Dışında ({Math.Round(attendanceRecord.DistanceFromClassroom.Value, 0)}m uzaklıkta)";
                }
                else
                {
                    failureReason = "Başarısız Yoklama Girişi";
                }

                // Mazeret oluştur
                var excuse = new Excuse
                {
                    StudentId = dto.StudentId,
                    AttendanceRecordId = dto.AttendanceRecordId,
                    Reason = dto.Reason,
                    FilePath = dto.FilePath,
                    Status = ExcuseStatus.Pending,
                    SubmittedAt = DateTime.Now,
                    AttendanceFailureReason = failureReason
                };

                _context.Excuses.Add(excuse);
                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                // Detaylı bilgi ile dön
                var result = await GetExcuseDtoById(excuse.Id);
                return Ok(ApiResponseDto<ExcuseDto>.SuccessResult(result, "Mazeret başarıyla bildirildi."));
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                _logger.LogError(ex, "Error creating excuse");
                return StatusCode(500, ApiResponseDto<ExcuseDto>.ErrorResult(
                    "Mazeret bildirimi oluşturulurken hata oluştu", ex.Message));
            }
        }

        /// <summary>
        /// Öğrenci: Kendi mazeretlerini getir
        /// </summary>
        [HttpGet("student/{studentId}")]
        [Authorize(Roles = "Student")]
        public async Task<ActionResult<ApiResponseDto<List<ExcuseDto>>>> GetStudentExcuses(int studentId)
        {
            try
            {
                var currentUserId = GetCurrentUserId();
                if (currentUserId != studentId)
                {
                    return Forbid("Bu öğrenciye ait mazeretleri görüntüleme yetkiniz yok.");
                }

                var excuses = await _context.Excuses
                    .Include(e => e.Student)
                    .Include(e => e.AttendanceRecord)
                        .ThenInclude(ar => ar.Session)
                            .ThenInclude(s => s.Course)
                                .ThenInclude(c => c.Teacher)
                    .Include(e => e.AttendanceRecord.Session.Classroom)
                    .Include(e => e.Reviewer)
                    .Where(e => e.StudentId == studentId)
                    .OrderByDescending(e => e.SubmittedAt)
                    .ToListAsync();

                var result = excuses.Select(e => MapToExcuseDto(e)).ToList();
                return Ok(ApiResponseDto<List<ExcuseDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching student excuses");
                return StatusCode(500, ApiResponseDto<List<ExcuseDto>>.ErrorResult(
                    "Mazeretler yüklenirken hata oluştu", ex.Message));
            }
        }

        /// <summary>
        /// Admin: Tüm mazeretleri kendi bölümündeki dersler için getir (filtreli)
        /// </summary>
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
                    return Forbid("Bölüm bilgisi olmayan danışman mazeretleri görüntüleyemez.");
                }

                var query = _context.Excuses
                    .Include(e => e.Student)
                    .Include(e => e.AttendanceRecord)
                        .ThenInclude(ar => ar.Session)
                            .ThenInclude(s => s.Course)
                                .ThenInclude(c => c.Teacher)
                    .Include(e => e.AttendanceRecord.Session.Classroom)
                    .Include(e => e.Reviewer)
                    .Where(e => e.AttendanceRecord.Session.Course.DepartmentId == departmentId.Value) // BÖLÜM FİLTRESİ
                    .AsQueryable();

                // Diğer Filtreleme
                if (status.HasValue)
                    query = query.Where(e => e.Status == status.Value);

                if (courseId.HasValue)
                {
                    // CourseId filtresi ile birlikte bölüm kontrolü yapılır.
                    var courseCheck = await _context.Courses
                        .AnyAsync(c => c.Id == courseId.Value && c.DepartmentId == departmentId.Value);

                    if (!courseCheck)
                    {
                        return BadRequest(ApiResponseDto<List<ExcuseDto>>.ErrorResult("Belirtilen ders sizin bölümünüze ait değil."));
                    }
                    query = query.Where(e => e.AttendanceRecord.Session.CourseId == courseId.Value);
                }

                if (startDate.HasValue)
                    query = query.Where(e => e.SubmittedAt >= startDate.Value);

                if (endDate.HasValue)
                    query = query.Where(e => e.SubmittedAt <= endDate.Value);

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
                    "Mazeretler yüklenirken hata oluştu", ex.Message));
            }
        }

        /// <summary>
        /// Admin: Kendi bölümündeki bekleyen mazeretleri getir
        /// </summary>
        [HttpGet("pending")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<List<ExcuseDto>>>> GetPendingExcuses()
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("Bölüm bilgisi olmayan danışman bekleyen mazeretleri görüntüleyemez.");
                }

                var excuses = await _context.Excuses
                    .Include(e => e.Student)
                    .Include(e => e.AttendanceRecord)
                        .ThenInclude(ar => ar.Session)
                            .ThenInclude(s => s.Course)
                                .ThenInclude(c => c.Teacher)
                    .Include(e => e.AttendanceRecord.Session.Classroom)
                    .Where(e => e.Status == ExcuseStatus.Pending)
                    .Where(e => e.AttendanceRecord.Session.Course.DepartmentId == departmentId.Value) // BÖLÜM FİLTRESİ
                    .OrderBy(e => e.SubmittedAt)
                    .ToListAsync();

                var result = excuses.Select(e => MapToExcuseDto(e)).ToList();
                return Ok(ApiResponseDto<List<ExcuseDto>>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching pending excuses");
                return StatusCode(500, ApiResponseDto<List<ExcuseDto>>.ErrorResult(
                    "Bekleyen mazeretler yüklenirken hata oluştu", ex.Message));
            }
        }

        /// <summary>
        /// Admin: Mazeret değerlendir (Onayla/Reddet) ve devamsızlık durumunu güncelle
        /// </summary>
        [HttpPut("{excuseId}/review")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<ExcuseDto>>> ReviewExcuse(
            int excuseId, 
            [FromBody] ReviewExcuseDto dto)
        {
            using var transaction = await _context.Database.BeginTransactionAsync();
            
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("Bölüm bilgisi olmayan danışman mazeret değerlendiremez.");
                }

                var excuse = await _context.Excuses
                    .Include(e => e.AttendanceRecord)
                        .ThenInclude(ar => ar.Session)
                            .ThenInclude(s => s.Course)
                    .Include(e => e.Student)
                    .FirstOrDefaultAsync(e => e.Id == excuseId);

                if (excuse == null)
                {
                    return NotFound(ApiResponseDto<ExcuseDto>.ErrorResult("Mazeret kaydı bulunamadı."));
                }
                
                // Bölüm yetki kontrolü
                if (excuse.AttendanceRecord?.Session?.Course?.DepartmentId != departmentId.Value)
                {
                    return Forbid("Bu mazereti değerlendirme yetkiniz yok (Farklı bölüme ait).");
                }

                // Admin/Admin kullanıcı bilgisini al
                var adminId = GetCurrentUserId();

                // Mazeret durumunu güncelle
                excuse.Status = dto.IsApproved ? ExcuseStatus.Approved : ExcuseStatus.Rejected;
                excuse.AdminResponse = dto.AdminResponse;
                excuse.ReviewedBy = adminId;
                excuse.ReviewedAt = DateTime.Now;

                // ÖNEMLİ: Mazeret onaylandıysa yoklama kaydını güncelle
                if (dto.IsApproved && excuse.AttendanceRecord != null)
                {
                    // Devamsızlık durumunu mazeretli olarak işaretle
                    // IsExcused = true: Bu öğrencinin devamsızlığı "gecerli mazeret" olarak işaretlendi
                    // IsPresent = true: Mazeretli olduğu için rapor ve istatistiklerde "katılmış" sayılacak
                    excuse.AttendanceRecord.IsExcused = true;
                    excuse.AttendanceRecord.IsPresent = true;
                    
                    _context.AttendanceRecords.Update(excuse.AttendanceRecord);
                    
                    _logger.LogInformation($"Excuse {excuseId} approved. AttendanceRecord {excuse.AttendanceRecordId} marked as excused (IsExcused=true, IsPresent=true).");
                }
                else if (!dto.IsApproved && excuse.AttendanceRecord != null)
                {
                    // Mazeret reddedildiyse, yoklama kaydında hiçbir değişiklik yapma
                    // IsExcused false olarak kalacak, devamsızlık durumu değişmeyecek
                    excuse.AttendanceRecord.IsExcused = false;
                    _context.AttendanceRecords.Update(excuse.AttendanceRecord);
                    
                    _logger.LogInformation($"Excuse {excuseId} rejected. AttendanceRecord {excuse.AttendanceRecordId} remains unchanged.");
                }

                _context.Excuses.Update(excuse);
                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                var result = await GetExcuseDtoById(excuse.Id);
                
                return Ok(ApiResponseDto<ExcuseDto>.SuccessResult(result, 
                    dto.IsApproved ? 
                    "Mazeret onaylandı ve devamsızlık durumu güncellendi." : 
                    "Mazeret reddedildi."));
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                _logger.LogError(ex, $"Error reviewing excuse {excuseId}");
                return StatusCode(500, ApiResponseDto<ExcuseDto>.ErrorResult(
                    "Mazeret durumu güncellenirken hata oluştu", ex.Message));
            }
        }

        /// <summary>
        /// Helper: ExcuseDto oluştur
        /// </summary>
        private ExcuseDto MapToExcuseDto(Excuse excuse)
        {
            var ar = excuse.AttendanceRecord;
            var session = ar.Session;
            var course = session.Course;

            // Yoklama durumunu belirle
            string attendanceStatus;
            if (ar.IsExcused)
            {
                attendanceStatus = "Mazeretli";
            }
            else if (!ar.IsPresent)
            {
                attendanceStatus = "Katılmadı";
            }
            else if (!ar.IsLocationValid && ar.DistanceFromClassroom.HasValue)
            {
                attendanceStatus = $"Sınıf Dışında ({ar.DistanceFromClassroom:F0}m)";
            }
            else
            {
                attendanceStatus = "Başarısız Giriş";
            }

            return new ExcuseDto
            {
                Id = excuse.Id,
                StudentId = excuse.StudentId,
                StudentName = $"{excuse.Student.FirstName} {excuse.Student.LastName}",
                StudentNumber = excuse.Student.StudentNumber ?? "",
                AttendanceRecordId = excuse.AttendanceRecordId,
                SessionId = session.Id,
                CourseName = course.CourseName,
                CourseCode = course.CourseCode,
                TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                SessionType = session.SessionType == "Theoretical" ? "Teorik" : "Uygulamalı",
                SessionDate = session.StartTime.Date,
                SessionStartTime = session.StartTime,
                SessionEndTime = session.EndTime,
                ClassroomName = session.Classroom?.Name ?? "Belirtilmemiş",
                BuildingName = session.Classroom?.BuildingName ?? "",
                IsPresent = ar.IsPresent,
                IsLocationValid = ar.IsLocationValid,
                DistanceFromClassroom = ar.DistanceFromClassroom,
                AttendanceStatus = attendanceStatus,
                AttendanceFailureReason = excuse.AttendanceFailureReason ?? attendanceStatus,
                Reason = excuse.Reason,
                FilePath = excuse.FilePath,
                Status = excuse.Status.ToString(),
                AdminResponse = excuse.AdminResponse,
                SubmittedAt = excuse.SubmittedAt,
                ReviewedBy = excuse.ReviewedBy,
                ReviewerName = excuse.Reviewer != null ?
                    $"{excuse.Reviewer.FirstName} {excuse.Reviewer.LastName}" : null,
                ReviewedAt = excuse.ReviewedAt,
                IsExcused = ar.IsExcused
            };
        }

        private async Task<ExcuseDto> GetExcuseDtoById(int excuseId)
        {
            var excuse = await _context.Excuses
                .Include(e => e.Student)
                .Include(e => e.AttendanceRecord)
                    .ThenInclude(ar => ar.Session)
                        .ThenInclude(s => s.Course)
                            .ThenInclude(c => c.Teacher)
                .Include(e => e.AttendanceRecord.Session.Classroom)
                .Include(e => e.Reviewer)
                .FirstOrDefaultAsync(e => e.Id == excuseId);

            return MapToExcuseDto(excuse);
        }
    }
}