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


        public async Task<SemesterCourseTemplatesDto> GetSemesterCourseTemplatesAsync(
            int semesterId, int? departmentId)
        {
            var semester = await _context.Semesters
                .FirstOrDefaultAsync(s => s.Id == semesterId);

            if (semester == null)
                throw new KeyNotFoundException($"DÃ¶nem bulunamadÄ±: {semesterId}");

            var query = _context.Courses
                .Where(c => c.SemesterId == semesterId && c.IsActive)
                .Include(c => c.Teacher)
                .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                    .ThenInclude(st => st.Classroom)
                .AsQueryable();

            if (departmentId.HasValue)
            {
                query = query.Where(c => c.DepartmentId == departmentId.Value);
            }

            var courseList = await query.ToListAsync();

            var courses = courseList.Select(c => new CourseTemplateDto
            {
                OriginalCourseId = c.Id,
                CourseName = c.CourseName,
                CourseCode = c.CourseCode,
                TeacherId = c.TeacherId,
                TeacherName = c.Teacher != null
                    ? $"{c.Teacher.FirstName} {c.Teacher.LastName}"
                    : "Bilinmiyor",
                CourseType = c.CourseType ?? "Theoretical",
                TheoreticalAbsenceLimit = c.TheoreticalAbsenceLimit,
                PracticalAbsenceLimit = c.PracticalAbsenceLimit,
                TheoreticalAbsenceLimitPercentage = c.TheoreticalAbsenceLimitPercentage,
                PracticalAbsenceLimitPercentage = c.PracticalAbsenceLimitPercentage,
                SessionTemplates = c.SessionTemplates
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


        public async Task<BatchValidationResultDto> ValidateBatchAsync(
            BatchValidationRequestDto request, int? departmentId)
        {
            var conflicts = new List<BatchConflictDto>();
            var allSessions = new List<(DraftCourseDto Course, DraftSessionTemplateDto Session)>();

            foreach (var course in request.Courses)
            {
                foreach (var session in course.SessionTemplates)
                {
                    allSessions.Add((course, session));
                }
            }

            for (int i = 0; i < allSessions.Count; i++)
            {
                for (int j = i + 1; j < allSessions.Count; j++)
                {
                    var (course1, session1) = allSessions[i];
                    var (course2, session2) = allSessions[j];

                    if (session1.DayOfWeek != session2.DayOfWeek) continue;

                    var start1 = TimeSpan.Parse(session1.StartTime);
                    var end1 = TimeSpan.Parse(session1.EndTime);
                    var start2 = TimeSpan.Parse(session2.StartTime);
                    var end2 = TimeSpan.Parse(session2.EndTime);

                    if (start1 >= end2 || start2 >= end1) continue;

                    var day1Name = ScheduleHelper.GetDayOfWeekName(session1.DayOfWeek);
                    var time1 = $"{session1.StartTime}-{session1.EndTime}";
                    var time2 = $"{session2.StartTime}-{session2.EndTime}";

                    if (course1.TeacherId == course2.TeacherId)
                    {
                        var teacherName = await GetTeacherNameAsync(course1.TeacherId);
                        conflicts.Add(new BatchConflictDto
                        {
                            ConflictType = "TeacherOverlap",
                            Severity = "Error",
                            Message = $"{teacherName} Ã¶ÄŸretmeninin {day1Name} gÃ¼nÃ¼ {time1} ve {time2} saatlerinde Ã§akÄ±ÅŸma var",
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

                    if (session1.ClassroomId == session2.ClassroomId)
                    {
                        var classroomName = await GetClassroomNameAsync(session1.ClassroomId);
                        conflicts.Add(new BatchConflictDto
                        {
                            ConflictType = "ClassroomOverlap",
                            Severity = "Error",
                            Message = $"{classroomName} sÄ±nÄ±fÄ±nda {day1Name} gÃ¼nÃ¼ {time1} ve {time2} saatlerinde Ã§akÄ±ÅŸma var",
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

            var existingTemplatesQuery = _context.SessionTemplates
                .Where(st => st.IsActive && st.Course.IsActive
                          && st.Course.SemesterId == request.TargetSemesterId)
                .Include(st => st.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(st => st.Classroom);

            IQueryable<SessionTemplate> filteredTemplates = existingTemplatesQuery;
            if (departmentId.HasValue)
            {
                filteredTemplates = filteredTemplates
                    .Where(st => st.Course.DepartmentId == departmentId.Value);
            }

            var existingTemplates = await filteredTemplates.ToListAsync();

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
                    if (excludeIds?.Contains(existing.Id) == true)
                        continue;

                    if (existing.DayOfWeek != draftSession.DayOfWeek) continue;

                    if (draftStart >= existing.EndTime || existing.StartTime >= draftEnd) continue;

                    var existingTime = $"{existing.StartTime:hh\\:mm}-{existing.EndTime:hh\\:mm}";

                    if (existing.Course.TeacherId == draftCourse.TeacherId)
                    {
                        var teacherName = $"{existing.Course.Teacher?.FirstName} {existing.Course.Teacher?.LastName}";
                        conflicts.Add(new BatchConflictDto
                        {
                            ConflictType = "TeacherOverlap",
                            Severity = "Error",
                            Message = $"{teacherName} Ã¶ÄŸretmeninin mevcut ders ({existing.Course.CourseCode}) ile {dayName} gÃ¼nÃ¼ Ã§akÄ±ÅŸmasÄ± var",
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

                    if (existing.ClassroomId == draftSession.ClassroomId)
                    {
                        var classroomName = existing.Classroom?.Name ?? "Bilinmiyor";
                        conflicts.Add(new BatchConflictDto
                        {
                            ConflictType = "ClassroomOverlap",
                            Severity = "Error",
                            Message = $"{classroomName} sÄ±nÄ±fÄ±nda mevcut ders ({existing.Course.CourseCode}) ile {dayName} gÃ¼nÃ¼ Ã§akÄ±ÅŸma var",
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


        public async Task<BatchApplyResultDto> ApplyBatchAsync(
            BatchValidationRequestDto request, int userId, int? departmentId)
        {
            var validation = await ValidateBatchAsync(request, departmentId);
            if (!validation.IsValid)
            {
                return new BatchApplyResultDto
                {
                    Success = false,
                    ErrorMessage = $"{validation.ConflictCount} Ã§akÄ±ÅŸma tespit edildi. LÃ¼tfen Ã¶nce Ã§akÄ±ÅŸmalarÄ± dÃ¼zeltin.",
                    CoursesCreated = 0,
                    SessionsCreated = 0,
                    CoursesPlacedInSemester = 0
                };
            }

            var semester = await _context.Semesters
                .FirstOrDefaultAsync(s => s.Id == request.TargetSemesterId && s.IsActive);

            if (semester == null)
            {
                return new BatchApplyResultDto
                {
                    Success = false,
                    ErrorMessage = "Hedef dÃ¶nem bulunamadÄ± veya aktif deÄŸil.",
                    CoursesCreated = 0,
                    SessionsCreated = 0,
                    CoursesPlacedInSemester = 0
                };
            }

            var minTime = new TimeSpan(6, 0, 0);
            var maxTime = new TimeSpan(22, 0, 0);
            foreach (var draftCourse in request.Courses)
            {
                foreach (var st in draftCourse.SessionTemplates)
                {
                    if (!TimeSpan.TryParse(st.StartTime, out var start) || !TimeSpan.TryParse(st.EndTime, out var end))
                        return new BatchApplyResultDto { Success = false, ErrorMessage = $"GeÃ§ersiz saat formatÄ±: {st.StartTime} - {st.EndTime}" };
                    if (start >= end)
                        return new BatchApplyResultDto { Success = false, ErrorMessage = $"BaÅŸlangÄ±Ã§ saati bitiÅŸ saatinden Ã¶nce olmalÄ±dÄ±r: {st.StartTime} - {st.EndTime}" };
                    if (start < minTime || end > maxTime)
                        return new BatchApplyResultDto { Success = false, ErrorMessage = $"Oturum saatleri 06:00-22:00 aralÄ±ÄŸÄ±nda olmalÄ±dÄ±r: {st.StartTime} - {st.EndTime}" };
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
                    var hasTheoretical = draftCourse.SessionTemplates.Any(s => s.SessionType == "Theoretical");
                    var hasPractical = draftCourse.SessionTemplates.Any(s => s.SessionType == "Practical");
                    var courseType = hasTheoretical && hasPractical ? "Both"
                        : hasPractical ? "Practical"
                        : "Theoretical";

                    if (draftCourse.OriginalCourseId.HasValue)
                    {
                        var existingCourse = await _context.Courses
                            .Include(c => c.SessionTemplates)
                            .FirstOrDefaultAsync(c => c.Id == draftCourse.OriginalCourseId.Value
                                                   && c.SemesterId == request.TargetSemesterId);

                        if (existingCourse == null)
                        {
                            _logger.LogWarning(
                                "Mevcut ders bulunamadÄ± veya baÅŸka dÃ¶neme ait: {CourseId}, yeni ders olarak oluÅŸturulacak",
                                draftCourse.OriginalCourseId.Value);
                            goto createNew;
                        }

                        if (!existingCourse.IsActive)
                            existingCourse.IsActive = true;

                        existingCourse.TeacherId = draftCourse.TeacherId;
                        existingCourse.CourseType = courseType;
                        existingCourse.TheoreticalAbsenceLimit = draftCourse.TheoreticalAbsenceLimit;
                        existingCourse.PracticalAbsenceLimit = draftCourse.PracticalAbsenceLimit;
                        existingCourse.TheoreticalAbsenceLimitPercentage = draftCourse.TheoreticalAbsenceLimitPercentage;
                        existingCourse.PracticalAbsenceLimitPercentage = draftCourse.PracticalAbsenceLimitPercentage;

                        foreach (var oldTemplate in existingCourse.SessionTemplates.Where(t => t.IsActive))
                        {
                            oldTemplate.IsActive = false;
                        }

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
                                CreatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                                CreatedBy = userId
                            };

                            _context.SessionTemplates.Add(template);
                            sessionsCreated++;
                        }

                        coursesUpdated++;
                        continue;
                    }

                    createNew:
                    var course = new Course
                    {
                        CourseName = draftCourse.CourseName,
                        CourseCode = draftCourse.CourseCode,
                        TeacherId = draftCourse.TeacherId,
                        DepartmentId = departmentId,
                        SemesterId = request.TargetSemesterId,
                        CourseType = courseType,
                        TheoreticalAbsenceLimit = draftCourse.TheoreticalAbsenceLimit,
                        PracticalAbsenceLimit = draftCourse.PracticalAbsenceLimit,
                        TheoreticalAbsenceLimitPercentage = draftCourse.TheoreticalAbsenceLimitPercentage,
                        PracticalAbsenceLimitPercentage = draftCourse.PracticalAbsenceLimitPercentage,
                        IsActive = true,
                        CreatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                        CreatedBy = userId
                    };

                    _context.Courses.Add(course);
                    coursesCreated++;
                    assignments++;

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
                            CreatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                            CreatedBy = userId
                        };

                        _context.SessionTemplates.Add(template);
                        sessionsCreated++;
                    }
                }

                await _context.SaveChangesAsync();

                _logger.LogInformation(
                    "Toplu program uygulama baÅŸarÄ±lÄ±: {CoursesCreated} yeni, {CoursesUpdated} gÃ¼ncellenen, {SessionsCreated} oturum, DÃ¶nem: {SemesterId}",
                    coursesCreated, coursesUpdated, sessionsCreated, request.TargetSemesterId);

                await _auditLogService.LogAsync(
                    "SchedulePlanner.ApplyBatch",
                    userId,
                    $"Toplu program uygulandÄ±: {coursesCreated} yeni ders, {coursesUpdated} gÃ¼ncellenen ders, {sessionsCreated} oturum, DÃ¶nem: {semester.Name}",
                    entityType: "Semester",
                    entityId: request.TargetSemesterId);

                return new BatchApplyResultDto
                {
                    Success = true,
                    CoursesCreated = coursesCreated,
                    CoursesUpdated = coursesUpdated,
                    SessionsCreated = sessionsCreated,
                    CoursesPlacedInSemester = assignments
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Toplu program uygulama hatasÄ±");

                return new BatchApplyResultDto
                {
                    Success = false,
                    ErrorMessage = $"KayÄ±t sÄ±rasÄ±nda hata oluÅŸtu: {ex.Message}",
                    CoursesCreated = 0,
                    SessionsCreated = 0,
                    CoursesPlacedInSemester = 0
                };
            }
        }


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
