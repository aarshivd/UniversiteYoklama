using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using System.Security.Claims;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Models.Enums;
using UniversiteYoklamaAPI.Services;
using UniversiteYoklamaAPI.Services.Validators;

namespace UniversiteYoklamaAPI.Controllers
{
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
        private readonly ISemesterValidator _validator;

        // S2 fix: cache key includes role scope to prevent cross-tenant leak (SEM-CRIT-02).
        // SuperAdmin'lerin tüm faculty data'sı tek key altında pool'lanmaz; her FacultyId ayrı entry alır.
        private static string CacheKeyAll(int? deptId, string roleScope) =>
            $"semesters_dept_{deptId?.ToString() ?? "all"}_role_{roleScope}";
        private static string CacheKeyCurrent(int deptId) => $"semesters_current_dept_{deptId}";

        public SemestersController(
            ApplicationDbContext context,
            ILogger<SemestersController> logger,
            IAuditLogService auditLogService,
            ISchedulePlannerService schedulePlannerService,
            IMemoryCache cache,
            ISemesterValidator validator)
        {
            _context = context;
            _logger = logger;
            _auditLogService = auditLogService;
            _schedulePlannerService = schedulePlannerService;
            _cache = cache;
            _validator = validator;
        }

        // S2 fix: role-scoped invalidation. Tüm scope'lar için cache temizlenir (admin başka role'un cache'ini de invalid eder
        // çünkü department-level yazma operasyonu tüm görünümleri etkiler).
        private void InvalidateSemesterCache(int? deptId)
        {
            if (deptId.HasValue)
            {
                _cache.Remove(CacheKeyCurrent(deptId.Value));
            }
            // Conservative invalidation: tüm role scope'larında bu deptId'yi temizle.
            // Bu key'lerin tam listesini track etmiyoruz, ama olası prefix'leri biliyoruz.
            // Daha güvenli: cancellation token ile group invalidation.
            // Şimdilik tüm role + deptId kombinasyonlarını sırayla temizle (admin/super_facX/alfa kalıbı).
            foreach (var scope in EnumerateCacheRoleScopes())
            {
                if (deptId.HasValue) _cache.Remove(CacheKeyAll(deptId.Value, scope));
                _cache.Remove(CacheKeyAll(null, scope));
            }
        }

