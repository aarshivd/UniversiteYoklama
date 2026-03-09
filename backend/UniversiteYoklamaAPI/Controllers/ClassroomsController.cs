using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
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
    public class ClassroomsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly IMemoryCache _cache;

        public ClassroomsController(ApplicationDbContext context, IAuditLogService auditLogService, IMemoryCache cache)
        {
            _context = context;
            _auditLogService = auditLogService;
            _cache = cache;
        }

        private static string ClassroomsCacheKey(int departmentId) => $"classrooms_dept_{departmentId}";

        private void InvalidateClassroomsCache(int? departmentId)
        {
            if (departmentId.HasValue) _cache.Remove(ClassroomsCacheKey(departmentId.Value));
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
            // DepartmentId claim'ini JWT token'dan oku
            var departmentClaim = User.FindFirstValue("DepartmentId");
            if (string.IsNullOrEmpty(departmentClaim) || !int.TryParse(departmentClaim, out int departmentId))
            {
                // Eğer DepartmentId claim'i yoksa veya geçersizse null dön
                return null;
            }
            return departmentId;
        }
        
        // ============================================
        // CRUD İŞLEMLERİ (Admin Yetkili)
        // ============================================

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<ClassroomDto>>> CreateClassroom([FromBody] CreateClassroomDto classroomDto)
        {
            try
            {
                var userId = GetCurrentUserId();
                var departmentId = GetCurrentUserDepartmentId(); // Bölüm ID'sini al

                if (!departmentId.HasValue)
                {
                    // DepartmentId yoksa, yetkilendirme (403 Forbidden) hatası dön
                    return Forbid("Bölüm bilgisi olmayan danışman sınıf oluşturamaz.");
                }

                // Kullanıcının bölümünün veritabanında varlığını kontrol et (Opsiyonel ama iyi bir pratik)
                var department = await _context.Departments.FindAsync(departmentId.Value);
                if (department == null)
                {
                    return BadRequest(ApiResponseDto<ClassroomDto>.ErrorResult("Kullanıcının bölüm bilgisi veritabanında bulunamadı."));
                }

                // Aynı isimde, aynı bina isminde ve AYNI BÖLÜMDE aktif bir sınıf var mı kontrol et
                var existingClassroom = await _context.Classrooms
                    .FirstOrDefaultAsync(c => c.Name == classroomDto.Name && c.BuildingName == classroomDto.BuildingName && c.DepartmentId == departmentId.Value && c.IsActive);

                if (existingClassroom != null)
                {
                    return BadRequest(ApiResponseDto<ClassroomDto>.ErrorResult("Bu isimde bir sınıf bu bölümde zaten mevcut."));
                }

                var creator = await _context.Users.FindAsync(userId) ?? throw new InvalidOperationException("Kullanıcı bulunamadı");

                var classroom = new Classroom
                {
                    Name = classroomDto.Name,
                    BuildingName = classroomDto.BuildingName,
                    Latitude = classroomDto.Latitude,
                    Longitude = classroomDto.Longitude,
                    Tolerance = classroomDto.Tolerance,
                    CreatedBy = userId,
                    Creator = creator,
                    DepartmentId = departmentId.Value, // DepartmentId'yi ata
                    Department = department
                };

                _context.Classrooms.Add(classroom);
                await _context.SaveChangesAsync();
                InvalidateClassroomsCache(departmentId);

                await _auditLogService.LogAsync(AuditActions.ClassroomCreated, userId,
                    $"{classroom.Name} ({classroom.BuildingName}) sınıfı oluşturuldu",
                    HttpContext, entityType: "Classroom", entityId: classroom.Id);

                var result = new ClassroomDto
                {
                    Id = classroom.Id,
                    Name = classroom.Name,
                    BuildingName = classroom.BuildingName,
                    Latitude = classroom.Latitude,
                    Longitude = classroom.Longitude,
                    Tolerance = classroom.Tolerance,
                    IsActive = classroom.IsActive,
                    CreatedDate = classroom.CreatedDate,
                    CreatedBy = creator != null ? $"{creator.FirstName} {creator.LastName}" : "Bilinmeyen"
                };

                return Ok(ApiResponseDto<ClassroomDto>.SuccessResult(result, "Sınıf başarıyla oluşturuldu."));
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(ApiResponseDto<ClassroomDto>.ErrorResult("Sunucu hatasi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<ClassroomDto>.ErrorResult("Sunucu hatası"));
            }
        }
        
        /// <summary>
        /// Yalnızca kullanıcının bölümündeki aktif sınıfları getirir.
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<ApiResponseDto<List<ClassroomDto>>>> GetClassrooms()
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("Bölüm bilgisi bulunamadı.");
                }

                var result = await _cache.GetOrCreateAsync(ClassroomsCacheKey(departmentId.Value), async entry =>
                {
                    entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(15);
                    var classrooms = await _context.Classrooms
                        .Include(c => c.Creator)
                        .Where(c => c.IsActive && c.DepartmentId == departmentId.Value)
                        .OrderBy(c => c.BuildingName)
                        .ThenBy(c => c.Name)
                        .AsNoTracking()
                        .ToListAsync();

                    return classrooms.Select(c => new ClassroomDto
                    {
                        Id = c.Id,
                        Name = c.Name,
                        BuildingName = c.BuildingName,
                        Latitude = c.Latitude,
                        Longitude = c.Longitude,
                        Tolerance = c.Tolerance,
                        IsActive = c.IsActive,
                        CreatedDate = c.CreatedDate,
                        CreatedBy = c.Creator != null ? $"{c.Creator.FirstName} {c.Creator.LastName}" : "Bilinmeyen"
                    }).ToList();
                });

                return Ok(ApiResponseDto<List<ClassroomDto>>.SuccessResult(result ?? []));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<List<ClassroomDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<ApiResponseDto<ClassroomDto>>> GetClassroom(int id)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("Bölüm bilgisi bulunamadı.");
                }

                // YALNIZCA kullanıcının bölümündeki aktif sınıfı getir
                var classroom = await _context.Classrooms
                    .Include(c => c.Creator)
                    .FirstOrDefaultAsync(c => c.Id == id && c.IsActive && c.DepartmentId == departmentId.Value);

                if (classroom == null)
                {
                    return NotFound(ApiResponseDto<ClassroomDto>.ErrorResult("Sınıf bulunamadı veya erişim yetkiniz yok."));
                }

                var result = new ClassroomDto
                {
                    Id = classroom.Id,
                    Name = classroom.Name,
                    BuildingName = classroom.BuildingName,
                    Latitude = classroom.Latitude,
                    Longitude = classroom.Longitude,
                    Tolerance = classroom.Tolerance,
                    IsActive = classroom.IsActive,
                    CreatedDate = classroom.CreatedDate,
                    CreatedBy = classroom.Creator != null ? $"{classroom.Creator.FirstName} {classroom.Creator.LastName}" : "Bilinmeyen"
                };

                return Ok(ApiResponseDto<ClassroomDto>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<ClassroomDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<ClassroomDto>>> UpdateClassroom(int id, [FromBody] UpdateClassroomDto updateDto)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("Bölüm bilgisi olmayan danışman sınıf güncelleyemez.");
                }

                // YALNIZCA kullanıcının bölümündeki aktif sınıfı bul
                var classroom = await _context.Classrooms
                    .Include(c => c.Creator)
                    .FirstOrDefaultAsync(c => c.Id == id && c.IsActive && c.DepartmentId == departmentId.Value);

                if (classroom == null)
                {
                    return NotFound(ApiResponseDto<ClassroomDto>.ErrorResult("Sınıf bulunamadı veya bu sınıfa erişim yetkiniz yok."));
                }

                // Aynı isimde, aynı bina isminde ve AYNI BÖLÜMDE başka bir aktif sınıf var mı kontrol et (kendisi hariç)
                var existingClassroom = await _context.Classrooms
                    .FirstOrDefaultAsync(c => c.Id != id && c.Name == updateDto.Name && c.BuildingName == updateDto.BuildingName && c.DepartmentId == departmentId.Value && c.IsActive);

                if (existingClassroom != null)
                {
                    return BadRequest(ApiResponseDto<ClassroomDto>.ErrorResult("Bu isimde bir sınıf zaten mevcut."));
                }

                // Sınıf bilgilerini güncelle
                classroom.Name = updateDto.Name;
                classroom.BuildingName = updateDto.BuildingName;
                classroom.Latitude = updateDto.Latitude;
                classroom.Longitude = updateDto.Longitude;
                classroom.Tolerance = updateDto.Tolerance;

                await _context.SaveChangesAsync();
                InvalidateClassroomsCache(classroom.DepartmentId);

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.ClassroomUpdated, userId,
                    $"{classroom.Name} ({classroom.BuildingName}) sınıfı güncellendi",
                    HttpContext, entityType: "Classroom", entityId: classroom.Id);

                var result = new ClassroomDto
                {
                    Id = classroom.Id,
                    Name = classroom.Name,
                    BuildingName = classroom.BuildingName,
                    Latitude = classroom.Latitude,
                    Longitude = classroom.Longitude,
                    Tolerance = classroom.Tolerance,
                    IsActive = classroom.IsActive,
                    CreatedDate = classroom.CreatedDate,
                    CreatedBy = classroom.Creator != null ? $"{classroom.Creator.FirstName} {classroom.Creator.LastName}" : "Bilinmeyen"
                };

                return Ok(ApiResponseDto<ClassroomDto>.SuccessResult(result, "Sınıf başarıyla güncellendi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<ClassroomDto>.ErrorResult("Sunucu hatası"));
            }
        }
        
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<bool>>> DeleteClassroom(int id)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                if (!departmentId.HasValue)
                {
                    return Forbid("Bölüm bilgisi olmayan danışman sınıf silemez.");
                }

                // YALNIZCA kullanıcının bölümündeki sınıfı silmek için bul
                var classroom = await _context.Classrooms
                    .Include(c => c.Courses)
                    .FirstOrDefaultAsync(c => c.Id == id && c.DepartmentId == departmentId.Value);

                if (classroom == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Sınıf bulunamadı veya erişim yetkiniz yok."));
                }

                // Perform hard delete: remove related courses and their dependent records, then remove classroom
                {
                    // Course'ları ve bunlara bağlı tüm kayıtları silme işlemi:
                    // 1. CourseId'leri topla
                    var courseIds = classroom.Courses.Select(c => c.Id).ToList();

                    // 2. AttendanceSession'ları topla
                    var sessions = await _context.AttendanceSessions.Where(s => courseIds.Contains(s.CourseId)).ToListAsync();
                    var sessionIds = sessions.Select(s => s.Id).ToList();

                    // 3. İlgili kayıtları toplu sil
                    if (sessionIds.Any())
                    {
                        var attendanceRecords = await _context.AttendanceRecords.Where(ar => sessionIds.Contains(ar.SessionId)).ToListAsync();
                        if (attendanceRecords.Any()) _context.AttendanceRecords.RemoveRange(attendanceRecords);
                    }
                    
                    if (sessions.Any()) _context.AttendanceSessions.RemoveRange(sessions);
                    
                    // SessionTemplates, SingleSessions, StudentCourses ve Course'ları sil
                    foreach (var courseId in courseIds)
                    {
                        var studentCourses = await _context.StudentCourses.Where(sc => sc.CourseId == courseId).ToListAsync();
                        if (studentCourses.Any()) _context.StudentCourses.RemoveRange(studentCourses);
                        
                        var sessionTemplates = await _context.SessionTemplates.Where(st => st.CourseId == courseId).ToListAsync();
                        if (sessionTemplates.Any()) _context.SessionTemplates.RemoveRange(sessionTemplates);

                        var singleSessions = await _context.SingleSessions.Where(ss => ss.CourseId == courseId).ToListAsync();
                        if (singleSessions.Any()) _context.SingleSessions.RemoveRange(singleSessions);

                        var course = await _context.Courses.FindAsync(courseId);
                        if (course != null) _context.Courses.Remove(course);
                    }

                    // Sınıfı sil
                    var deptId = classroom.DepartmentId;
                    _context.Classrooms.Remove(classroom);

                    await _context.SaveChangesAsync();
                    InvalidateClassroomsCache(deptId);

                    var userId = GetCurrentUserId();
                    await _auditLogService.LogAsync(AuditActions.ClassroomDeleted, userId,
                        $"{classroom.Name} ({classroom.BuildingName}) sınıfı silindi",
                        HttpContext, entityType: "Classroom", entityId: classroom.Id);

                    return Ok(ApiResponseDto<bool>.SuccessResult(true, "Sınıf başarıyla silindi."));
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası"));
            }
        }
    }
}