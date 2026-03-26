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
    /// <summary>
    /// Dönem yönetimi controller'ı
    /// Güz/Bahar dönemlerinin CRUD işlemleri ve ders atamaları
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class SemestersController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<SemestersController> _logger;
        private readonly IAuditLogService _auditLogService;
        private readonly ISchedulePlannerService _schedulePlannerService;
        private readonly IMemoryCache _cache;
        private const string CacheKeyAll = "semesters_all";
        private const string CacheKeyCurrent = "semesters_current";

        public SemestersController(
            ApplicationDbContext context,
            ILogger<SemestersController> logger,
            IAuditLogService auditLogService,
            ISchedulePlannerService schedulePlannerService,
            IMemoryCache cache)
        {
            _context = context;
            _logger = logger;
            _auditLogService = auditLogService;
            _schedulePlannerService = schedulePlannerService;
            _cache = cache;
        }

        private void InvalidateSemesterCache()
        {
            _cache.Remove(CacheKeyAll);
            _cache.Remove(CacheKeyCurrent);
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
        /// Eski dönemin CourseSemester kayıtlarını pasif yapar
        /// </summary>
        private async Task DeactivateOldSemesterCourses(List<Semester> oldSemesters)
        {
            foreach (var sem in oldSemesters)
            {
                var oldCourseSemesters = await _context.CourseSemesters
                    .Where(cs => cs.SemesterId == sem.Id && cs.IsActive)
                    .ToListAsync();

                foreach (var cs in oldCourseSemesters)
                {
                    cs.IsActive = false;
                }

                if (oldCourseSemesters.Count > 0)
                {
                    _logger.LogInformation(
                        "Eski dönem {SemesterCode} için {Count} ders pasif yapıldı",
                        sem.SemesterCode, oldCourseSemesters.Count);
                }
            }
        }

        /// <summary>
        /// Yeni aktif dönem için bölümdeki mevcut dersleri otomatik atar
        /// Zaten atanmış (pasif dahil) olanları yeniden aktif eder
        /// </summary>
        private async Task AutoAssignCoursesToSemester(int semesterId)
        {
            var departmentId = GetCurrentUserDepartmentId();

            // Bölüm ID'si varsa sadece o bölümün derslerini al, yoksa tüm aktif dersleri al
            var courseIds = departmentId.HasValue
                ? await _context.Courses
                    .Where(c => c.DepartmentId == departmentId.Value && c.IsActive)
                    .Select(c => c.Id)
                    .ToListAsync()
                : await _context.Courses
                    .Where(c => c.IsActive)
                    .Select(c => c.Id)
                    .ToListAsync();

            if (courseIds.Count == 0) return;

            // Bu dönemde zaten atanmış dersleri bul (aktif veya pasif)
            var existingAssignments = await _context.CourseSemesters
                .Where(cs => cs.SemesterId == semesterId && courseIds.Contains(cs.CourseId))
                .ToListAsync();

            var existingCourseIds = existingAssignments.Select(cs => cs.CourseId).ToHashSet();
            var reactivatedCount = 0;
            var newlyAssignedCount = 0;

            // Pasif olanları yeniden aktif et
            foreach (var existing in existingAssignments.Where(cs => !cs.IsActive))
            {
                existing.IsActive = true;
                existing.AssignedDate = DateTime.UtcNow;
                reactivatedCount++;
            }

            // Yeni atamaları oluştur
            foreach (var courseId in courseIds.Where(id => !existingCourseIds.Contains(id)))
            {
                _context.CourseSemesters.Add(new CourseSemester
                {
                    CourseId = courseId,
                    SemesterId = semesterId,
                    IsActive = true,
                    AssignedDate = DateTime.UtcNow
                });
                newlyAssignedCount++;
            }

            if (reactivatedCount > 0 || newlyAssignedCount > 0)
            {
                _logger.LogInformation(
                    "Dönem {SemesterId} için {New} yeni ders atandı, {Reactivated} ders yeniden aktif edildi",
                    semesterId, newlyAssignedCount, reactivatedCount);
            }
        }

        // ─────────────────────────────────────────────────────────────────────────────
        // GET ENDPOINTS
        // ─────────────────────────────────────────────────────────────────────────────

        /// <summary>
        /// Tüm dönemleri listeler
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<ApiResponseDto<List<SemesterDto>>>> GetAllSemesters()
        {
            try
            {
                var semesters = await _cache.GetOrCreateAsync(CacheKeyAll, async entry =>
                {
                    entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                    return await _context.Semesters
                        .Include(s => s.CourseSemesters)
                        .Where(s => s.IsActive)
                        .OrderByDescending(s => s.StartDate)
                        .Select(s => new SemesterDto
                        {
                            Id = s.Id,
                            SemesterCode = s.SemesterCode,
                            Name = s.Name,
                            StartDate = s.StartDate,
                            EndDate = s.EndDate,
                            IsCurrent = s.IsCurrent,
                            AcademicYear = s.AcademicYear,
                            IsActive = s.IsActive,
                            CourseCount = s.CourseSemesters.Count(cs => cs.IsActive),
                            TotalWeeks = (int)Math.Ceiling((s.EndDate - s.StartDate).TotalDays / 7.0),
                            Status = s.Status,
                            CreatedDate = s.CreatedDate,
                            MidtermStartDate = s.MidtermStartDate,
                            MidtermEndDate = s.MidtermEndDate,
                            FinalStartDate = s.FinalStartDate,
                            FinalEndDate = s.FinalEndDate,
                            MakeupStartDate = s.MakeupStartDate,
                            MakeupEndDate = s.MakeupEndDate
                        })
                        .ToListAsync();
                });

                return Ok(ApiResponseDto<List<SemesterDto>>.SuccessResult(semesters ?? []));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dönemler listelenirken hata oluştu");
                return StatusCode(500, ApiResponseDto<List<SemesterDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        /// <summary>
        /// Aktif dönemi getirir
        /// </summary>
        [HttpGet("current")]
        public async Task<ActionResult<ApiResponseDto<SemesterDto>>> GetCurrentSemester()
        {
            try
            {
                var semester = await _cache.GetOrCreateAsync(CacheKeyCurrent, async entry =>
                {
                    entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                    return await _context.Semesters
                        .Include(s => s.CourseSemesters)
                        .Where(s => s.IsCurrent && s.IsActive)
                        .Select(s => new SemesterDto
                        {
                            Id = s.Id,
                            SemesterCode = s.SemesterCode,
                            Name = s.Name,
                            StartDate = s.StartDate,
                            EndDate = s.EndDate,
                            IsCurrent = s.IsCurrent,
                            AcademicYear = s.AcademicYear,
                            IsActive = s.IsActive,
                            CourseCount = s.CourseSemesters.Count(cs => cs.IsActive),
                            TotalWeeks = (int)Math.Ceiling((s.EndDate - s.StartDate).TotalDays / 7.0),
                            Status = s.Status,
                            CreatedDate = s.CreatedDate,
                            MidtermStartDate = s.MidtermStartDate,
                            MidtermEndDate = s.MidtermEndDate,
                            FinalStartDate = s.FinalStartDate,
                            FinalEndDate = s.FinalEndDate,
                            MakeupStartDate = s.MakeupStartDate,
                            MakeupEndDate = s.MakeupEndDate
                        })
                        .FirstOrDefaultAsync();
                });

                if (semester == null)
                {
                    return NotFound(ApiResponseDto<SemesterDto>.ErrorResult("Aktif dönem bulunamadı."));
                }

                return Ok(ApiResponseDto<SemesterDto>.SuccessResult(semester));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Aktif dönem getirilirken hata oluştu");
                return StatusCode(500, ApiResponseDto<SemesterDto>.ErrorResult("Sunucu hatası"));
            }
        }

        /// <summary>
        /// Belirli bir dönemi getirir
        /// </summary>
        [HttpGet("{id}")]
        public async Task<ActionResult<ApiResponseDto<SemesterDto>>> GetSemester(int id)
        {
            try
            {
                var semester = await _context.Semesters
                    .Include(s => s.CourseSemesters)
                    .Where(s => s.Id == id && s.IsActive)
                    .Select(s => new SemesterDto
                    {
                        Id = s.Id,
                        SemesterCode = s.SemesterCode,
                        Name = s.Name,
                        StartDate = s.StartDate,
                        EndDate = s.EndDate,
                        IsCurrent = s.IsCurrent,
                        AcademicYear = s.AcademicYear,
                        IsActive = s.IsActive,
                        CourseCount = s.CourseSemesters.Count(cs => cs.IsActive),
                        TotalWeeks = (int)Math.Ceiling((s.EndDate - s.StartDate).TotalDays / 7.0),
                        Status = s.Status,
                        CreatedDate = s.CreatedDate,
                        MidtermStartDate = s.MidtermStartDate,
                        MidtermEndDate = s.MidtermEndDate,
                        FinalStartDate = s.FinalStartDate,
                        FinalEndDate = s.FinalEndDate,
                        MakeupStartDate = s.MakeupStartDate,
                        MakeupEndDate = s.MakeupEndDate
                    })
                    .FirstOrDefaultAsync();

                if (semester == null)
                {
                    return NotFound(ApiResponseDto<SemesterDto>.ErrorResult("Dönem bulunamadı."));
                }

                return Ok(ApiResponseDto<SemesterDto>.SuccessResult(semester));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dönem getirilirken hata oluştu. Id: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<SemesterDto>.ErrorResult("Sunucu hatası"));
            }
        }

        /// <summary>
        /// Dönemdeki dersleri listeler
        /// </summary>
        [HttpGet("{id}/courses")]
        public async Task<ActionResult<ApiResponseDto<List<SemesterCourseDto>>>> GetSemesterCourses(int id)
        {
            try
            {
                var semester = await _context.Semesters
                    .FirstOrDefaultAsync(s => s.Id == id && s.IsActive);

                if (semester == null)
                {
                    return NotFound(ApiResponseDto<List<SemesterCourseDto>>.ErrorResult("Dönem bulunamadı."));
                }

                var courses = await _context.CourseSemesters
                    .Include(cs => cs.Course)
                        .ThenInclude(c => c.Teacher)
                    .Include(cs => cs.Course)
                        .ThenInclude(c => c.StudentCourses)
                    .Include(cs => cs.Course)
                        .ThenInclude(c => c.SessionTemplates)
                    .Where(cs => cs.SemesterId == id && cs.IsActive)
                    .Select(cs => new SemesterCourseDto
                    {
                        CourseId = cs.CourseId,
                        CourseCode = cs.Course.CourseCode,
                        CourseName = cs.Course.CourseName,
                        TeacherName = cs.Course.Teacher != null
                            ? cs.Course.Teacher.FirstName + " " + cs.Course.Teacher.LastName
                            : "Atanmamış",
                        StudentCount = cs.Course.StudentCourses.Count(sc => sc.IsActive),
                        SessionCount = cs.Course.SessionTemplates.Count(st => st.IsActive),
                        IsActive = cs.Course.IsActive,
                        AssignedDate = cs.AssignedDate
                    })
                    .OrderBy(c => c.CourseCode)
                    .ToListAsync();

                return Ok(ApiResponseDto<List<SemesterCourseDto>>.SuccessResult(courses));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dönem dersleri listelenirken hata oluştu. SemesterId: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<List<SemesterCourseDto>>.ErrorResult("Sunucu hatası"));
            }
        }

        // ─────────────────────────────────────────────────────────────────────────────
        // CREATE / UPDATE / DELETE ENDPOINTS (Admin only)
        // ─────────────────────────────────────────────────────────────────────────────

        /// <summary>
        /// Yeni dönem oluşturur (Sadece SuperAdmin)
        /// </summary>
        [HttpPost]
        [Authorize(Roles = "SuperAdmin")]
        public async Task<ActionResult<ApiResponseDto<SemesterDto>>> CreateSemester([FromBody] CreateSemesterDto createDto)
        {
            try
            {
                // Tarih validasyonu
                if (createDto.EndDate <= createDto.StartDate)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(
                        "Bitiş tarihi başlangıç tarihinden sonra olmalıdır."));
                }

                // Sınav tarih aralığı validasyonu
                var examDateError = ValidateExamDateRanges(
                    createDto.StartDate, createDto.EndDate,
                    createDto.MidtermStartDate, createDto.MidtermEndDate,
                    createDto.FinalStartDate, createDto.FinalEndDate,
                    createDto.MakeupStartDate, createDto.MakeupEndDate);
                if (examDateError != null)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(examDateError));
                }

                // SemesterCode otomatik oluştur (eğer verilmediyse)
                var semesterCode = !string.IsNullOrWhiteSpace(createDto.SemesterCode)
                    ? createDto.SemesterCode
                    : GenerateSemesterCode(createDto.Name, createDto.StartDate);

                // AcademicYear otomatik oluştur (eğer verilmediyse)
                var academicYear = !string.IsNullOrWhiteSpace(createDto.AcademicYear)
                    ? createDto.AcademicYear
                    : GenerateAcademicYear(createDto.StartDate);

                // Dönem kodu benzersizlik kontrolü
                var existingCode = await _context.Semesters
                    .AnyAsync(s => s.SemesterCode == semesterCode && s.IsActive);

                if (existingCode)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(
                        "Bu dönem kodu zaten kullanılıyor."));
                }

                // Tarih çakışması kontrolü
                var dateConflict = await _context.Semesters
                    .Where(s => s.IsActive)
                    .AnyAsync(s =>
                        (createDto.StartDate >= s.StartDate && createDto.StartDate <= s.EndDate) ||
                        (createDto.EndDate >= s.StartDate && createDto.EndDate <= s.EndDate) ||
                        (createDto.StartDate <= s.StartDate && createDto.EndDate >= s.EndDate));

                if (dateConflict)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(
                        "Bu tarih aralığında başka bir dönem bulunuyor."));
                }

                // Eğer yeni dönem aktif olarak işaretlenmişse, diğerlerini pasif yap
                if (createDto.IsCurrent)
                {
                    var currentSemesters = await _context.Semesters
                        .Where(s => s.IsCurrent && s.IsActive)
                        .ToListAsync();

                    // Eski dönemlerin CourseSemester kayıtlarını pasif yap
                    await DeactivateOldSemesterCourses(currentSemesters);

                    foreach (var sem in currentSemesters)
                    {
                        sem.IsCurrent = false;
                    }
                }

                var semester = new Semester
                {
                    SemesterCode = semesterCode,
                    Name = createDto.Name,
                    StartDate = createDto.StartDate,
                    EndDate = createDto.EndDate,
                    IsCurrent = createDto.IsCurrent,
                    AcademicYear = academicYear,
                    IsActive = true,
                    CreatedDate = DateTime.UtcNow,
                    MidtermStartDate = createDto.MidtermStartDate,
                    MidtermEndDate = createDto.MidtermEndDate,
                    FinalStartDate = createDto.FinalStartDate,
                    FinalEndDate = createDto.FinalEndDate,
                    MakeupStartDate = createDto.MakeupStartDate,
                    MakeupEndDate = createDto.MakeupEndDate
                };

                _context.Semesters.Add(semester);
                await _context.SaveChangesAsync();
                InvalidateSemesterCache();

                // Aktif olarak oluşturulduysa, bölümdeki dersleri otomatik ata
                if (createDto.IsCurrent)
                {
                    await AutoAssignCoursesToSemester(semester.Id);
                    await _context.SaveChangesAsync();
                }

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.SemesterCreated, userId,
                    $"{semester.Name} ({semester.SemesterCode}) dönemi oluşturuldu",
                    HttpContext, entityType: "Semester", entityId: semester.Id);

                var result = new SemesterDto
                {
                    Id = semester.Id,
                    SemesterCode = semester.SemesterCode,
                    Name = semester.Name,
                    StartDate = semester.StartDate,
                    EndDate = semester.EndDate,
                    IsCurrent = semester.IsCurrent,
                    AcademicYear = semester.AcademicYear,
                    IsActive = semester.IsActive,
                    CourseCount = semester.CourseSemesters?.Count(cs => cs.IsActive) ?? 0,
                    TotalWeeks = semester.TotalWeeks,
                    Status = semester.Status,
                    CreatedDate = semester.CreatedDate,
                    MidtermStartDate = semester.MidtermStartDate,
                    MidtermEndDate = semester.MidtermEndDate,
                    FinalStartDate = semester.FinalStartDate,
                    FinalEndDate = semester.FinalEndDate,
                    MakeupStartDate = semester.MakeupStartDate,
                    MakeupEndDate = semester.MakeupEndDate
                };

                _logger.LogInformation("Yeni dönem oluşturuldu: {SemesterCode}", semester.SemesterCode);
                return Ok(ApiResponseDto<SemesterDto>.SuccessResult(result, "Dönem başarıyla oluşturuldu."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dönem oluşturulurken hata oluştu");
                return StatusCode(500, ApiResponseDto<SemesterDto>.ErrorResult("Sunucu hatası"));
            }
        }

        /// <summary>
        /// Dönem günceller (Sadece SuperAdmin)
        /// </summary>
        [HttpPut("{id}")]
        [Authorize(Roles = "SuperAdmin")]
        public async Task<ActionResult<ApiResponseDto<SemesterDto>>> UpdateSemester(int id, [FromBody] UpdateSemesterDto updateDto)
        {
            try
            {
                var semester = await _context.Semesters
                    .Include(s => s.CourseSemesters)
                    .FirstOrDefaultAsync(s => s.Id == id && s.IsActive);

                if (semester == null)
                {
                    return NotFound(ApiResponseDto<SemesterDto>.ErrorResult("Dönem bulunamadı."));
                }

                // Tarih validasyonu
                if (updateDto.EndDate <= updateDto.StartDate)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(
                        "Bitiş tarihi başlangıç tarihinden sonra olmalıdır."));
                }

                // Sınav tarih aralığı validasyonu
                var examDateError = ValidateExamDateRanges(
                    updateDto.StartDate, updateDto.EndDate,
                    updateDto.MidtermStartDate, updateDto.MidtermEndDate,
                    updateDto.FinalStartDate, updateDto.FinalEndDate,
                    updateDto.MakeupStartDate, updateDto.MakeupEndDate);
                if (examDateError != null)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(examDateError));
                }

                // SemesterCode otomatik oluştur (eğer verilmediyse)
                var semesterCode = !string.IsNullOrWhiteSpace(updateDto.SemesterCode)
                    ? updateDto.SemesterCode
                    : GenerateSemesterCode(updateDto.Name, updateDto.StartDate);

                // AcademicYear otomatik oluştur (eğer verilmediyse)
                var academicYear = !string.IsNullOrWhiteSpace(updateDto.AcademicYear)
                    ? updateDto.AcademicYear
                    : GenerateAcademicYear(updateDto.StartDate);

                // Dönem kodu benzersizlik kontrolü (kendisi hariç)
                var existingCode = await _context.Semesters
                    .AnyAsync(s => s.Id != id && s.SemesterCode == semesterCode && s.IsActive);

                if (existingCode)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(
                        "Bu dönem kodu zaten kullanılıyor."));
                }

                semester.SemesterCode = semesterCode;
                semester.Name = updateDto.Name;
                semester.StartDate = updateDto.StartDate;
                semester.EndDate = updateDto.EndDate;
                semester.AcademicYear = academicYear;
                semester.MidtermStartDate = updateDto.MidtermStartDate;
                semester.MidtermEndDate = updateDto.MidtermEndDate;
                semester.FinalStartDate = updateDto.FinalStartDate;
                semester.FinalEndDate = updateDto.FinalEndDate;
                semester.MakeupStartDate = updateDto.MakeupStartDate;
                semester.MakeupEndDate = updateDto.MakeupEndDate;

                await _context.SaveChangesAsync();
                InvalidateSemesterCache();

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.SemesterUpdated, userId,
                    $"{semester.Name} ({semester.SemesterCode}) dönemi güncellendi",
                    HttpContext, entityType: "Semester", entityId: semester.Id);

                var result = new SemesterDto
                {
                    Id = semester.Id,
                    SemesterCode = semester.SemesterCode,
                    Name = semester.Name,
                    StartDate = semester.StartDate,
                    EndDate = semester.EndDate,
                    IsCurrent = semester.IsCurrent,
                    AcademicYear = semester.AcademicYear,
                    IsActive = semester.IsActive,
                    CourseCount = semester.CourseSemesters.Count(cs => cs.IsActive),
                    TotalWeeks = semester.TotalWeeks,
                    Status = semester.Status,
                    CreatedDate = semester.CreatedDate,
                    MidtermStartDate = semester.MidtermStartDate,
                    MidtermEndDate = semester.MidtermEndDate,
                    FinalStartDate = semester.FinalStartDate,
                    FinalEndDate = semester.FinalEndDate,
                    MakeupStartDate = semester.MakeupStartDate,
                    MakeupEndDate = semester.MakeupEndDate
                };

                _logger.LogInformation("Dönem güncellendi: {SemesterCode}", semester.SemesterCode);
                return Ok(ApiResponseDto<SemesterDto>.SuccessResult(result, "Dönem başarıyla güncellendi."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dönem güncellenirken hata oluştu. Id: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<SemesterDto>.ErrorResult("Sunucu hatası"));
            }
        }

        /// <summary>
        /// Dönem siler (soft delete) (Sadece SuperAdmin)
        /// </summary>
        [HttpDelete("{id}")]
        [Authorize(Roles = "SuperAdmin")]
        public async Task<ActionResult<ApiResponseDto<bool>>> DeleteSemester(int id)
        {
            try
            {
                var semester = await _context.Semesters
                    .Include(s => s.CourseSemesters)
                    .Include(s => s.AttendanceSessions)
                    .FirstOrDefaultAsync(s => s.Id == id && s.IsActive);

                if (semester == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Dönem bulunamadı."));
                }

                // Aktif dönem silinemez
                if (semester.IsCurrent)
                {
                    return BadRequest(ApiResponseDto<bool>.ErrorResult(
                        "Aktif dönem silinemez. Önce başka bir dönemi aktif yapın."));
                }

                // Yoklama kaydı varsa uyarı
                if (semester.AttendanceSessions.Any())
                {
                    return BadRequest(ApiResponseDto<bool>.ErrorResult(
                        "Bu döneme ait yoklama kayıtları bulunuyor. Silmek yerine pasif yapabilirsiniz."));
                }

                // Soft delete
                semester.IsActive = false;

                // İlişkili CourseSemester kayıtlarını da pasif yap
                foreach (var cs in semester.CourseSemesters)
                {
                    cs.IsActive = false;
                }

                await _context.SaveChangesAsync();
                InvalidateSemesterCache();

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.SemesterDeleted, userId,
                    $"{semester.Name} ({semester.SemesterCode}) dönemi silindi",
                    HttpContext, entityType: "Semester", entityId: semester.Id);

                _logger.LogInformation("Dönem silindi: {SemesterCode}", semester.SemesterCode);
                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Dönem başarıyla kaldırıldı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dönem silinirken hata oluştu. Id: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası"));
            }
        }

        /// <summary>
        /// Belirtilen dönemi aktif dönem yapar (Sadece SuperAdmin)
        /// </summary>
        [HttpPost("{id}/set-current")]
        [Authorize(Roles = "SuperAdmin")]
        public async Task<ActionResult<ApiResponseDto<SemesterDto>>> SetCurrentSemester(int id)
        {
            try
            {
                var semester = await _context.Semesters
                    .Include(s => s.CourseSemesters)
                    .FirstOrDefaultAsync(s => s.Id == id && s.IsActive);

                if (semester == null)
                {
                    return NotFound(ApiResponseDto<SemesterDto>.ErrorResult("Dönem bulunamadı."));
                }

                // Diğer aktif dönemleri pasif yap
                var currentSemesters = await _context.Semesters
                    .Where(s => s.IsCurrent && s.IsActive && s.Id != id)
                    .ToListAsync();

                // Eski dönemlerin CourseSemester kayıtlarını pasif yap
                await DeactivateOldSemesterCourses(currentSemesters);

                foreach (var sem in currentSemesters)
                {
                    sem.IsCurrent = false;
                }

                semester.IsCurrent = true;

                // Yeni aktif dönem için bölümdeki dersleri otomatik ata
                await AutoAssignCoursesToSemester(id);

                await _context.SaveChangesAsync();
                InvalidateSemesterCache();

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.SemesterSetCurrent, userId,
                    $"{semester.Name} ({semester.SemesterCode}) aktif dönem olarak ayarlandı",
                    HttpContext, entityType: "Semester", entityId: semester.Id);

                var result = new SemesterDto
                {
                    Id = semester.Id,
                    SemesterCode = semester.SemesterCode,
                    Name = semester.Name,
                    StartDate = semester.StartDate,
                    EndDate = semester.EndDate,
                    IsCurrent = semester.IsCurrent,
                    AcademicYear = semester.AcademicYear,
                    IsActive = semester.IsActive,
                    CourseCount = semester.CourseSemesters.Count(cs => cs.IsActive),
                    TotalWeeks = semester.TotalWeeks,
                    Status = semester.Status,
                    CreatedDate = semester.CreatedDate,
                    MidtermStartDate = semester.MidtermStartDate,
                    MidtermEndDate = semester.MidtermEndDate,
                    FinalStartDate = semester.FinalStartDate,
                    FinalEndDate = semester.FinalEndDate,
                    MakeupStartDate = semester.MakeupStartDate,
                    MakeupEndDate = semester.MakeupEndDate
                };

                _logger.LogInformation("Aktif dönem değiştirildi: {SemesterCode}", semester.SemesterCode);
                return Ok(ApiResponseDto<SemesterDto>.SuccessResult(result, $"{semester.Name} aktif dönem olarak ayarlandı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Aktif dönem ayarlanırken hata oluştu. Id: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<SemesterDto>.ErrorResult("Sunucu hatası"));
            }
        }

        // ─────────────────────────────────────────────────────────────────────────────
        // COURSE TEMPLATE EXPORT ENDPOINT (Program Planlama)
        // ─────────────────────────────────────────────────────────────────────────────

        /// <summary>
        /// Dönemdeki derslerin şablon bilgilerini getirir (oturum şablonları dahil)
        /// Program planlama için eski dönemden ders/oturum şablonu çekme
        /// </summary>
        [HttpGet("{id}/course-templates")]
        [Authorize(Policy = "AdminOrAbove")]
        public async Task<ActionResult<ApiResponseDto<SemesterCourseTemplatesDto>>> GetCourseTemplates(int id)
        {
            try
            {
                var departmentId = GetCurrentUserDepartmentId();
                var result = await _schedulePlannerService.GetSemesterCourseTemplatesAsync(id, departmentId);

                return Ok(ApiResponseDto<SemesterCourseTemplatesDto>.SuccessResult(result));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dönem ders şablonları getirilirken hata oluştu. SemesterId: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<SemesterCourseTemplatesDto>.ErrorResult("Sunucu hatası"));
            }
        }

        // ─────────────────────────────────────────────────────────────────────────────
        // COURSE ASSIGNMENT ENDPOINTS
        // ─────────────────────────────────────────────────────────────────────────────

        /// <summary>
        /// Dersleri döneme atar (Sadece Admin)
        /// </summary>
        [HttpPost("assign-courses")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<ActionResult<ApiResponseDto<SemesterAssignmentResultDto>>> AssignCoursesToSemester(
            [FromBody] AssignCoursesToSemesterDto assignDto)
        {
            try
            {
                var semester = await _context.Semesters
                    .FirstOrDefaultAsync(s => s.Id == assignDto.SemesterId && s.IsActive);

                if (semester == null)
                {
                    return NotFound(ApiResponseDto<SemesterAssignmentResultDto>.ErrorResult("Dönem bulunamadı."));
                }

                var result = new SemesterAssignmentResultDto
                {
                    TotalRequested = assignDto.CourseIds.Count
                };

                foreach (var courseId in assignDto.CourseIds)
                {
                    // Ders var mı kontrol et
                    var course = await _context.Courses
                        .FirstOrDefaultAsync(c => c.Id == courseId && c.IsActive);

                    if (course == null)
                    {
                        result.FailedCount++;
                        result.Messages.Add($"Ders bulunamadı: ID {courseId}");
                        continue;
                    }

                    // Zaten atanmış mı kontrol et
                    var existingAssignment = await _context.CourseSemesters
                        .FirstOrDefaultAsync(cs => cs.CourseId == courseId && cs.SemesterId == assignDto.SemesterId);

                    if (existingAssignment != null)
                    {
                        if (existingAssignment.IsActive)
                        {
                            result.AlreadyAssignedCount++;
                            result.Messages.Add($"{course.CourseCode} zaten bu döneme atanmış.");
                        }
                        else
                        {
                            // Pasif kaydı aktif yap
                            existingAssignment.IsActive = true;
                            existingAssignment.AssignedDate = DateTime.UtcNow;
                            result.SuccessCount++;
                        }
                        continue;
                    }

                    // Yeni atama oluştur
                    var courseSemester = new CourseSemester
                    {
                        CourseId = courseId,
                        SemesterId = assignDto.SemesterId,
                        IsActive = true,
                        AssignedDate = DateTime.UtcNow
                    };

                    _context.CourseSemesters.Add(courseSemester);
                    result.SuccessCount++;
                }

                await _context.SaveChangesAsync();

                var message = $"{result.SuccessCount} ders başarıyla atandı.";
                if (result.AlreadyAssignedCount > 0)
                {
                    message += $" {result.AlreadyAssignedCount} ders zaten atanmıştı.";
                }
                if (result.FailedCount > 0)
                {
                    message += $" {result.FailedCount} ders atanamadı.";
                }

                _logger.LogInformation("Dersler döneme atandı. SemesterId: {SemesterId}, Başarılı: {Success}",
                    assignDto.SemesterId, result.SuccessCount);

                return Ok(ApiResponseDto<SemesterAssignmentResultDto>.SuccessResult(result, message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dersler döneme atanırken hata oluştu");
                return StatusCode(500, ApiResponseDto<SemesterAssignmentResultDto>.ErrorResult("Sunucu hatası"));
            }
        }

        /// <summary>
        /// Dersi dönemden çıkarır (Sadece Admin)
        /// </summary>
        [HttpDelete("{semesterId}/courses/{courseId}")]
        [Authorize(Roles = "Admin,SuperAdmin")]
        public async Task<ActionResult<ApiResponseDto<bool>>> RemoveCourseFromSemester(int semesterId, int courseId)
        {
            try
            {
                var courseSemester = await _context.CourseSemesters
                    .FirstOrDefaultAsync(cs => cs.SemesterId == semesterId && cs.CourseId == courseId && cs.IsActive);

                if (courseSemester == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Ders-dönem ataması bulunamadı."));
                }

                // Soft delete
                courseSemester.IsActive = false;
                await _context.SaveChangesAsync();

                _logger.LogInformation("Ders dönemden çıkarıldı. SemesterId: {SemesterId}, CourseId: {CourseId}",
                    semesterId, courseId);

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Ders dönemden çıkarıldı."));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Ders dönemden çıkarılırken hata oluştu");
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası"));
            }
        }

        // ─────────────────────────────────────────────────────────────────────────────
        // HELPER METHODS
        // ─────────────────────────────────────────────────────────────────────────────

        /// <summary>
        /// Dönem kodu otomatik oluşturur (örn: "2024-GUZ", "2025-BAHAR")
        /// </summary>
        private static string GenerateSemesterCode(string name, DateTime startDate)
        {
            var year = startDate.Year;
            var nameLower = name.ToLowerInvariant();

            // İsimden dönem tipini tahmin et
            if (nameLower.Contains("güz") || nameLower.Contains("guz"))
            {
                return $"{year}-GUZ";
            }
            else if (nameLower.Contains("bahar"))
            {
                return $"{year}-BAHAR";
            }
            else if (nameLower.Contains("yaz"))
            {
                return $"{year}-YAZ";
            }

            // Varsayılan: Tarih bazlı
            return startDate.Month >= 9 ? $"{year}-GUZ" : $"{year}-BAHAR";
        }

        /// <summary>
        /// Akademik yıl otomatik oluşturur (örn: "2024-2025")
        /// </summary>
        private static string GenerateAcademicYear(DateTime startDate)
        {
            var year = startDate.Year;
            // Eylül ve sonrası için mevcut yıl - sonraki yıl
            // Ocak-Ağustos için önceki yıl - mevcut yıl
            if (startDate.Month >= 9)
            {
                return $"{year}-{year + 1}";
            }
            return $"{year - 1}-{year}";
        }

        /// <summary>
        /// Sınav tarih aralıklarının dönem tarih aralığı içinde olduğunu doğrular.
        /// Her sınav türü için: başlangıç/bitiş çifti tutarlı olmalı ve dönem sınırları içinde olmalıdır.
        /// </summary>
        private static string? ValidateExamDateRanges(
            DateTime semesterStart, DateTime semesterEnd,
            DateTime? midtermStart, DateTime? midtermEnd,
            DateTime? finalStart, DateTime? finalEnd,
            DateTime? makeupStart, DateTime? makeupEnd)
        {
            // Vize sınav tarihleri
            var error = ValidateSingleExamRange("Vize", semesterStart, semesterEnd, midtermStart, midtermEnd);
            if (error != null) return error;

            // Final sınav tarihleri
            error = ValidateSingleExamRange("Final", semesterStart, semesterEnd, finalStart, finalEnd);
            if (error != null) return error;

            // Bütünleme sınav tarihleri
            error = ValidateSingleExamRange("Bütünleme", semesterStart, semesterEnd, makeupStart, makeupEnd);
            if (error != null) return error;

            return null;
        }

        /// <summary>
        /// Tek bir sınav türü için tarih aralığı doğrulaması
        /// </summary>
        private static string? ValidateSingleExamRange(
            string examTypeName,
            DateTime semesterStart, DateTime semesterEnd,
            DateTime? examStart, DateTime? examEnd)
        {
            // İkisi de null ise sorun yok
            if (!examStart.HasValue && !examEnd.HasValue)
                return null;

            // Biri varsa diğeri de olmalı
            if (examStart.HasValue != examEnd.HasValue)
            {
                return $"{examTypeName} sınavı için hem başlangıç hem bitiş tarihi belirtilmelidir.";
            }

            // Bitiş, başlangıçtan sonra olmalı
            if (examEnd!.Value <= examStart!.Value)
            {
                return $"{examTypeName} sınavı bitiş tarihi başlangıç tarihinden sonra olmalıdır.";
            }

            // Dönem sınırları içinde olmalı
            if (examStart.Value < semesterStart || examEnd.Value > semesterEnd)
            {
                return $"{examTypeName} sınav tarihleri dönem tarih aralığı ({semesterStart:dd.MM.yyyy} - {semesterEnd:dd.MM.yyyy}) içinde olmalıdır.";
            }

            return null;
        }
    }
}