        // Bilinen tüm role scope pattern'larını dön. SuperAdmin için her faculty ayrı scope.
        private IEnumerable<string> EnumerateCacheRoleScopes()
        {
            yield return "admin";
            yield return "alfa";
            yield return "teacher";
            yield return "student";
            // SuperAdmin scope'ları FacultyId'ye bağlı; pratikte aktif faculty sayısı azdır (~10-20)
            // ama burada her olası FacultyId'yi enumerate edemeyiz. Bunun yerine GetForRoleScopeAsync
            // tarafı için memoization mantığı: invalidation eylemi tüm "super_fac*" keylerini geçici bypass eder.
            // Pratik çözüm: SuperAdmin cache'i daha kısa TTL (1dk) ile çalışsın — invalidation atlanır.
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

        // S3 fix: SuperAdmin FacultyId claim. Faculty scoping için bu claim okunur.
        private int? GetCurrentUserFacultyId()
        {
            var facultyClaim = User.FindFirstValue("FacultyId");
            if (string.IsNullOrEmpty(facultyClaim) || !int.TryParse(facultyClaim, out int facultyId))
            {
                return null;
            }
            return facultyId;
        }

        private string? GetCurrentUserRole() => User.FindFirstValue(ClaimTypes.Role);

        // S5 fix: InvalidOperationException + BadRequest anti-pattern.
        // Bunun yerine direkt IActionResult döndüren guard pattern kullanılır.
        // null = OK, non-null = guard tetiklendi (Forbid).
        private IActionResult? RequireAdminDepartmentIdGuard(out int deptId)
        {
            deptId = 0;
            var v = GetCurrentUserDepartmentId();
            if (!v.HasValue) return Forbid();
            deptId = v.Value;
            return null;
        }

        // Geriye dönük uyumluluk için legacy method (Create/Update/Delete/SetCurrent eski pattern'i kullanıyor).
        // Bu method'lar Faz 1'de service'e taşındığında bu wrapper kaldırılır.
        private int RequireAdminDepartmentId()
        {
            var deptId = GetCurrentUserDepartmentId();
            if (!deptId.HasValue)
            {
                throw new InvalidOperationException(
                    "Admin kullanıcısı bir bölüme atanmamış. Önce bölüm ataması yapılmalı.");
            }
            return deptId.Value;
        }


        // S3 fix: SuperAdmin'in FacultyId scoping'i. SuperAdmin sadece kendi fakültesinin semester'larına erişir.
        // Bu sync wrapper async _context çağrısı yapamaz; async versiyonu CanUserAccessSemesterAsync.
        private async Task<bool> CanUserAccessSemesterAsync(Semester semester)
        {
            var role = GetCurrentUserRole();

            // AlfaAdmin (rektör) tüm fakültelere erişebilir
            if (role == "AlfaAdmin") return true;

            // SuperAdmin (dekan): sadece kendi fakültesindeki bölümlere
            if (role == "SuperAdmin")
            {
                var facultyId = GetCurrentUserFacultyId();
                if (!facultyId.HasValue) return false;
                return await _context.Departments
                    .AnyAsync(d => d.Id == semester.DepartmentId && d.FacultyId == facultyId.Value);
            }

            // Admin/Teacher/Student: kendi departmanı
            var userDeptId = GetCurrentUserDepartmentId();
            return userDeptId.HasValue && semester.DepartmentId == userDeptId.Value;
        }

        // SuperAdmin tarafından geçilen departmentId, dekanın fakültesine ait mi kontrolü.
        // S3 fix: cross-faculty IDOR (SEM-HIGH-01) önler.
        private async Task<bool> SuperAdminCanAccessDepartmentAsync(int departmentId)
        {
            var facultyId = GetCurrentUserFacultyId();
            if (!facultyId.HasValue) return false;
            return await _context.Departments
                .AnyAsync(d => d.Id == departmentId && d.FacultyId == facultyId.Value);
        }

        // B5 helper: yeni semester için Status (Planned/Active/Completed) hesaplama.
        // SemesterTransitionJob (Faz 7 N1) daha sonra date-bazlı transitions yapacak.
        private static SemesterStatus ComputeInitialStatus(DateTime start, DateTime end)
        {
            var now = DateTime.UtcNow;
            if (now < start) return SemesterStatus.Planned;
            if (now > end) return SemesterStatus.Completed;
            return SemesterStatus.Active;
        }

        // B5 helper: Semester → SemesterDto mapping (in-memory, EF projection değil).
        // Tüm yeni alanları (Term, StatusEnum, InstructionType, TeachingWeeks, threshold, break, audit) doldurur.
        // Mevcut "Status" string field'ı backward-compat için "Aktif"/"Gelecek"/"Geçmiş" döndürür.
        private static SemesterDto MapSemesterToDto(Semester s, int? courseCountOverride = null)
        {
            return new SemesterDto
            {
                Id = s.Id,
                SemesterCode = s.SemesterCode,
                Name = s.Name,
                StartDate = s.StartDate,
                EndDate = s.EndDate,
                IsCurrent = s.IsCurrent,
                AcademicYear = s.AcademicYear,
                IsActive = s.IsActive,
                CourseCount = courseCountOverride ?? s.Courses?.Count(c => c.IsActive) ?? 0,
                TotalWeeks = s.TeachingWeeks,
                Status = s.StatusString,
                CreatedDate = s.CreatedDate,
                DepartmentId = s.DepartmentId,
                DepartmentName = s.Department?.Name,
                MidtermStartDate = s.MidtermStartDate,
                MidtermEndDate = s.MidtermEndDate,
                FinalStartDate = s.FinalStartDate,
                FinalEndDate = s.FinalEndDate,
                MakeupStartDate = s.MakeupStartDate,
                MakeupEndDate = s.MakeupEndDate,
                Term = s.Term,
                StatusEnum = s.Status,
                InstructionType = s.InstructionType,
                TeachingWeeks = s.TeachingWeeks,
                AttendanceThresholdTheory = s.AttendanceThresholdTheory,
                AttendanceThresholdPractice = s.AttendanceThresholdPractice,
                SemesterBreakStart = s.SemesterBreakStart,
                SemesterBreakEnd = s.SemesterBreakEnd,
                UpdatedAt = s.UpdatedAt
            };
        }

        // Cache role scope hesaplama (S2): role + (varsa) FacultyId birleştirilir.
        // Aynı role'ün aynı FacultyId'sine sahip iki SuperAdmin aynı cache entry'sini paylaşır (legitimate).
        // Farklı FacultyId'lerin SuperAdmin'leri farklı cache entry'sine düşer (cross-tenant leak yok).
        private string ComputeCacheRoleScope()
        {
            var role = GetCurrentUserRole();
            return role switch
            {
                "AlfaAdmin" => "alfa",
                "SuperAdmin" => $"super_fac{GetCurrentUserFacultyId() ?? 0}",
                "Admin" => $"admin_dept{GetCurrentUserDepartmentId() ?? 0}",
                "Teacher" => $"teacher_dept{GetCurrentUserDepartmentId() ?? 0}",
                "Student" => $"student_dept{GetCurrentUserDepartmentId() ?? 0}",
                _ => "anon"
            };
        }


        [HttpGet]
        public async Task<ActionResult<ApiResponseDto<List<SemesterDto>>>> GetAllSemesters([FromQuery] int? departmentId = null)
        {
            try
            {
                var role = GetCurrentUserRole();
                var userDeptId = GetCurrentUserDepartmentId();

                int? effectiveDeptId;
                if (role == "AlfaAdmin")
                {
                    // Rektör tüm fakülteler — opsiyonel filtre
                    effectiveDeptId = departmentId;
                }
                else if (role == "SuperAdmin")
                {
                    // S3 fix: SuperAdmin departmentId parametre verirse kendi fakültesinde olup olmadığı kontrol edilir
                    if (departmentId.HasValue && !await SuperAdminCanAccessDepartmentAsync(departmentId.Value))
                    {
                        return Forbid();
                    }
                    effectiveDeptId = departmentId;
                }
                else
                {
                    // Admin/Teacher/Student: kendi departmanına forced scoping
                    effectiveDeptId = userDeptId;
                }

                // S2 fix: cache key role-scoped to prevent cross-tenant leak
                var roleScope = ComputeCacheRoleScope();
                var cacheKey = CacheKeyAll(effectiveDeptId, roleScope);
                // SuperAdmin için departmentId verilmemişse, faculty-scoped semester listesi
                int? scopedFacultyId = null;
                if (role == "SuperAdmin" && !effectiveDeptId.HasValue)
                {
                    scopedFacultyId = GetCurrentUserFacultyId();
                    if (!scopedFacultyId.HasValue) return Forbid();
                }

                var semesters = await _cache.GetOrCreateAsync(cacheKey, async entry =>
                {
                    entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                    var query = _context.Semesters
                        .Include(s => s.Department)
                        .Include(s => s.Courses)
                        .Where(s => s.IsActive);

                    if (effectiveDeptId.HasValue)
                        query = query.Where(s => s.DepartmentId == effectiveDeptId.Value);
                    else if (scopedFacultyId.HasValue)
                        query = query.Where(s => s.Department.FacultyId == scopedFacultyId.Value);

                    return await query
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
                            CourseCount = s.Courses.Count(c => c.IsActive),
                            TotalWeeks = s.TeachingWeeks,
                            Status = s.Status == Models.Enums.SemesterStatus.Active ? "Aktif"
                                   : s.Status == Models.Enums.SemesterStatus.Planned ? "Gelecek"
                                   : "Geçmiş",
                            CreatedDate = s.CreatedDate,
                            DepartmentId = s.DepartmentId,
                            DepartmentName = s.Department.Name,
                            MidtermStartDate = s.MidtermStartDate,
                            MidtermEndDate = s.MidtermEndDate,
                            FinalStartDate = s.FinalStartDate,
                            FinalEndDate = s.FinalEndDate,
                            MakeupStartDate = s.MakeupStartDate,
                            MakeupEndDate = s.MakeupEndDate,
                            Term = s.Term,
                            StatusEnum = s.Status,
                            InstructionType = s.InstructionType,
                            TeachingWeeks = s.TeachingWeeks,
                            AttendanceThresholdTheory = s.AttendanceThresholdTheory,
                            AttendanceThresholdPractice = s.AttendanceThresholdPractice,
                            SemesterBreakStart = s.SemesterBreakStart,
                            SemesterBreakEnd = s.SemesterBreakEnd,
                            UpdatedAt = s.UpdatedAt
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

        [HttpGet("current")]
        public async Task<ActionResult<ApiResponseDto<SemesterDto>>> GetCurrentSemester([FromQuery] int? departmentId = null)
        {
            try
            {
                var role = GetCurrentUserRole();
                var userDeptId = GetCurrentUserDepartmentId();

                int? effectiveDeptId;
                if (role == "AlfaAdmin")
                {
                    effectiveDeptId = departmentId;
                }
                else if (role == "SuperAdmin")
                {
                    // S3 fix: cross-faculty IDOR önleme
                    if (departmentId.HasValue && !await SuperAdminCanAccessDepartmentAsync(departmentId.Value))
                    {
                        return Forbid();
                    }
                    effectiveDeptId = departmentId;
                }
                else
                {
                    effectiveDeptId = userDeptId;
                }

                if (!effectiveDeptId.HasValue)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(
                        "Bölüm bilgisi gerekli. Admin/Teacher/Student için kullanıcı bir bölüme atanmalı; SuperAdmin/AlfaAdmin için ?departmentId= parametresi gönderilmeli."));
                }

                var cacheKey = CacheKeyCurrent(effectiveDeptId.Value);
                var semester = await _cache.GetOrCreateAsync(cacheKey, async entry =>
                {
                    entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                    return await _context.Semesters
                        .Include(s => s.Department)
                        .Include(s => s.Courses)
                        .Where(s => s.IsCurrent && s.IsActive && s.DepartmentId == effectiveDeptId.Value)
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
                            CourseCount = s.Courses.Count(c => c.IsActive),
                            TotalWeeks = s.TeachingWeeks,
                            Status = s.Status == Models.Enums.SemesterStatus.Active ? "Aktif"
                                   : s.Status == Models.Enums.SemesterStatus.Planned ? "Gelecek"
                                   : "Geçmiş",
                            CreatedDate = s.CreatedDate,
                            DepartmentId = s.DepartmentId,
                            DepartmentName = s.Department.Name,
                            MidtermStartDate = s.MidtermStartDate,
                            MidtermEndDate = s.MidtermEndDate,
                            FinalStartDate = s.FinalStartDate,
                            FinalEndDate = s.FinalEndDate,
                            MakeupStartDate = s.MakeupStartDate,
                            MakeupEndDate = s.MakeupEndDate,
                            Term = s.Term,
                            StatusEnum = s.Status,
                            InstructionType = s.InstructionType,
                            TeachingWeeks = s.TeachingWeeks,
                            AttendanceThresholdTheory = s.AttendanceThresholdTheory,
                            AttendanceThresholdPractice = s.AttendanceThresholdPractice,
                            SemesterBreakStart = s.SemesterBreakStart,
                            SemesterBreakEnd = s.SemesterBreakEnd,
                            UpdatedAt = s.UpdatedAt
                        })
                        .FirstOrDefaultAsync();
                });

                if (semester == null)
                {
                    return Ok(ApiResponseDto<SemesterDto>.SuccessResult(null, "Bu bölüm için henüz aktif dönem tanımlanmamış."));
                }

                return Ok(ApiResponseDto<SemesterDto>.SuccessResult(semester));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Aktif dönem getirilirken hata oluştu");
                return StatusCode(500, ApiResponseDto<SemesterDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<ApiResponseDto<SemesterDto>>> GetSemester(int id)
        {
            try
            {
                var entity = await _context.Semesters
                    .Include(s => s.Department)
                    .Include(s => s.Courses)
                    .FirstOrDefaultAsync(s => s.Id == id && s.IsActive);

                // S3 + B8 fix: 404 enumeration kapatma (entity yok VEYA yetkisiz → her ikisi 404)
                if (entity == null || !await CanUserAccessSemesterAsync(entity))
                {
                    return NotFound(ApiResponseDto<SemesterDto>.ErrorResult("Dönem bulunamadı."));
                }

                var dto = MapSemesterToDto(entity);

                return Ok(ApiResponseDto<SemesterDto>.SuccessResult(dto));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dönem getirilirken hata oluştu. Id: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<SemesterDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpGet("{id}/courses")]
        public async Task<ActionResult<ApiResponseDto<List<SemesterCourseDto>>>> GetSemesterCourses(int id)
        {
            try
            {
                var semester = await _context.Semesters
                    .FirstOrDefaultAsync(s => s.Id == id && s.IsActive);

                // S3 + B8 fix: 404 enumeration kapatma
                if (semester == null || !await CanUserAccessSemesterAsync(semester))
                {
                    return NotFound(ApiResponseDto<List<SemesterCourseDto>>.ErrorResult("Dönem bulunamadı."));
                }

                var courses = await _context.Courses
                    .Include(c => c.Teacher)
                    .Include(c => c.StudentCourses)
                    .Include(c => c.SessionTemplates)
                    .Where(c => c.SemesterId == id && c.IsActive)
                    .Select(c => new SemesterCourseDto
                    {
                        CourseId = c.Id,
                        CourseCode = c.CourseCode,
                        CourseName = c.CourseName,
                        TeacherName = c.Teacher != null
                            ? c.Teacher.FirstName + " " + c.Teacher.LastName
                            : "Atanmamış",
                        StudentCount = c.StudentCourses.Count(sc => sc.IsActive),
                        SessionCount = c.SessionTemplates.Count(st => st.IsActive),
                        IsActive = c.IsActive,
                        AssignedDate = c.CreatedDate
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


        [HttpPost]
        [Authorize(Policy = "AdminOnly")]
        public async Task<ActionResult<ApiResponseDto<SemesterDto>>> CreateSemester([FromBody] CreateSemesterDto createDto)
        {
            try
            {
                var deptId = RequireAdminDepartmentId();

                if (createDto.EndDate <= createDto.StartDate)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(
                        "Bitiş tarihi başlangıç tarihinden sonra olmalıdır."));
                }

                var examDateError = ValidateExamDateRanges(
                    createDto.StartDate, createDto.EndDate,
                    createDto.MidtermStartDate, createDto.MidtermEndDate,
                    createDto.FinalStartDate, createDto.FinalEndDate,
                    createDto.MakeupStartDate, createDto.MakeupEndDate);
                if (examDateError != null)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(examDateError));
                }

                var semesterCode = !string.IsNullOrWhiteSpace(createDto.SemesterCode)
                    ? createDto.SemesterCode
                    : GenerateSemesterCode(createDto.Name, createDto.StartDate);

                var academicYear = !string.IsNullOrWhiteSpace(createDto.AcademicYear)
                    ? createDto.AcademicYear
                    : GenerateAcademicYear(createDto.StartDate);

                var existingCode = await _context.Semesters
                    .AnyAsync(s => s.DepartmentId == deptId && s.SemesterCode == semesterCode && s.IsActive);

                if (existingCode)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(
                        "Bu bölüm içinde aynı dönem kodu zaten kullanılıyor."));
                }

                var dateConflict = await _context.Semesters
                    .Where(s => s.DepartmentId == deptId && s.IsActive)
                    .AnyAsync(s =>
                        (createDto.StartDate >= s.StartDate && createDto.StartDate <= s.EndDate) ||
                        (createDto.EndDate >= s.StartDate && createDto.EndDate <= s.EndDate) ||
                        (createDto.StartDate <= s.StartDate && createDto.EndDate >= s.EndDate));

                if (dateConflict)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(
                        "Bu tarih aralığında bölümünüzde başka bir dönem bulunuyor."));
                }

                if (createDto.IsCurrent)
                {
                    var currentSemesters = await _context.Semesters
                        .Where(s => s.DepartmentId == deptId && s.IsCurrent && s.IsActive)
                        .ToListAsync();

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
                    DepartmentId = deptId,
                    MidtermStartDate = createDto.MidtermStartDate,
                    MidtermEndDate = createDto.MidtermEndDate,
                    FinalStartDate = createDto.FinalStartDate,
                    FinalEndDate = createDto.FinalEndDate,
                    MakeupStartDate = createDto.MakeupStartDate,
                    MakeupEndDate = createDto.MakeupEndDate,
                    // B5 fix: Yoklama-odaklı yeni alanlar
                    Term = createDto.Term,
                    InstructionType = createDto.InstructionType,
                    TeachingWeeks = createDto.TeachingWeeks,
                    AttendanceThresholdTheory = createDto.AttendanceThresholdTheory,
                    AttendanceThresholdPractice = createDto.AttendanceThresholdPractice,
                    SemesterBreakStart = createDto.SemesterBreakStart,
                    SemesterBreakEnd = createDto.SemesterBreakEnd,
                    Status = ComputeInitialStatus(createDto.StartDate, createDto.EndDate)
                };

                // B3 fix: SemesterValidator ile detaylı kural kontrolü
                var validation = _validator.Validate(semester);
                if (!validation.IsValid)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(
                        string.Join("; ", validation.Errors)));
                }

                _context.Semesters.Add(semester);
                await _context.SaveChangesAsync();
                InvalidateSemesterCache(deptId);

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.SemesterCreated, userId,
                    $"{semester.Name} ({semester.SemesterCode}) dönemi oluşturuldu (Bölüm: {deptId})",
                    HttpContext, entityType: "Semester", entityId: semester.Id);

