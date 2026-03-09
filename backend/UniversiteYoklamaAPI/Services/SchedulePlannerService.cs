using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Helpers;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class SchedulePlannerService : ISchedulePlannerService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<SchedulePlannerService> _logger;
        private readonly IAuditLogService _auditLogService;

        public SchedulePlannerService(
            ApplicationDbContext context,
            ILogger<SchedulePlannerService> logger,
            IAuditLogService auditLogService)
        {
            _context = context;
            _logger = logger;
            _auditLogService = auditLogService;
        }

        // =====================================================================
        // GET SEMESTER COURSE TEMPLATES
        // =====================================================================

        public async Task<SemesterCourseTemplatesDto> GetSemesterCourseTemplatesAsync(
            int semesterId, int? departmentId)
        {
            var semester = await _context.Semesters
                .FirstOrDefaultAsync(s => s.Id == semesterId);

            if (semester == null)
                throw new KeyNotFoundException($"Dönem bulunamadı: {semesterId}");

            // Dönemin derslerini oturum şablonları ile birlikte çek
            var query = _context.CourseSemesters
                .Where(cs => cs.SemesterId == semesterId && cs.IsActive && cs.Course.IsActive)
                .Include(cs => cs.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(cs => cs.Course)
                    .ThenInclude(c => c.SessionTemplates.Where(st => st.IsActive))
                        .ThenInclude(st => st.Classroom)
                .AsQueryable();

            // Bölüm filtresi
            if (departmentId.HasValue)
            {
                query = query.Where(cs => cs.Course.DepartmentId == departmentId.Value);
            }

            var courseSemesters = await query.ToListAsync();

            // Self-healing: mevcut dönem sorgulandığında sonuç boşsa
            // aktif dersleri otomatik döneme bağla
            if (courseSemesters.Count == 0 && semester.IsCurrent)
            {
                var unlinkedQuery = _context.Courses
                    .Where(c => c.IsActive)
                    .Include(c => c.Teacher)
                    .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                        .ThenInclude(st => st.Classroom)
                    .AsQueryable();

                if (departmentId.HasValue)
                    unlinkedQuery = unlinkedQuery.Where(c => c.DepartmentId == departmentId.Value);

                var unlinkedCourses = await unlinkedQuery.ToListAsync();

                // Batch check — avoid N+1 loop with per-item AnyAsync
                var unlinkedCourseIds = unlinkedCourses.Select(uc => uc.Id).ToList();
                var existingCourseIds = await _context.CourseSemesters
                    .Where(cs => cs.SemesterId == semesterId && unlinkedCourseIds.Contains(cs.CourseId))
                    .Select(cs => cs.CourseId)
                    .ToHashSetAsync();

                foreach (var uc in unlinkedCourses)
                {
                    if (!existingCourseIds.Contains(uc.Id))
                    {
                        _context.CourseSemesters.Add(new CourseSemester
                        {
                            CourseId = uc.Id,
                            SemesterId = semesterId,
                            IsActive = true,
                            AssignedDate = DateTime.UtcNow
                        });
                    }
                }

                if (unlinkedCourses.Any())
                {
                    await _context.SaveChangesAsync();
                    // Tekrar sorgula - artık kayıtlar var
                    courseSemesters = await query.ToListAsync();
                }
            }

            var courses = courseSemesters.Select(cs => new CourseTemplateDto
            {
                OriginalCourseId = cs.Course.Id,
                CourseName = cs.Course.CourseName,
                CourseCode = cs.Course.CourseCode,
                TeacherId = cs.Course.TeacherId,
                TeacherName = cs.Course.Teacher != null
                    ? $"{cs.Course.Teacher.FirstName} {cs.Course.Teacher.LastName}"
                    : "Bilinmiyor",
                CourseType = cs.Course.CourseType ?? "Theoretical",
                TheoreticalAbsenceLimit = cs.Course.TheoreticalAbsenceLimit,
                PracticalAbsenceLimit = cs.Course.PracticalAbsenceLimit,
                TheoreticalAbsenceLimitPercentage = cs.Course.TheoreticalAbsenceLimitPercentage,
                PracticalAbsenceLimitPercentage = cs.Course.PracticalAbsenceLimitPercentage,
                SessionTemplates = cs.Course.SessionTemplates
                    .Where(st => st.IsActive)
                    .Select(st => new SessionTemplateExportDto
                    {
                        OriginalTemplateId = st.Id,
                        SessionType = st.SessionType,
                        DayOfWeek = st.DayOfWeek,
                        ClassroomId = st.ClassroomId,
                        ClassroomName = st.Classroom?.Name ?? "Bilinmiyor",
                        BuildingName = st.Classroom?.BuildingName ?? "",
                        StartTime = st.StartTime.ToString(@"hh\:mm"),
                        EndTime = st.EndTime.ToString(@"hh\:mm"),
                    })
                    .ToList()
            }).ToList();

            return new SemesterCourseTemplatesDto
            {
                SemesterId = semesterId,
                SemesterName = semester.Name,
                CourseCount = courses.Count,
                Courses = courses
            };
        }

        // =====================================================================
        // VALIDATE BATCH
        // =====================================================================

        public async Task<BatchValidationResultDto> ValidateBatchAsync(
            BatchValidationRequestDto request, int? departmentId)
        {
            var conflicts = new List<BatchConflictDto>();
            var allSessions = new List<(DraftCourseDto Course, DraftSessionTemplateDto Session)>();

            // Tüm taslak oturumları düzleştir
            foreach (var course in request.Courses)
            {
                foreach (var session in course.SessionTemplates)
                {
                    allSessions.Add((course, session));
                }
            }

            // 1. Taslak oturumlar arasında çapraz çakışma kontrolü
            for (int i = 0; i < allSessions.Count; i++)
            {
                for (int j = i + 1; j < allSessions.Count; j++)
                {
                    var (course1, session1) = allSessions[i];
                    var (course2, session2) = allSessions[j];

                    // Aynı gün mü?
                    if (session1.DayOfWeek != session2.DayOfWeek) continue;

                    var start1 = TimeSpan.Parse(session1.StartTime);
                    var end1 = TimeSpan.Parse(session1.EndTime);
                    var start2 = TimeSpan.Parse(session2.StartTime);
                    var end2 = TimeSpan.Parse(session2.EndTime);

                    // Zaman çakışması var mı?
                    if (start1 >= end2 || start2 >= end1) continue;

                    var day1Name = ScheduleHelper.GetDayOfWeekName(session1.DayOfWeek);
                    var time1 = $"{session1.StartTime}-{session1.EndTime}";
                    var time2 = $"{session2.StartTime}-{session2.EndTime}";

                    // Aynı öğretmen çakışması
                    if (course1.TeacherId == course2.TeacherId)
                    {
                        var teacherName = await GetTeacherNameAsync(course1.TeacherId);
                        conflicts.Add(new BatchConflictDto
                        {
                            ConflictType = "TeacherOverlap",
                            Severity = "Error",
                            Message = $"{teacherName} öğretmeninin {day1Name} günü {time1} ve {time2} saatlerinde çakışma var",
                            Course1TempId = course1.TempId,
                            Course1Name = course1.CourseName,
                            Course1Code = course1.CourseCode,
                            Session1TempId = session1.TempId,
                            Session1Day = day1Name,
                            Session1Time = time1,
                            Course2TempId = course2.TempId,
                            Course2Name = course2.CourseName,
                            Course2Code = course2.CourseCode,
                            Session2TempId = session2.TempId,
                            Session2Day = day1Name,
                            Session2Time = time2,
                            ResourceName = teacherName
                        });
                    }

                    // Aynı sınıf çakışması
                    if (session1.ClassroomId == session2.ClassroomId)
                    {
                        var classroomName = await GetClassroomNameAsync(session1.ClassroomId);
                        conflicts.Add(new BatchConflictDto
                        {
                            ConflictType = "ClassroomOverlap",
                            Severity = "Error",
                            Message = $"{classroomName} sınıfında {day1Name} günü {time1} ve {time2} saatlerinde çakışma var",
                            Course1TempId = course1.TempId,
                            Course1Name = course1.CourseName,
                            Course1Code = course1.CourseCode,
                            Session1TempId = session1.TempId,
                            Session1Day = day1Name,
                            Session1Time = time1,
                            Course2TempId = course2.TempId,
                            Course2Name = course2.CourseName,
                            Course2Code = course2.CourseCode,
                            Session2TempId = session2.TempId,
                            Session2Day = day1Name,
                            Session2Time = time2,
                            ResourceName = classroomName
                        });
                    }
                }
            }

            // 2. Mevcut DB kayıtları ile çakışma kontrolü
            // Hedef döneme atanmış derslerin oturum şablonlarını çek
            var existingTemplatesQuery = _context.SessionTemplates
                .Where(st => st.IsActive && st.Course.IsActive)
                .Include(st => st.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(st => st.Classroom)
                .Where(st => st.Course.CourseSemesters
                    .Any(cs => cs.SemesterId == request.TargetSemesterId && cs.IsActive));

            if (departmentId.HasValue)
            {
                existingTemplatesQuery = existingTemplatesQuery
                    .Where(st => st.Course.DepartmentId == departmentId.Value);
            }

            var existingTemplates = await existingTemplatesQuery.ToListAsync();

            // ExcludeTemplateIds: düzenlenen mevcut şablonların kendi kayıtlarıyla çakışmasını önler
            var excludeIds = request.ExcludeTemplateIds != null
                ? new HashSet<int>(request.ExcludeTemplateIds)
                : null;

            foreach (var (draftCourse, draftSession) in allSessions)
            {
                var draftStart = TimeSpan.Parse(draftSession.StartTime);
                var draftEnd = TimeSpan.Parse(draftSession.EndTime);
                var dayName = ScheduleHelper.GetDayOfWeekName(draftSession.DayOfWeek);
                var draftTime = $"{draftSession.StartTime}-{draftSession.EndTime}";

                foreach (var existing in existingTemplates)
                {
                    // Düzenlenen mevcut şablonları atla (self-conflict önleme)
                    if (excludeIds?.Contains(existing.Id) == true)
                        continue;

                    // Aynı gün mü?
                    if (existing.DayOfWeek != draftSession.DayOfWeek) continue;

                    // Zaman çakışması var mı?
                    if (draftStart >= existing.EndTime || existing.StartTime >= draftEnd) continue;

                    var existingTime = $"{existing.StartTime:hh\\:mm}-{existing.EndTime:hh\\:mm}";

                    // Öğretmen çakışması (DB kaydındaki öğretmen)
                    if (existing.Course.TeacherId == draftCourse.TeacherId)
                    {
                        var teacherName = $"{existing.Course.Teacher?.FirstName} {existing.Course.Teacher?.LastName}";
                        conflicts.Add(new BatchConflictDto
                        {
                            ConflictType = "TeacherOverlap",
                            Severity = "Error",
                            Message = $"{teacherName} öğretmeninin mevcut ders ({existing.Course.CourseCode}) ile {dayName} günü çakışması var",
                            Course1TempId = draftCourse.TempId,
                            Course1Name = draftCourse.CourseName,
                            Course1Code = draftCourse.CourseCode,
                            Session1TempId = draftSession.TempId,
                            Session1Day = dayName,
                            Session1Time = draftTime,
                            Course2TempId = null,
                            Course2Name = existing.Course.CourseName,
                            Course2Code = existing.Course.CourseCode,
                            Session2TempId = null,
                            Session2Day = dayName,
                            Session2Time = existingTime,
                            ResourceName = teacherName
                        });
                    }

                    // Sınıf çakışması
                    if (existing.ClassroomId == draftSession.ClassroomId)
                    {
                        var classroomName = existing.Classroom?.Name ?? "Bilinmiyor";
                        conflicts.Add(new BatchConflictDto
                        {
                            ConflictType = "ClassroomOverlap",
                            Severity = "Error",
                            Message = $"{classroomName} sınıfında mevcut ders ({existing.Course.CourseCode}) ile {dayName} günü çakışma var",
                            Course1TempId = draftCourse.TempId,
                            Course1Name = draftCourse.CourseName,
                            Course1Code = draftCourse.CourseCode,
                            Session1TempId = draftSession.TempId,
                            Session1Day = dayName,
                            Session1Time = draftTime,
                            Course2TempId = null,
                            Course2Name = existing.Course.CourseName,
                            Course2Code = existing.Course.CourseCode,
                            Session2TempId = null,
                            Session2Day = dayName,
                            Session2Time = existingTime,
                            ResourceName = classroomName
                        });
                    }
                }
            }

            var errorCount = conflicts.Count(c => c.Severity == "Error");
            var warningCount = conflicts.Count(c => c.Severity == "Warning");

            return new BatchValidationResultDto
            {
                IsValid = errorCount == 0,
                TotalCourses = request.Courses.Count,
                TotalSessions = allSessions.Count,
                ConflictCount = errorCount,
                WarningCount = warningCount,
                Conflicts = conflicts
            };
        }

        // =====================================================================
        // APPLY BATCH
        // =====================================================================

        public async Task<BatchApplyResultDto> ApplyBatchAsync(
            BatchValidationRequestDto request, int userId, int? departmentId)
        {
            // Önce doğrulama yap
            var validation = await ValidateBatchAsync(request, departmentId);
            if (!validation.IsValid)
            {
                return new BatchApplyResultDto
                {
                    Success = false,
                    ErrorMessage = $"{validation.ConflictCount} çakışma tespit edildi. Lütfen önce çakışmaları düzeltin.",
                    CoursesCreated = 0,
                    SessionsCreated = 0,
                    CourseSemesterAssignments = 0
                };
            }

            // Hedef dönem var mı kontrol et
            var semester = await _context.Semesters
                .FirstOrDefaultAsync(s => s.Id == request.TargetSemesterId && s.IsActive);

            if (semester == null)
            {
                return new BatchApplyResultDto
                {
                    Success = false,
                    ErrorMessage = "Hedef dönem bulunamadı veya aktif değil.",
                    CoursesCreated = 0,
                    SessionsCreated = 0,
                    CourseSemesterAssignments = 0
                };
            }

            // Saat aralığı doğrulaması (06:00–22:00)
            var minTime = new TimeSpan(6, 0, 0);
            var maxTime = new TimeSpan(22, 0, 0);
            foreach (var draftCourse in request.Courses)
            {
                foreach (var st in draftCourse.SessionTemplates)
                {
                    if (!TimeSpan.TryParse(st.StartTime, out var start) || !TimeSpan.TryParse(st.EndTime, out var end))
                        return new BatchApplyResultDto { Success = false, ErrorMessage = $"Geçersiz saat formatı: {st.StartTime} - {st.EndTime}" };
                    if (start >= end)
                        return new BatchApplyResultDto { Success = false, ErrorMessage = $"Başlangıç saati bitiş saatinden önce olmalıdır: {st.StartTime} - {st.EndTime}" };
                    if (start < minTime || end > maxTime)
                        return new BatchApplyResultDto { Success = false, ErrorMessage = $"Oturum saatleri 06:00-22:00 aralığında olmalıdır: {st.StartTime} - {st.EndTime}" };
                }
            }

            try
            {
                int coursesCreated = 0;
                int coursesUpdated = 0;
                int sessionsCreated = 0;
                int assignments = 0;

                foreach (var draftCourse in request.Courses)
                {
                    // Ders tipini oturum şablonlarından hesapla
                    var hasTheoretical = draftCourse.SessionTemplates.Any(s => s.SessionType == "Theoretical");
                    var hasPractical = draftCourse.SessionTemplates.Any(s => s.SessionType == "Practical");
                    var courseType = hasTheoretical && hasPractical ? "Both"
                        : hasPractical ? "Practical"
                        : "Theoretical";

                    if (draftCourse.OriginalCourseId.HasValue)
                    {
                        // ─── MEVCUT DERSİ GÜNCELLE ───────────────────────────
                        var existingCourse = await _context.Courses
                            .Include(c => c.SessionTemplates)
                            .FirstOrDefaultAsync(c => c.Id == draftCourse.OriginalCourseId.Value);

                        if (existingCourse == null)
                        {
                            _logger.LogWarning(
                                "Mevcut ders bulunamadı: {CourseId}, yeni ders olarak oluşturulacak",
                                draftCourse.OriginalCourseId.Value);
                            goto createNew;
                        }

                        // Soft-deleted dersi yeniden aktif et
                        if (!existingCourse.IsActive)
                            existingCourse.IsActive = true;

                        // Ders bilgilerini güncelle
                        existingCourse.TeacherId = draftCourse.TeacherId;
                        existingCourse.CourseType = courseType;
                        existingCourse.TheoreticalAbsenceLimit = draftCourse.TheoreticalAbsenceLimit;
                        existingCourse.PracticalAbsenceLimit = draftCourse.PracticalAbsenceLimit;
                        existingCourse.TheoreticalAbsenceLimitPercentage = draftCourse.TheoreticalAbsenceLimitPercentage;
                        existingCourse.PracticalAbsenceLimitPercentage = draftCourse.PracticalAbsenceLimitPercentage;

                        // Eski oturum şablonlarını deaktif et
                        foreach (var oldTemplate in existingCourse.SessionTemplates.Where(t => t.IsActive))
                        {
                            oldTemplate.IsActive = false;
                        }

                        // Yeni oturum şablonları oluştur
                        foreach (var draftTemplate in draftCourse.SessionTemplates)
                        {
                            var template = new SessionTemplate
                            {
                                CourseId = existingCourse.Id,
                                ClassroomId = draftTemplate.ClassroomId,
                                SessionType = draftTemplate.SessionType,
                                DayOfWeek = draftTemplate.DayOfWeek,
                                StartTime = TimeSpan.Parse(draftTemplate.StartTime),
                                EndTime = TimeSpan.Parse(draftTemplate.EndTime),
                                IsActive = true,
                                CreatedDate = DateTime.UtcNow,
                                CreatedBy = userId
                            };

                            _context.SessionTemplates.Add(template);
                            sessionsCreated++;
                        }

                        // Dönem ataması yoksa oluştur
                        var csExists = await _context.CourseSemesters
                            .AnyAsync(cs => cs.CourseId == existingCourse.Id && cs.SemesterId == request.TargetSemesterId);
                        if (!csExists)
                        {
                            _context.CourseSemesters.Add(new CourseSemester
                            {
                                CourseId = existingCourse.Id,
                                SemesterId = request.TargetSemesterId,
                                IsActive = true,
                                AssignedDate = DateTime.UtcNow
                            });
                        }

                        coursesUpdated++;
                        continue;
                    }

                    createNew:
                    // ─── YENİ DERS OLUŞTUR ───────────────────────────────
                    var course = new Course
                    {
                        CourseName = draftCourse.CourseName,
                        CourseCode = draftCourse.CourseCode,
                        TeacherId = draftCourse.TeacherId,
                        DepartmentId = departmentId,
                        CourseType = courseType,
                        TheoreticalAbsenceLimit = draftCourse.TheoreticalAbsenceLimit,
                        PracticalAbsenceLimit = draftCourse.PracticalAbsenceLimit,
                        TheoreticalAbsenceLimitPercentage = draftCourse.TheoreticalAbsenceLimitPercentage,
                        PracticalAbsenceLimitPercentage = draftCourse.PracticalAbsenceLimitPercentage,
                        IsActive = true,
                        CreatedDate = DateTime.UtcNow,
                        CreatedBy = userId
                    };

                    _context.Courses.Add(course);
                    coursesCreated++;

                    // Oturum şablonları oluştur
                    foreach (var draftTemplate in draftCourse.SessionTemplates)
                    {
                        var template = new SessionTemplate
                        {
                            Course = course,
                            ClassroomId = draftTemplate.ClassroomId,
                            SessionType = draftTemplate.SessionType,
                            DayOfWeek = draftTemplate.DayOfWeek,
                            StartTime = TimeSpan.Parse(draftTemplate.StartTime),
                            EndTime = TimeSpan.Parse(draftTemplate.EndTime),
                            IsActive = true,
                            CreatedDate = DateTime.UtcNow,
                            CreatedBy = userId
                        };

                        _context.SessionTemplates.Add(template);
                        sessionsCreated++;
                    }

                    // Dönem ataması oluştur
                    var courseSemester = new CourseSemester
                    {
                        Course = course,
                        SemesterId = request.TargetSemesterId,
                        IsActive = true,
                        AssignedDate = DateTime.UtcNow
                    };

                    _context.CourseSemesters.Add(courseSemester);
                    assignments++;
                }

                await _context.SaveChangesAsync();

                _logger.LogInformation(
                    "Toplu program uygulama başarılı: {CoursesCreated} yeni, {CoursesUpdated} güncellenen, {SessionsCreated} oturum, Dönem: {SemesterId}",
                    coursesCreated, coursesUpdated, sessionsCreated, request.TargetSemesterId);

                // Audit log
                await _auditLogService.LogAsync(
                    "SchedulePlanner.ApplyBatch",
                    userId,
                    $"Toplu program uygulandı: {coursesCreated} yeni ders, {coursesUpdated} güncellenen ders, {sessionsCreated} oturum, Dönem: {semester.Name}",
                    entityType: "Semester",
                    entityId: request.TargetSemesterId);

                return new BatchApplyResultDto
                {
                    Success = true,
                    CoursesCreated = coursesCreated,
                    CoursesUpdated = coursesUpdated,
                    SessionsCreated = sessionsCreated,
                    CourseSemesterAssignments = assignments
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Toplu program uygulama hatası");

                return new BatchApplyResultDto
                {
                    Success = false,
                    ErrorMessage = $"Kayıt sırasında hata oluştu: {ex.Message}",
                    CoursesCreated = 0,
                    SessionsCreated = 0,
                    CourseSemesterAssignments = 0
                };
            }
        }

        // =====================================================================
        // HELPER METHODS
        // =====================================================================

        private async Task<string> GetTeacherNameAsync(int teacherId)
        {
            var teacher = await _context.Users
                .Where(u => u.Id == teacherId)
                .Select(u => new { u.FirstName, u.LastName })
                .FirstOrDefaultAsync();

            return teacher != null ? $"{teacher.FirstName} {teacher.LastName}" : "Bilinmiyor";
        }

        private async Task<string> GetClassroomNameAsync(int classroomId)
        {
            var classroom = await _context.Classrooms
                .Where(c => c.Id == classroomId)
                .Select(c => new { c.Name, c.BuildingName })
                .FirstOrDefaultAsync();

            return classroom != null
                ? (string.IsNullOrEmpty(classroom.BuildingName) ? classroom.Name : $"{classroom.BuildingName} - {classroom.Name}")
                : "Bilinmiyor";
        }
    }
}
