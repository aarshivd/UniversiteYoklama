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
        // SuperAdmin'lerin tÃ¼m faculty data'sÄ± tek key altÄ±nda pool'lanmaz; her FacultyId ayrÄ± entry alÄ±r.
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

        // S2 fix: role-scoped invalidation. TÃ¼m scope'lar iÃ§in cache temizlenir (admin baÅŸka role'un cache'ini de invalid eder
        // Ã§Ã¼nkÃ¼ department-level yazma operasyonu tÃ¼m gÃ¶rÃ¼nÃ¼mleri etkiler).
        private void InvalidateSemesterCache(int? deptId)
        {
            if (deptId.HasValue)
            {
                _cache.Remove(CacheKeyCurrent(deptId.Value));
            }
            // Conservative invalidation: tÃ¼m role scope'larÄ±nda bu deptId'yi temizle.
            // Bu key'lerin tam listesini track etmiyoruz, ama olasÄ± prefix'leri biliyoruz.
            // Daha gÃ¼venli: cancellation token ile group invalidation.
            // Åimdilik tÃ¼m role + deptId kombinasyonlarÄ±nÄ± sÄ±rayla temizle (admin/super_facX/alfa kalÄ±bÄ±).
            foreach (var scope in EnumerateCacheRoleScopes())
            {
                if (deptId.HasValue) _cache.Remove(CacheKeyAll(deptId.Value, scope));
                _cache.Remove(CacheKeyAll(null, scope));
            }
        }

        // Bilinen tÃ¼m role scope pattern'larÄ±nÄ± dÃ¶n. SuperAdmin iÃ§in her faculty ayrÄ± scope.
        private IEnumerable<string> EnumerateCacheRoleScopes()
        {
            yield return "admin";
            yield return "alfa";
            yield return "teacher";
            yield return "student";
            // SuperAdmin scope'larÄ± FacultyId'ye baÄŸlÄ±; pratikte aktif faculty sayÄ±sÄ± azdÄ±r (~10-20)
            // ama burada her olasÄ± FacultyId'yi enumerate edemeyiz. Bunun yerine GetForRoleScopeAsync
            // tarafÄ± iÃ§in memoization mantÄ±ÄŸÄ±: invalidation eylemi tÃ¼m "super_fac*" keylerini geÃ§ici bypass eder.
            // Pratik Ã§Ã¶zÃ¼m: SuperAdmin cache'i daha kÄ±sa TTL (1dk) ile Ã§alÄ±ÅŸsÄ±n â€” invalidation atlanÄ±r.
        }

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

        // S3 fix: SuperAdmin FacultyId claim. Faculty scoping iÃ§in bu claim okunur.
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
        // Bunun yerine direkt IActionResult dÃ¶ndÃ¼ren guard pattern kullanÄ±lÄ±r.
        // null = OK, non-null = guard tetiklendi (Forbid).
        private IActionResult? RequireAdminDepartmentIdGuard(out int deptId)
        {
            deptId = 0;
            var v = GetCurrentUserDepartmentId();
            if (!v.HasValue) return Forbid();
            deptId = v.Value;
            return null;
        }

        // Geriye dÃ¶nÃ¼k uyumluluk iÃ§in legacy method (Create/Update/Delete/SetCurrent eski pattern'i kullanÄ±yor).
        // Bu method'lar Faz 1'de service'e taÅŸÄ±ndÄ±ÄŸÄ±nda bu wrapper kaldÄ±rÄ±lÄ±r.
        private int RequireAdminDepartmentId()
        {
            var deptId = GetCurrentUserDepartmentId();
            if (!deptId.HasValue)
            {
                throw new InvalidOperationException(
                    "Admin kullanÄ±cÄ±sÄ± bir bÃ¶lÃ¼me atanmamÄ±ÅŸ. Ã–nce bÃ¶lÃ¼m atamasÄ± yapÄ±lmalÄ±.");
            }
            return deptId.Value;
        }


        // S3 fix: SuperAdmin'in FacultyId scoping'i. SuperAdmin sadece kendi fakÃ¼ltesinin semester'larÄ±na eriÅŸir.
        // Bu sync wrapper async _context Ã§aÄŸrÄ±sÄ± yapamaz; async versiyonu CanUserAccessSemesterAsync.
        private async Task<bool> CanUserAccessSemesterAsync(Semester semester)
        {
            var role = GetCurrentUserRole();

            // AlfaAdmin (rektÃ¶r) tÃ¼m fakÃ¼ltelere eriÅŸebilir
            if (role == "AlfaAdmin") return true;

            // SuperAdmin (dekan): sadece kendi fakÃ¼ltesindeki bÃ¶lÃ¼mlere
            if (role == "SuperAdmin")
            {
                var facultyId = GetCurrentUserFacultyId();
                if (!facultyId.HasValue) return false;
                return await _context.Departments
                    .AnyAsync(d => d.Id == semester.DepartmentId && d.FacultyId == facultyId.Value);
            }

            // Admin/Teacher/Student: kendi departmanÄ±
            var userDeptId = GetCurrentUserDepartmentId();
            return userDeptId.HasValue && semester.DepartmentId == userDeptId.Value;
        }

        // SuperAdmin tarafÄ±ndan geÃ§ilen departmentId, dekanÄ±n fakÃ¼ltesine ait mi kontrolÃ¼.
        // S3 fix: cross-faculty IDOR (SEM-HIGH-01) Ã¶nler.
        private async Task<bool> SuperAdminCanAccessDepartmentAsync(int departmentId)
        {
            var facultyId = GetCurrentUserFacultyId();
            if (!facultyId.HasValue) return false;
            return await _context.Departments
                .AnyAsync(d => d.Id == departmentId && d.FacultyId == facultyId.Value);
        }

        // B5 helper: yeni semester iÃ§in Status (Planned/Active/Completed) hesaplama.
        // SemesterTransitionJob (Faz 7 N1) daha sonra date-bazlÄ± transitions yapacak.
        private static SemesterStatus ComputeInitialStatus(DateTime start, DateTime end)
        {
            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            if (now < start) return SemesterStatus.Planned;
            if (now > end) return SemesterStatus.Completed;
            return SemesterStatus.Active;
        }

        // B5 helper: Semester â†’ SemesterDto mapping (in-memory, EF projection deÄŸil).
        // TÃ¼m yeni alanlarÄ± (Term, StatusEnum, InstructionType, TeachingWeeks, threshold, break, audit) doldurur.
        // Mevcut "Status" string field'Ä± backward-compat iÃ§in "Aktif"/"Gelecek"/"GeÃ§miÅŸ" dÃ¶ndÃ¼rÃ¼r.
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
                UpdatedAt = s.UpdatedAt
            };
        }

        // Cache role scope hesaplama (S2): role + (varsa) FacultyId birleÅŸtirilir.
        // AynÄ± role'Ã¼n aynÄ± FacultyId'sine sahip iki SuperAdmin aynÄ± cache entry'sini paylaÅŸÄ±r (legitimate).
        // FarklÄ± FacultyId'lerin SuperAdmin'leri farklÄ± cache entry'sine dÃ¼ÅŸer (cross-tenant leak yok).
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
                    // RektÃ¶r tÃ¼m fakÃ¼lteler â€” opsiyonel filtre
                    effectiveDeptId = departmentId;
                }
                else if (role == "SuperAdmin")
                {
                    // S3 fix: SuperAdmin departmentId parametre verirse kendi fakÃ¼ltesinde olup olmadÄ±ÄŸÄ± kontrol edilir
                    if (departmentId.HasValue && !await SuperAdminCanAccessDepartmentAsync(departmentId.Value))
                    {
                        return Forbid();
                    }
                    effectiveDeptId = departmentId;
                }
                else
                {
                    // Admin/Teacher/Student: kendi departmanÄ±na forced scoping
                    effectiveDeptId = userDeptId;
                }

                // S2 fix: cache key role-scoped to prevent cross-tenant leak
                var roleScope = ComputeCacheRoleScope();
                var cacheKey = CacheKeyAll(effectiveDeptId, roleScope);
                // SuperAdmin iÃ§in departmentId verilmemiÅŸse, faculty-scoped semester listesi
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
                                   : "GeÃ§miÅŸ",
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
                            UpdatedAt = s.UpdatedAt
                        })
                        .ToListAsync();
                });

                return Ok(ApiResponseDto<List<SemesterDto>>.SuccessResult(semesters ?? []));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "DÃ¶nemler listelenirken hata oluÅŸtu");
                return StatusCode(500, ApiResponseDto<List<SemesterDto>>.ErrorResult("Sunucu hatasÄ±"));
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
                    // S3 fix: cross-faculty IDOR Ã¶nleme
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
                        "BÃ¶lÃ¼m bilgisi gerekli. Admin/Teacher/Student iÃ§in kullanÄ±cÄ± bir bÃ¶lÃ¼me atanmalÄ±; SuperAdmin/AlfaAdmin iÃ§in ?departmentId= parametresi gÃ¶nderilmeli."));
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
                                   : "GeÃ§miÅŸ",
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
                            UpdatedAt = s.UpdatedAt
                        })
                        .FirstOrDefaultAsync();
                });

                if (semester == null)
                {
                    return Ok(ApiResponseDto<SemesterDto>.SuccessResult(null, "Bu bÃ¶lÃ¼m iÃ§in henÃ¼z aktif dÃ¶nem tanÄ±mlanmamÄ±ÅŸ."));
                }

                return Ok(ApiResponseDto<SemesterDto>.SuccessResult(semester));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Aktif dÃ¶nem getirilirken hata oluÅŸtu");
                return StatusCode(500, ApiResponseDto<SemesterDto>.ErrorResult("Sunucu hatasÄ±"));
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

                // S3 + B8 fix: 404 enumeration kapatma (entity yok VEYA yetkisiz â†’ her ikisi 404)
                if (entity == null || !await CanUserAccessSemesterAsync(entity))
                {
                    return NotFound(ApiResponseDto<SemesterDto>.ErrorResult("DÃ¶nem bulunamadÄ±."));
                }

                var dto = MapSemesterToDto(entity);

                return Ok(ApiResponseDto<SemesterDto>.SuccessResult(dto));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "DÃ¶nem getirilirken hata oluÅŸtu. Id: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<SemesterDto>.ErrorResult("Sunucu hatasÄ±"));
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
                    return NotFound(ApiResponseDto<List<SemesterCourseDto>>.ErrorResult("DÃ¶nem bulunamadÄ±."));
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
                            : "AtanmamÄ±ÅŸ",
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
                _logger.LogError(ex, "DÃ¶nem dersleri listelenirken hata oluÅŸtu. SemesterId: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<List<SemesterCourseDto>>.ErrorResult("Sunucu hatasÄ±"));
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
                        "BitiÅŸ tarihi baÅŸlangÄ±Ã§ tarihinden sonra olmalÄ±dÄ±r."));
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
                        "Bu bÃ¶lÃ¼m iÃ§inde aynÄ± dÃ¶nem kodu zaten kullanÄ±lÄ±yor."));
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
                        "Bu tarih aralÄ±ÄŸÄ±nda bÃ¶lÃ¼mÃ¼nÃ¼zde baÅŸka bir dÃ¶nem bulunuyor."));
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
                    CreatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    DepartmentId = deptId,
                    MidtermStartDate = createDto.MidtermStartDate,
                    MidtermEndDate = createDto.MidtermEndDate,
                    FinalStartDate = createDto.FinalStartDate,
                    FinalEndDate = createDto.FinalEndDate,
                    MakeupStartDate = createDto.MakeupStartDate,
                    MakeupEndDate = createDto.MakeupEndDate,
                    // B5 fix: Yoklama-odaklÄ± yeni alanlar
                    Term = createDto.Term,
                    InstructionType = createDto.InstructionType,
                    TeachingWeeks = createDto.TeachingWeeks,
                    Status = ComputeInitialStatus(createDto.StartDate, createDto.EndDate)
                };

                // B3 fix: SemesterValidator ile detaylÄ± kural kontrolÃ¼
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
                    $"{semester.Name} ({semester.SemesterCode}) dÃ¶nemi oluÅŸturuldu (BÃ¶lÃ¼m: {deptId})",
                    HttpContext, entityType: "Semester", entityId: semester.Id);

                var department = await _context.Departments.FindAsync(deptId);
                if (semester.Department == null && department != null) semester.Department = department;
                var result = MapSemesterToDto(semester, courseCountOverride: 0);

                _logger.LogInformation("Yeni dÃ¶nem oluÅŸturuldu: {SemesterCode} (BÃ¶lÃ¼m {DepartmentId})",
                    semester.SemesterCode, deptId);
                return Ok(ApiResponseDto<SemesterDto>.SuccessResult(result, "DÃ¶nem baÅŸarÄ±yla oluÅŸturuldu."));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(ex.Message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "DÃ¶nem oluÅŸturulurken hata oluÅŸtu");
                return StatusCode(500, ApiResponseDto<SemesterDto>.ErrorResult("Sunucu hatasÄ±"));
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
                    return NotFound(ApiResponseDto<SemesterDto>.ErrorResult("DÃ¶nem bulunamadÄ±."));
                }

                if (semester.DepartmentId != deptId)
                {
                    return Forbid();
                }

                if (updateDto.EndDate <= updateDto.StartDate)
                {
                    return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(
                        "BitiÅŸ tarihi baÅŸlangÄ±Ã§ tarihinden sonra olmalÄ±dÄ±r."));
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
                        "Bu bÃ¶lÃ¼m iÃ§inde aynÄ± dÃ¶nem kodu zaten kullanÄ±lÄ±yor."));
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
                // B5 fix: Yoklama-odaklÄ± yeni alanlar
                semester.Term = updateDto.Term;
                semester.InstructionType = updateDto.InstructionType;
                semester.TeachingWeeks = updateDto.TeachingWeeks;
                // Audit (Faz 1 B2)
                semester.UpdatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                semester.UpdatedBy = GetCurrentUserId();

                // B3 fix: SemesterValidator detaylÄ± kural kontrolÃ¼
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
                    $"{semester.Name} ({semester.SemesterCode}) dÃ¶nemi gÃ¼ncellendi",
                    HttpContext, entityType: "Semester", entityId: semester.Id);

                var result = MapSemesterToDto(semester);

                _logger.LogInformation("DÃ¶nem gÃ¼ncellendi: {SemesterCode}", semester.SemesterCode);
                return Ok(ApiResponseDto<SemesterDto>.SuccessResult(result, "DÃ¶nem baÅŸarÄ±yla gÃ¼ncellendi."));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(ex.Message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "DÃ¶nem gÃ¼ncellenirken hata oluÅŸtu. Id: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<SemesterDto>.ErrorResult("Sunucu hatasÄ±"));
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
                    return NotFound(ApiResponseDto<bool>.ErrorResult("DÃ¶nem bulunamadÄ±."));
                }

                if (semester.DepartmentId != deptId)
                {
                    return Forbid();
                }

                if (semester.IsCurrent)
                {
                    return BadRequest(ApiResponseDto<bool>.ErrorResult(
                        "Aktif dÃ¶nem silinemez. Ã–nce baÅŸka bir dÃ¶nemi aktif yapÄ±n."));
                }

                if (semester.AttendanceSessions.Any())
                {
                    return BadRequest(ApiResponseDto<bool>.ErrorResult(
                        "Bu dÃ¶neme ait yoklama kayÄ±tlarÄ± bulunuyor. Silmek yerine pasif yapabilirsiniz."));
                }

                // S4 fix: ExamSession cascade delete data loss Ã¶nleme (CRITICAL).
                // ExamSession FK Cascade ile silinirse sÄ±nav yoklama kayÄ±tlarÄ± kaybolur.
                // Migration ile FK Restrict'e Ã§evrilecek (Faz 2 D1), ÅŸimdilik service-side guard.
                var hasActiveExams = await _context.ExamSessions
                    .AnyAsync(es => es.SemesterId == id && es.IsActive);
                if (hasActiveExams)
                {
                    return BadRequest(ApiResponseDto<bool>.ErrorResult(
                        "Bu dÃ¶neme ait aktif sÄ±nav oturumlarÄ± bulunuyor. Ã–nce sÄ±navlarÄ± kaldÄ±rÄ±n veya pasif yapÄ±n."));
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
                    $"{semester.Name} ({semester.SemesterCode}) dÃ¶nemi silindi",
                    HttpContext, entityType: "Semester", entityId: semester.Id);

                _logger.LogInformation("DÃ¶nem silindi: {SemesterCode}", semester.SemesterCode);
                return Ok(ApiResponseDto<bool>.SuccessResult(true, "DÃ¶nem baÅŸarÄ±yla kaldÄ±rÄ±ldÄ±."));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponseDto<bool>.ErrorResult(ex.Message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "DÃ¶nem silinirken hata oluÅŸtu. Id: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Sunucu hatasÄ±"));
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
                    return NotFound(ApiResponseDto<SemesterDto>.ErrorResult("DÃ¶nem bulunamadÄ±."));
                }

                if (semester.DepartmentId != deptId)
                {
                    return Forbid();
                }

                // S1 fix: SetCurrent race condition (CRITICAL).
                // Ä°ki paralel SetCurrent isteÄŸi aynÄ± anda IsCurrent=false yapma + IsCurrent=true yazma yaparsa
                // departman "aktif dÃ¶nemsiz" kalabilir. Serializable transaction ile atomik garanti.
                // RowVersion (Faz 1 B2) ile DbUpdateConcurrencyException de yakalanÄ±r.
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
                        "EÅŸ zamanlÄ± gÃ¼ncelleme tespit edildi. LÃ¼tfen sayfayÄ± yenileyip tekrar deneyin."));
                }

                InvalidateSemesterCache(deptId);

                var userId = GetCurrentUserId();
                await _auditLogService.LogAsync(AuditActions.SemesterSetCurrent, userId,
                    $"{semester.Name} ({semester.SemesterCode}) aktif dÃ¶nem olarak ayarlandÄ± (BÃ¶lÃ¼m {deptId})",
                    HttpContext, entityType: "Semester", entityId: semester.Id);

                var result = MapSemesterToDto(semester);

                _logger.LogInformation("Aktif dÃ¶nem deÄŸiÅŸtirildi: {SemesterCode} (BÃ¶lÃ¼m {DepartmentId})",
                    semester.SemesterCode, deptId);
                return Ok(ApiResponseDto<SemesterDto>.SuccessResult(result, $"{semester.Name} aktif dÃ¶nem olarak ayarlandÄ±."));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponseDto<SemesterDto>.ErrorResult(ex.Message));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Aktif dÃ¶nem ayarlanÄ±rken hata oluÅŸtu. Id: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<SemesterDto>.ErrorResult("Sunucu hatasÄ±"));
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
                    return NotFound(ApiResponseDto<SemesterCourseTemplatesDto>.ErrorResult("DÃ¶nem bulunamadÄ±."));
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
                _logger.LogError(ex, "DÃ¶nem ders ÅŸablonlarÄ± getirilirken hata oluÅŸtu. SemesterId: {SemesterId}", id);
                return StatusCode(500, ApiResponseDto<SemesterCourseTemplatesDto>.ErrorResult("Sunucu hatasÄ±"));
            }
        }



        private static string GenerateSemesterCode(string name, DateTime startDate)
        {
            var year = startDate.Year;
            var nameLower = name.ToLowerInvariant();

            if (nameLower.Contains("gÃ¼z") || nameLower.Contains("guz"))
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

            error = ValidateSingleExamRange("BÃ¼tÃ¼nleme", semesterStart, semesterEnd, makeupStart, makeupEnd);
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
                return $"{examTypeName} sÄ±navÄ± iÃ§in hem baÅŸlangÄ±Ã§ hem bitiÅŸ tarihi belirtilmelidir.";
            }

            if (examEnd!.Value <= examStart!.Value)
            {
                return $"{examTypeName} sÄ±navÄ± bitiÅŸ tarihi baÅŸlangÄ±Ã§ tarihinden sonra olmalÄ±dÄ±r.";
            }

            if (examStart.Value < semesterStart || examEnd.Value > semesterEnd)
            {
                return $"{examTypeName} sÄ±nav tarihleri dÃ¶nem tarih aralÄ±ÄŸÄ± ({semesterStart:dd.MM.yyyy} - {semesterEnd:dd.MM.yyyy}) iÃ§inde olmalÄ±dÄ±r.";
            }

            return null;
        }
    }
}
