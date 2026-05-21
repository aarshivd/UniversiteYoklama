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
        private readonly ILogger<ClassroomsController> _logger;

        public ClassroomsController(
            ApplicationDbContext context,
            IAuditLogService auditLogService,
            IMemoryCache cache,
            ILogger<ClassroomsController> logger)
        {
            _context = context;
            _auditLogService = auditLogService;
            _cache = cache;
            _logger = logger;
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
            var departmentClaim = User.FindFirstValue("DepartmentId");
            if (string.IsNullOrEmpty(departmentClaim) || !int.TryParse(departmentClaim, out int departmentId))
            {
                return null;
            }
            return departmentId;
        }
        

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponseDto<ClassroomDto>>> CreateClassroom([FromBody] CreateClassroomDto classroomDto)
        {
            try
            {
                var userId = GetCurrentUserId();
                var departmentId = GetCurrentUserDepartmentId();

                if (!departmentId.HasValue)
                {
                    return Forbid("Bölüm bilgisi olmayan danışman sınıf oluşturamaz.");
                }

                var department = await _context.Departments.FindAsync(departmentId.Value);
                if (department == null)
                {
                    return BadRequest(ApiResponseDto<ClassroomDto>.ErrorResult("Kullanıcının bölüm bilgisi veritabanında bulunamadı."));
                }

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
                    DepartmentId = departmentId.Value,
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

                var classroom = await _context.Classrooms
                    .Include(c => c.Creator)
                    .FirstOrDefaultAsync(c => c.Id == id && c.IsActive && c.DepartmentId == departmentId.Value);

                if (classroom == null)
                {
                    return NotFound(ApiResponseDto<ClassroomDto>.ErrorResult("Sınıf bulunamadı veya bu sınıfa erişim yetkiniz yok."));
                }

                var existingClassroom = await _context.Classrooms
                    .FirstOrDefaultAsync(c => c.Id != id && c.Name == updateDto.Name && c.BuildingName == updateDto.BuildingName && c.DepartmentId == departmentId.Value && c.IsActive);

                if (existingClassroom != null)
                {
                    return BadRequest(ApiResponseDto<ClassroomDto>.ErrorResult("Bu isimde bir sınıf zaten mevcut."));
                }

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

                var classroom = await _context.Classrooms
                    .FirstOrDefaultAsync(c => c.Id == id && c.DepartmentId == departmentId.Value);

                if (classroom == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Sınıf bulunamadı veya erişim yetkiniz yok."));
                }

                if (!classroom.IsActive)
                {
                    return BadRequest(ApiResponseDto<bool>.ErrorResult("Bu derslik zaten kaldırılmış."));
                }

                var hasActiveSessionTemplate = await _context.SessionTemplates
                    .AnyAsync(st => st.ClassroomId == id && st.IsActive);
                var hasActiveSingleSession = await _context.SingleSessions
                    .AnyAsync(ss => ss.ClassroomId == id && ss.IsActive);
                var hasActiveAttendanceSession = await _context.AttendanceSessions
                    .AnyAsync(ats => ats.ClassroomId == id && ats.IsActive);
                var hasActiveExamSession = await _context.ExamSessions
                    .AnyAsync(es => es.ClassroomId == id && es.IsActive);

                if (hasActiveSessionTemplate || hasActiveSingleSession
                    || hasActiveAttendanceSession || hasActiveExamSession)
                {
                    var reasons = new List<string>();
                    if (hasActiveSessionTemplate) reasons.Add("haftalık ders şablonu");
                    if (hasActiveSingleSession) reasons.Add("tek seferlik ders");
                    if (hasActiveAttendanceSession) reasons.Add("aktif yoklama");
                    if (hasActiveExamSession) reasons.Add("aktif sınav");

                    return Conflict(ApiResponseDto<bool>.ErrorResult(
                        $"Bu derslik aktif olarak kullanılıyor ({string.Join(", ", reasons)}). " +
                        "Önce bağımlı oturumları kaldırın."));
                }

                classroom.IsActive = false;
                await _context.SaveChangesAsync();
                InvalidateClassroomsCache(classroom.DepartmentId);

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.ClassroomDeleted, userId,
                    $"{classroom.Name} ({classroom.BuildingName}) sınıfı pasifleştirildi (soft-delete)",
                    HttpContext, entityType: "Classroom", entityId: classroom.Id);

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Sınıf başarıyla kaldırıldı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "DeleteClassroom hata: Id={Id}", id);
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası"));
            }
        }
    }
}