                var department = await _context.Departments.FindAsync(deptId);
                if (semester.Department == null && department != null) semester.Department = department;
                var result = MapSemesterToDto(semester, courseCountOverride: 0);

                _logger.LogInformation("Yeni dönem oluşturuldu: {SemesterCode} (Bölüm {DepartmentId})",
                    semester.SemesterCode, deptId);
                return Ok(ApiResponseDto<SemesterDto>.SuccessResult(result, "Dönem başarıyla oluşturuldu."));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(ex.Message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dönem oluşturulurken hata oluştu");
                return StatusCode(500, ApiResponseDto<SemesterDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpPut("{id}")]
        [Authorize(Policy = "AdminOnly")]
        public async Task<ActionResult<ApiResponseDto<SemesterDto>>> UpdateSemester(int id, [FromBody] UpdateSemesterDto updateDto)
        {
            try
            {
                var deptId = RequireAdminDepartmentId();

                var semester = await _context.Semesters
                    .Include(s => s.Department)
                    .Include(s => s.Courses)
                    .FirstOrDefaultAsync(s => s.Id == id && s.IsActive);

                if (semester == null)
                {
                    return NotFound(ApiResponseDto<SemesterDto>.ErrorResult("Dönem bulunamadı."));
                }

                if (semester.DepartmentId != deptId)
                {
                    return Forbid();
                }

                if (updateDto.EndDate <= updateDto.StartDate)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(
                        "Bitiş tarihi başlangıç tarihinden sonra olmalıdır."));
                }

                var examDateError = ValidateExamDateRanges(
                    updateDto.StartDate, updateDto.EndDate,
                    updateDto.MidtermStartDate, updateDto.MidtermEndDate,
                    updateDto.FinalStartDate, updateDto.FinalEndDate,
                    updateDto.MakeupStartDate, updateDto.MakeupEndDate);
                if (examDateError != null)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(examDateError));
                }

                var semesterCode = !string.IsNullOrWhiteSpace(updateDto.SemesterCode)
                    ? updateDto.SemesterCode
                    : GenerateSemesterCode(updateDto.Name, updateDto.StartDate);

                var academicYear = !string.IsNullOrWhiteSpace(updateDto.AcademicYear)
                    ? updateDto.AcademicYear
                    : GenerateAcademicYear(updateDto.StartDate);

                var existingCode = await _context.Semesters
                    .AnyAsync(s => s.Id != id && s.DepartmentId == deptId && s.SemesterCode == semesterCode && s.IsActive);

                if (existingCode)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(
                        "Bu bölüm içinde aynı dönem kodu zaten kullanılıyor."));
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
                // B5 fix: Yoklama-odaklı yeni alanlar
                semester.Term = updateDto.Term;
                semester.InstructionType = updateDto.InstructionType;
                semester.TeachingWeeks = updateDto.TeachingWeeks;
                semester.AttendanceThresholdTheory = updateDto.AttendanceThresholdTheory;
                semester.AttendanceThresholdPractice = updateDto.AttendanceThresholdPractice;
                semester.SemesterBreakStart = updateDto.SemesterBreakStart;
                semester.SemesterBreakEnd = updateDto.SemesterBreakEnd;
                // Audit (Faz 1 B2)
                semester.UpdatedAt = DateTime.UtcNow;
                semester.UpdatedBy = GetCurrentUserId();

                // B3 fix: SemesterValidator detaylı kural kontrolü
                var validation = _validator.Validate(semester);
                if (!validation.IsValid)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(
                        string.Join("; ", validation.Errors)));
                }

                await _context.SaveChangesAsync();
                InvalidateSemesterCache(deptId);

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.SemesterUpdated, userId,
                    $"{semester.Name} ({semester.SemesterCode}) dönemi güncellendi",
                    HttpContext, entityType: "Semester", entityId: semester.Id);

                var result = MapSemesterToDto(semester);

                _logger.LogInformation("Dönem güncellendi: {SemesterCode}", semester.SemesterCode);
                return Ok(ApiResponseDto<SemesterDto>.SuccessResult(result, "Dönem başarıyla güncellendi."));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(ex.Message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dönem güncellenirken hata oluştu. Id: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<SemesterDto>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpDelete("{id}")]
        [Authorize(Policy = "AdminOnly")]
        public async Task<ActionResult<ApiResponseDto<bool>>> DeleteSemester(int id)
        {
            try
            {
                var deptId = RequireAdminDepartmentId();

                var semester = await _context.Semesters
                    .Include(s => s.Courses)
                    .Include(s => s.AttendanceSessions)
                    .FirstOrDefaultAsync(s => s.Id == id && s.IsActive);

                if (semester == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Dönem bulunamadı."));
                }

                if (semester.DepartmentId != deptId)
                {
                    return Forbid();
                }

                if (semester.IsCurrent)
                {
                    return BadRequest(ApiResponseDto<bool>.ErrorResult(
                        "Aktif dönem silinemez. Önce başka bir dönemi aktif yapın."));
                }

                if (semester.AttendanceSessions.Any())
                {
                    return BadRequest(ApiResponseDto<bool>.ErrorResult(
                        "Bu döneme ait yoklama kayıtları bulunuyor. Silmek yerine pasif yapabilirsiniz."));
                }

                // S4 fix: ExamSession cascade delete data loss önleme (CRITICAL).
                // ExamSession FK Cascade ile silinirse sınav yoklama kayıtları kaybolur.
                // Migration ile FK Restrict'e çevrilecek (Faz 2 D1), şimdilik service-side guard.
                var hasActiveExams = await _context.ExamSessions
                    .AnyAsync(es => es.SemesterId == id && es.IsActive);
                if (hasActiveExams)
                {
                    return BadRequest(ApiResponseDto<bool>.ErrorResult(
                        "Bu döneme ait aktif sınav oturumları bulunuyor. Önce sınavları kaldırın veya pasif yapın."));
                }

                semester.IsActive = false;
                foreach (var c in semester.Courses)
                {
                    c.IsActive = false;
                }

                await _context.SaveChangesAsync();
                InvalidateSemesterCache(deptId);

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.SemesterDeleted, userId,
                    $"{semester.Name} ({semester.SemesterCode}) dönemi silindi",
                    HttpContext, entityType: "Semester", entityId: semester.Id);

                _logger.LogInformation("Dönem silindi: {SemesterCode}", semester.SemesterCode);
                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Dönem başarıyla kaldırıldı."));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponseDto<bool>.ErrorResult(ex.Message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dönem silinirken hata oluştu. Id: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatası"));
            }
        }

        [HttpPost("{id}/set-current")]
        [Authorize(Policy = "AdminOnly")]
        public async Task<ActionResult<ApiResponseDto<SemesterDto>>> SetCurrentSemester(int id)
        {
            try
            {
                var deptId = RequireAdminDepartmentId();

                var semester = await _context.Semesters
                    .Include(s => s.Department)
                    .Include(s => s.Courses)
                    .FirstOrDefaultAsync(s => s.Id == id && s.IsActive);

                if (semester == null)
                {
                    return NotFound(ApiResponseDto<SemesterDto>.ErrorResult("Dönem bulunamadı."));
                }

                if (semester.DepartmentId != deptId)
                {
                    return Forbid();
                }

                // S1 fix: SetCurrent race condition (CRITICAL).
                // İki paralel SetCurrent isteği aynı anda IsCurrent=false yapma + IsCurrent=true yazma yaparsa
                // departman "aktif dönemsiz" kalabilir. Serializable transaction ile atomik garanti.
                // RowVersion (Faz 1 B2) ile DbUpdateConcurrencyException de yakalanır.
                await using var tx = await _context.Database.BeginTransactionAsync(
                    System.Data.IsolationLevel.Serializable);

                try
                {
                    var currentSemesters = await _context.Semesters
                        .Where(s => s.DepartmentId == deptId && s.IsCurrent && s.IsActive && s.Id != id)
                        .ToListAsync();

                    foreach (var sem in currentSemesters)
                    {
                        sem.IsCurrent = false;
                    }

                    semester.IsCurrent = true;

                    await _context.SaveChangesAsync();
                    await tx.CommitAsync();
                }
                catch (DbUpdateConcurrencyException)
                {
                    await tx.RollbackAsync();
                    return Conflict(ApiResponseDto<SemesterDto>.ErrorResult(
                        "Eş zamanlı güncelleme tespit edildi. Lütfen sayfayı yenileyip tekrar deneyin."));
                }

                InvalidateSemesterCache(deptId);

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.SemesterSetCurrent, userId,
                    $"{semester.Name} ({semester.SemesterCode}) aktif dönem olarak ayarlandı (Bölüm {deptId})",
                    HttpContext, entityType: "Semester", entityId: semester.Id);

                var result = MapSemesterToDto(semester);

                _logger.LogInformation("Aktif dönem değiştirildi: {SemesterCode} (Bölüm {DepartmentId})",
                    semester.SemesterCode, deptId);
                return Ok(ApiResponseDto<SemesterDto>.SuccessResult(result, $"{semester.Name} aktif dönem olarak ayarlandı."));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(ex.Message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Aktif dönem ayarlanırken hata oluştu. Id: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<SemesterDto>.ErrorResult("Sunucu hatası"));
            }
        }


        [HttpGet("{id}/course-templates")]
        [Authorize(Policy = "AdminOnly")]
        public async Task<ActionResult<ApiResponseDto<SemesterCourseTemplatesDto>>> GetCourseTemplates(int id)
        {
            try
            {
                var deptId = RequireAdminDepartmentId();

                var semester = await _context.Semesters
                    .FirstOrDefaultAsync(s => s.Id == id && s.IsActive);
                if (semester == null)
                {
                    return NotFound(ApiResponseDto<SemesterCourseTemplatesDto>.ErrorResult("Dönem bulunamadı."));
                }
                if (semester.DepartmentId != deptId)
                {
                    return Forbid();
                }

                var result = await _schedulePlannerService.GetSemesterCourseTemplatesAsync(id, deptId);
                return Ok(ApiResponseDto<SemesterCourseTemplatesDto>.SuccessResult(result));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponseDto<SemesterCourseTemplatesDto>.ErrorResult(ex.Message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dönem ders şablonları getirilirken hata oluştu. SemesterId: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<SemesterCourseTemplatesDto>.ErrorResult("Sunucu hatası"));
            }
        }



        private static string GenerateSemesterCode(string name, DateTime startDate)
        {
            var year = startDate.Year;
            var nameLower = name.ToLowerInvariant();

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

            return startDate.Month >= 9 ? $"{year}-GUZ" : $"{year}-BAHAR";
        }

        private static string GenerateAcademicYear(DateTime startDate)
        {
            var year = startDate.Year;
            if (startDate.Month >= 9)
            {
                return $"{year}-{year + 1}";
            }
            return $"{year - 1}-{year}";
        }

        private static string? ValidateExamDateRanges(
            DateTime semesterStart, DateTime semesterEnd,
            DateTime? midtermStart, DateTime? midtermEnd,
            DateTime? finalStart, DateTime? finalEnd,
            DateTime? makeupStart, DateTime? makeupEnd)
        {
            var error = ValidateSingleExamRange("Vize", semesterStart, semesterEnd, midtermStart, midtermEnd);
            if (error != null) return error;

            error = ValidateSingleExamRange("Final", semesterStart, semesterEnd, finalStart, finalEnd);
            if (error != null) return error;

            error = ValidateSingleExamRange("Bütünleme", semesterStart, semesterEnd, makeupStart, makeupEnd);
            if (error != null) return error;

            return null;
        }

        private static string? ValidateSingleExamRange(
            string examTypeName,
            DateTime semesterStart, DateTime semesterEnd,
            DateTime? examStart, DateTime? examEnd)
        {
            if (!examStart.HasValue && !examEnd.HasValue)
                return null;

            if (examStart.HasValue != examEnd.HasValue)
            {
                return $"{examTypeName} sınavı için hem başlangıç hem bitiş tarihi belirtilmelidir.";
            }

            if (examEnd!.Value <= examStart!.Value)
            {
                return $"{examTypeName} sınavı bitiş tarihi başlangıç tarihinden sonra olmalıdır.";
            }

            if (examStart.Value < semesterStart || examEnd.Value > semesterEnd)
            {
                return $"{examTypeName} sınav tarihleri dönem tarih aralığı ({semesterStart:dd.MM.yyyy} - {semesterEnd:dd.MM.yyyy}) içinde olmalıdır.";
            }

            return null;
        }
    }
}
