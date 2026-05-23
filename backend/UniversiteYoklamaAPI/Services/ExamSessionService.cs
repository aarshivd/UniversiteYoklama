using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class ExamSessionService : IExamSessionService
    {
        private readonly ApplicationDbContext _context;
        private readonly ISystemTimeService _timeService;
        private readonly IAuditLogService _auditLogService;
        private readonly IScheduleConflictService _conflictService;
        private readonly INotificationService _notificationService;
        private readonly ILogger<ExamSessionService> _logger;

        public ExamSessionService(
            ApplicationDbContext context,
            ISystemTimeService timeService,
            IAuditLogService auditLogService,
            IScheduleConflictService conflictService,
            INotificationService notificationService,
            ILogger<ExamSessionService> logger)
        {
            _context = context;
            _timeService = timeService;
            _auditLogService = auditLogService;
            _conflictService = conflictService;
            _notificationService = notificationService;
            _logger = logger;
        }

        private async Task NotifyExamToStudentsAsync(
            int courseId,
            string courseCode,
            string courseName,
            string examTypeName,
            DateTime startDateTime,
            string classroomName,
            string eventType,
            string messageKey)
        {
            try
            {
                var studentIds = await _context.StudentCourses
                    .Where(sc => sc.CourseId == courseId && sc.IsActive)
                    .Select(sc => sc.StudentId)
                    .ToListAsync();

                if (studentIds.Count == 0) return;

                var date = startDateTime.ToString("dd.MM.yyyy");
                var time = startDateTime.ToString("HH:mm");

                var title = eventType switch
                {
                    "ExamCancelled" => $"Sınav iptal: {courseCode}",
                    "ExamUpdated" => $"Sınav güncellendi: {courseCode}",
                    _ => $"Yeni sınav: {courseCode}",
                };
                var message = $"{courseCode} {examTypeName} sınavı {date} {time} ({classroomName})";

                await _notificationService.CreateBulkAsync(
                    studentIds,
                    NotificationCategory.Exam,
                    eventType,
                    title,
                    message,
                    messageKey,
                    new { courseCode, examType = examTypeName, date, time, classroom = classroomName },
                    "/student/exams");
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Exam notification dispatch failed for course {CourseId}", courseId);
            }
        }


        public async Task<List<ExamSessionDto>> GetExamSessionsAsync(
            int semesterId, string? examType, int? departmentId)
        {
            var query = _context.ExamSessions
                .Where(e => e.SemesterId == semesterId && e.IsActive)
                .Include(e => e.Course)
                .Include(e => e.Classroom)
                .Include(e => e.Teacher)
                .AsQueryable();

            if (!string.IsNullOrEmpty(examType))
            {
                query = query.Where(e => e.ExamType == examType);
            }

            if (departmentId.HasValue)
            {
                query = query.Where(e => e.Course!.DepartmentId == departmentId.Value);
            }

            var exams = await query
                .OrderBy(e => e.StartDateTime)
                .ToListAsync();

            return exams.Select(MapToDto).ToList();
        }


        public async Task<List<ExamSessionDto>> GetExamSessionsForStudentAsync(
            int studentId, int semesterId, string? examType)
        {
            var enrolledCourseIds = await _context.StudentCourses
                .Where(sc => sc.StudentId == studentId && sc.IsActive)
                .Select(sc => sc.CourseId)
                .ToListAsync();

            if (enrolledCourseIds.Count == 0)
                return new List<ExamSessionDto>();

            var query = _context.ExamSessions
                .Where(e => e.SemesterId == semesterId
                            && e.IsActive
                            && enrolledCourseIds.Contains(e.CourseId))
                .Include(e => e.Course)
                .Include(e => e.Classroom)
                .Include(e => e.Teacher)
                .AsQueryable();

            if (!string.IsNullOrEmpty(examType))
                query = query.Where(e => e.ExamType == examType);

            var exams = await query
                .OrderBy(e => e.StartDateTime)
                .ToListAsync();

            return exams.Select(MapToDto).ToList();
        }


        public async Task<ExamSessionDto?> GetExamSessionByIdAsync(int id)
        {
            var exam = await _context.ExamSessions
                .Include(e => e.Course)
                .Include(e => e.Classroom)
                .Include(e => e.Teacher)
                .FirstOrDefaultAsync(e => e.Id == id && e.IsActive);

            return exam == null ? null : MapToDto(exam);
        }


        public async Task<ExamSessionDto> CreateExamSessionAsync(
            CreateExamSessionDto dto, int createdBy)
        {
            var semester = await _context.Semesters
                .FirstOrDefaultAsync(s => s.Id == dto.SemesterId && s.IsActive);

            if (semester == null)
                throw new KeyNotFoundException($"Dönem bulunamadı: {dto.SemesterId}");

            ValidateExamDateRange(semester, dto.ExamType, dto.StartDateTime, dto.EndDateTime);

            var duplicate = await _context.ExamSessions
                .AnyAsync(e => e.CourseId == dto.CourseId
                    && e.SemesterId == dto.SemesterId
                    && e.ExamType == dto.ExamType
                    && e.IsActive);

            if (duplicate)
                throw new InvalidOperationException(
                    $"Bu ders için {dto.ExamType} sınavı zaten mevcut.");

            var exam = new ExamSession
            {
                CourseId = dto.CourseId,
                ClassroomId = dto.ClassroomId,
                SemesterId = dto.SemesterId,
                TeacherId = dto.TeacherId,
                ExamType = dto.ExamType,
                StartDateTime = dto.StartDateTime,
                EndDateTime = dto.EndDateTime,
                Notes = dto.Notes,
                IsActive = true,
                CreatedDate = DateTime.UtcNow,
                CreatedBy = createdBy
            };

            _context.ExamSessions.Add(exam);
            await _context.SaveChangesAsync();

            await _context.Entry(exam).Reference(e => e.Course).LoadAsync();
            await _context.Entry(exam).Reference(e => e.Classroom).LoadAsync();
            await _context.Entry(exam).Reference(e => e.Teacher).LoadAsync();

            await _auditLogService.LogAsync(
                "ExamSession.Create",
                createdBy,
                $"Sınav oturumu oluşturuldu: {exam.Course?.CourseName} - {exam.ExamTypeName}",
                entityType: "ExamSession",
                entityId: exam.Id);

            await NotifyExamToStudentsAsync(
                exam.CourseId,
                exam.Course?.CourseCode ?? "",
                exam.Course?.CourseName ?? "",
                exam.ExamTypeName,
                exam.StartDateTime,
                exam.Classroom?.Name ?? "",
                "ExamScheduled",
                "notifications.body.examScheduled");

            return MapToDto(exam);
        }


        public async Task<ExamSessionDto> UpdateExamSessionAsync(
            int id, UpdateExamSessionDto dto)
        {
            var exam = await _context.ExamSessions
                .Include(e => e.Course)
                .Include(e => e.Classroom)
                .Include(e => e.Semester)
                .Include(e => e.Teacher)
                .FirstOrDefaultAsync(e => e.Id == id && e.IsActive);

            if (exam == null)
                throw new KeyNotFoundException($"Sınav oturumu bulunamadı: {id}");

            ValidateExamDateRange(exam.Semester!, exam.ExamType, dto.StartDateTime, dto.EndDateTime);

            exam.ClassroomId = dto.ClassroomId;
            exam.TeacherId = dto.TeacherId;
            exam.StartDateTime = dto.StartDateTime;
            exam.EndDateTime = dto.EndDateTime;
            exam.Notes = dto.Notes;

            await _context.SaveChangesAsync();

            await _context.Entry(exam).Reference(e => e.Classroom).LoadAsync();
            await _context.Entry(exam).Reference(e => e.Teacher).LoadAsync();

            await _auditLogService.LogAsync(
                "ExamSession.Update",
                exam.CreatedBy,
                $"Sınav oturumu güncellendi: {exam.Course?.CourseName} - {exam.ExamTypeName}",
                entityType: "ExamSession",
                entityId: exam.Id);

            await NotifyExamToStudentsAsync(
                exam.CourseId,
                exam.Course?.CourseCode ?? "",
                exam.Course?.CourseName ?? "",
                exam.ExamTypeName,
                exam.StartDateTime,
                exam.Classroom?.Name ?? "",
                "ExamUpdated",
                "notifications.body.examUpdated");

            return MapToDto(exam);
        }


        public async Task DeleteExamSessionAsync(int id)
        {
            var exam = await _context.ExamSessions
                .Include(e => e.Course)
                .FirstOrDefaultAsync(e => e.Id == id && e.IsActive);

            if (exam == null)
                throw new KeyNotFoundException($"Sınav oturumu bulunamadı: {id}");

            var hasActiveAttendance = await _context.AttendanceSessions
                .AnyAsync(ats => ats.ExamSessionId == id && ats.IsActive);

            if (hasActiveAttendance)
                throw new InvalidOperationException(
                    "Bu sınava bağlı aktif yoklama oturumu mevcut. Önce yoklama oturumunu sonlandırın veya silin.");

            exam.IsActive = false;
            await _context.SaveChangesAsync();

            await _auditLogService.LogAsync(
                "ExamSession.Delete",
                exam.CreatedBy,
                $"Sınav oturumu silindi: {exam.Course?.CourseName} - {exam.ExamTypeName}",
                entityType: "ExamSession",
                entityId: exam.Id);

            await NotifyExamToStudentsAsync(
                exam.CourseId,
                exam.Course?.CourseCode ?? "",
                exam.Course?.CourseName ?? "",
                exam.ExamTypeName,
                exam.StartDateTime,
                exam.Classroom?.Name ?? "",
                "ExamCancelled",
                "notifications.body.examCancelled");
        }


        public async Task<ConflictCheckResult> CheckExamConflictAsync(
            int? teacherId, int classroomId,
            DateTime startDateTime, DateTime endDateTime, int? excludeId)
        {
            var result = new ConflictCheckResult
            {
                HasConflict = false,
                ConflictMessages = new List<string>(),
                ConflictDetails = new List<ConflictDetailDto>()
            };

            var overlappingExams = await _context.ExamSessions
                .Where(e => e.IsActive
                    && e.Id != (excludeId ?? 0)
                    && e.StartDateTime < endDateTime
                    && e.EndDateTime > startDateTime)
                .Include(e => e.Course)
                .Include(e => e.Classroom)
                .Include(e => e.Teacher)
                .ToListAsync();

            foreach (var exam in overlappingExams.Where(e => e.ClassroomId == classroomId))
            {
                var message = $"{exam.Classroom?.Name} dersliği {exam.StartDateTime:dd.MM.yyyy HH:mm}-{exam.EndDateTime:HH:mm} arasında " +
                              $"{exam.Course?.CourseName} ({exam.ExamTypeName}) sınavı ile çakışıyor";
                result.HasConflict = true;
                result.ConflictMessages.Add(message);
                result.ConflictDetails.Add(new ConflictDetailDto
                {
                    ConflictType = "Classroom",
                    ConflictingCourseId = exam.CourseId,
                    ConflictingCourseName = exam.Course?.CourseName ?? "",
                    ConflictingTime = $"{exam.StartDateTime:HH:mm}-{exam.EndDateTime:HH:mm}",
                    Message = message
                });
            }

            if (teacherId.HasValue)
            {
                foreach (var exam in overlappingExams.Where(e => e.TeacherId == teacherId.Value))
                {
                    var teacherName = exam.Teacher?.FirstName + " " + exam.Teacher?.LastName;
                    var message = $"{teacherName} öğretmeni {exam.StartDateTime:dd.MM.yyyy HH:mm}-{exam.EndDateTime:HH:mm} arasında " +
                                  $"{exam.Course?.CourseName} ({exam.ExamTypeName}) sınavı ile çakışıyor";
                    result.HasConflict = true;
                    result.ConflictMessages.Add(message);
                    result.ConflictDetails.Add(new ConflictDetailDto
                    {
                        ConflictType = "Teacher",
                        ConflictingCourseId = exam.CourseId,
                        ConflictingCourseName = exam.Course?.CourseName ?? "",
                        ConflictingTime = $"{exam.StartDateTime:HH:mm}-{exam.EndDateTime:HH:mm}",
                        Message = message
                    });
                }
            }

            if (teacherId.HasValue)
            {
                var teacherSessionConflict = await _conflictService
                    .CheckSingleSessionTeacherConflictAsync(teacherId.Value, startDateTime, endDateTime);

                if (teacherSessionConflict.HasConflict)
                {
                    result.HasConflict = true;
                    result.ConflictMessages.Add(teacherSessionConflict.Message);
                    result.ConflictDetails.Add(new ConflictDetailDto
                    {
                        ConflictType = "TeacherSession",
                        ConflictingCourseId = 0,
                        ConflictingCourseName = "",
                        ConflictingTime = $"{startDateTime:HH:mm}-{endDateTime:HH:mm}",
                        Message = teacherSessionConflict.Message
                    });
                }
            }

            var classroomSessionConflict = await _conflictService
                .CheckSingleSessionClassroomConflictAsync(classroomId, startDateTime, endDateTime);

            if (classroomSessionConflict.HasConflict)
            {
                result.HasConflict = true;
                result.ConflictMessages.Add(classroomSessionConflict.Message);
                result.ConflictDetails.Add(new ConflictDetailDto
                {
                    ConflictType = "ClassroomSession",
                    ConflictingCourseId = 0,
                    ConflictingCourseName = "",
                    ConflictingTime = $"{startDateTime:HH:mm}-{endDateTime:HH:mm}",
                    Message = classroomSessionConflict.Message
                });
            }

            return result;
        }


        public async Task AutoCreateExamsForSemesterAsync(int semesterId, int createdBy)
        {
            var semester = await _context.Semesters
                .FirstOrDefaultAsync(s => s.Id == semesterId && s.IsActive);

            if (semester == null)
                throw new KeyNotFoundException($"Dönem bulunamadı: {semesterId}");

            var coursesInSemester = await _context.Courses
                .Where(c => c.SemesterId == semesterId && c.IsActive)
                .ToListAsync();

            var existingExams = await _context.ExamSessions
                .Where(e => e.SemesterId == semesterId && e.IsActive)
                .Select(e => new { e.CourseId, e.ExamType })
                .ToListAsync();

            var existingSet = existingExams
                .Select(e => $"{e.CourseId}_{e.ExamType}")
                .ToHashSet();

            var defaultClassroom = await _context.Classrooms
                .Where(c => c.IsActive)
                .OrderBy(c => c.Id)
                .FirstOrDefaultAsync();

            if (defaultClassroom == null)
            {
                _logger.LogWarning("Otomatik sınav oluşturma: Aktif derslik bulunamadı");
                throw new InvalidOperationException("Aktif derslik bulunamadı. Lütfen önce derslik oluşturun.");
            }

            var examTypes = new List<(string Type, DateTime? Start, DateTime? End)>
            {
                ("Midterm", semester.MidtermStartDate, semester.MidtermEndDate),
                ("Final", semester.FinalStartDate, semester.FinalEndDate),
                ("Makeup", semester.MakeupStartDate, semester.MakeupEndDate)
            };

            int created = 0;
            int skipped = 0;
            int failed = 0;

            foreach (var c in coursesInSemester)
            {
                foreach (var (examType, startDate, endDate) in examTypes)
                {
                    if (!startDate.HasValue || !endDate.HasValue)
                    {
                        skipped++;
                        continue;
                    }

                    if (existingSet.Contains($"{c.Id}_{examType}"))
                    {
                        skipped++;
                        continue;
                    }

                    try
                    {
                        var examStart = startDate.Value.Date.AddHours(9);
                        var examEnd = startDate.Value.Date.AddHours(11);

                        var exam = new ExamSession
                        {
                            CourseId = c.Id,
                            ClassroomId = defaultClassroom.Id,
                            SemesterId = semesterId,
                            TeacherId = c.TeacherId,
                            ExamType = examType,
                            StartDateTime = examStart,
                            EndDateTime = examEnd,
                            Notes = "Otomatik oluşturuldu - güncellenmeli",
                            IsActive = true,
                            CreatedDate = DateTime.UtcNow,
                            CreatedBy = createdBy
                        };

                        _context.ExamSessions.Add(exam);
                        await _context.SaveChangesAsync();

                        try
                        {
                            await _auditLogService.LogAsync(
                                "ExamSession.AutoCreate",
                                createdBy,
                                $"Otomatik sınav oluşturuldu: {c.CourseName} - {examType}",
                                entityType: "ExamSession",
                                entityId: exam.Id);
                        }
                        catch (Exception auditEx)
                        {
                            _logger.LogWarning(auditEx,
                                "AutoCreate audit log failed for exam {ExamId}", exam.Id);
                        }

                        created++;
                    }
                    catch (Exception ex)
                    {
                        _logger.LogWarning(ex,
                            "AutoCreate exam failed for course {CourseId} type {ExamType}",
                            c.Id, examType);
                        failed++;
                    }
                }
            }

            try
            {
                await _auditLogService.LogAsync(
                    "ExamSession.AutoCreate",
                    createdBy,
                    $"Otomatik sınav özeti — Dönem: {semester.Name}, Oluşturulan: {created}, Atlanan: {skipped}, Hata: {failed}",
                    entityType: "Semester",
                    entityId: semesterId);
            }
            catch (Exception auditEx)
            {
                _logger.LogWarning(auditEx, "AutoCreate summary audit log failed for semester {SemesterId}", semesterId);
            }

            _logger.LogInformation(
                "Otomatik sınav oluşturma tamamlandı: {Created} yeni, {Skipped} atlanan, {Failed} hata, Dönem: {SemesterId}",
                created, skipped, failed, semesterId);
        }


        public async Task<List<CourseExamStatusDto>> GetCourseExamStatusesAsync(
            int semesterId, int? departmentId)
        {
            var query = _context.Courses
                .Where(c => c.SemesterId == semesterId && c.IsActive)
                .Include(c => c.Teacher)
                .AsQueryable();

            if (departmentId.HasValue)
            {
                query = query.Where(c => c.DepartmentId == departmentId.Value);
            }

            var coursesInSemester = await query.ToListAsync();

            var courseIds = coursesInSemester.Select(c => c.Id).ToList();
            var exams = await _context.ExamSessions
                .Where(e => e.SemesterId == semesterId
                    && e.IsActive
                    && courseIds.Contains(e.CourseId))
                .Include(e => e.Classroom)
                .Include(e => e.Teacher)
                .Include(e => e.Course)
                .ToListAsync();

            var examLookup = exams
                .GroupBy(e => e.CourseId)
                .ToDictionary(g => g.Key, g => g.ToList());

            var result = new List<CourseExamStatusDto>();

            foreach (var c in coursesInSemester)
            {
                var courseExams = examLookup.GetValueOrDefault(c.Id, new List<ExamSession>());

                result.Add(new CourseExamStatusDto
                {
                    CourseId = c.Id,
                    CourseName = c.CourseName,
                    CourseCode = c.CourseCode,
                    TeacherName = c.Teacher != null
                        ? $"{c.Teacher.FirstName} {c.Teacher.LastName}"
                        : null,
                    MidtermExam = courseExams.FirstOrDefault(e => e.ExamType == "Midterm") is { } midterm
                        ? MapToDto(midterm) : null,
                    FinalExam = courseExams.FirstOrDefault(e => e.ExamType == "Final") is { } final_
                        ? MapToDto(final_) : null,
                    MakeupExam = courseExams.FirstOrDefault(e => e.ExamType == "Makeup") is { } makeup
                        ? MapToDto(makeup) : null
                });
            }

            return result.OrderBy(c => c.CourseCode).ToList();
        }


        public async Task<ExamBatchValidationResultDto> ValidateExamBatchAsync(
            ExamBatchValidationRequestDto request, int? departmentId)
        {
            var conflicts = new List<ExamBatchConflictDto>();

            var semester = await _context.Semesters
                .FirstOrDefaultAsync(s => s.Id == request.SemesterId && s.IsActive);

            if (semester == null)
                throw new KeyNotFoundException($"Dönem bulunamadı: {request.SemesterId}");

            for (int i = 0; i < request.Exams.Count; i++)
            {
                for (int j = i + 1; j < request.Exams.Count; j++)
                {
                    var exam1 = request.Exams[i];
                    var exam2 = request.Exams[j];

                    if (exam1.StartDateTime >= exam2.EndDateTime || exam2.StartDateTime >= exam1.EndDateTime)
                        continue;

                    var course1Name = await GetCourseNameAsync(exam1.CourseId);
                    var course2Name = await GetCourseNameAsync(exam2.CourseId);

                    if (exam1.TeacherId.HasValue && exam2.TeacherId.HasValue
                        && exam1.TeacherId.Value == exam2.TeacherId.Value)
                    {
                        var teacherName = await GetTeacherNameAsync(exam1.TeacherId.Value);
                        conflicts.Add(new ExamBatchConflictDto
                        {
                            ConflictType = "TeacherOverlap",
                            Severity = "Error",
                            Message = $"{teacherName} öğretmeninin {exam1.StartDateTime:dd.MM.yyyy HH:mm} ve {exam2.StartDateTime:dd.MM.yyyy HH:mm} saatlerinde sınav çakışması var",
                            Exam1TempId = exam1.TempId,
                            Exam1CourseName = course1Name,
                            Exam2TempId = exam2.TempId,
                            Exam2CourseName = course2Name,
                            ResourceName = teacherName
                        });
                    }

                    if (exam1.ClassroomId == exam2.ClassroomId)
                    {
                        var classroomName = await GetClassroomNameAsync(exam1.ClassroomId);
                        conflicts.Add(new ExamBatchConflictDto
                        {
                            ConflictType = "ClassroomOverlap",
                            Severity = "Error",
                            Message = $"{classroomName} dersliğinde {exam1.StartDateTime:dd.MM.yyyy HH:mm} ve {exam2.StartDateTime:dd.MM.yyyy HH:mm} saatlerinde sınav çakışması var",
                            Exam1TempId = exam1.TempId,
                            Exam1CourseName = course1Name,
                            Exam2TempId = exam2.TempId,
                            Exam2CourseName = course2Name,
                            ResourceName = classroomName
                        });
                    }
                }

                var draftExam = request.Exams[i];
                try
                {
                    ValidateExamDateRange(semester, request.ExamType, draftExam.StartDateTime, draftExam.EndDateTime);
                }
                catch (InvalidOperationException ex)
                {
                    var courseName = await GetCourseNameAsync(draftExam.CourseId);
                    conflicts.Add(new ExamBatchConflictDto
                    {
                        ConflictType = "DateRange",
                        Severity = "Error",
                        Message = $"{courseName}: {ex.Message}",
                        Exam1TempId = draftExam.TempId,
                        Exam1CourseName = courseName,
                        ResourceName = request.ExamType
                    });
                }
            }

            var excludeIds = request.ExcludeExamIds ?? new List<int>();

            var existingExams = await _context.ExamSessions
                .Where(e => e.IsActive
                    && e.SemesterId == request.SemesterId
                    && !excludeIds.Contains(e.Id))
                .Include(e => e.Course)
                .Include(e => e.Classroom)
                .Include(e => e.Teacher)
                .ToListAsync();

            foreach (var draft in request.Exams)
            {
                var duplicateExam = existingExams.FirstOrDefault(e =>
                    e.CourseId == draft.CourseId &&
                    e.ExamType == request.ExamType &&
                    (!draft.OriginalExamId.HasValue || e.Id != draft.OriginalExamId.Value));

                if (duplicateExam != null)
                {
                    var draftCourseName = await GetCourseNameAsync(draft.CourseId);
                    var examTypeName = request.ExamType switch
                    {
                        "Midterm" => "Vize",
                        "Final" => "Final",
                        "Makeup" => "Bütünleme",
                        _ => request.ExamType
                    };
                    conflicts.Add(new ExamBatchConflictDto
                    {
                        ConflictType = "DuplicateCourseExam",
                        Severity = "Error",
                        Message = $"{draftCourseName} dersi için bu dönemde zaten bir {examTypeName} sınavı mevcut.",
                        Exam1TempId = draft.TempId,
                        Exam1CourseName = draftCourseName,
                        ResourceName = draftCourseName
                    });
                }
            }

            foreach (var draft in request.Exams)
            {
                foreach (var existing in existingExams)
                {
                    if (draft.StartDateTime >= existing.EndDateTime || existing.StartDateTime >= draft.EndDateTime)
                        continue;

                    var draftCourseName = await GetCourseNameAsync(draft.CourseId);

                    if (draft.TeacherId.HasValue && existing.TeacherId.HasValue
                        && draft.TeacherId.Value == existing.TeacherId.Value)
                    {
                        var teacherName = existing.Teacher != null
                            ? $"{existing.Teacher.FirstName} {existing.Teacher.LastName}"
                            : "Bilinmeyen";

                        conflicts.Add(new ExamBatchConflictDto
                        {
                            ConflictType = "TeacherOverlap",
                            Severity = "Error",
                            Message = $"{teacherName} öğretmeninin {draft.StartDateTime:dd.MM.yyyy HH:mm} saatinde mevcut {existing.Course?.CourseName} ({existing.ExamTypeName}) sınavı ile çakışması var",
                            Exam1TempId = draft.TempId,
                            Exam1CourseName = draftCourseName,
                            Exam2CourseName = existing.Course?.CourseName,
                            ResourceName = teacherName
                        });
                    }

                    if (draft.ClassroomId == existing.ClassroomId)
                    {
                        var classroomName = existing.Classroom?.Name ?? "Bilinmeyen";

                        conflicts.Add(new ExamBatchConflictDto
                        {
                            ConflictType = "ClassroomOverlap",
                            Severity = "Error",
                            Message = $"{classroomName} dersliğinde {draft.StartDateTime:dd.MM.yyyy HH:mm} saatinde mevcut {existing.Course?.CourseName} ({existing.ExamTypeName}) sınavı ile çakışma var",
                            Exam1TempId = draft.TempId,
                            Exam1CourseName = draftCourseName,
                            Exam2CourseName = existing.Course?.CourseName,
                            ResourceName = classroomName
                        });
                    }
                }
            }

            foreach (var draft in request.Exams)
            {
                if (draft.TeacherId.HasValue)
                {
                    var teacherConflict = await _conflictService
                        .CheckSingleSessionTeacherConflictAsync(
                            draft.TeacherId.Value, draft.StartDateTime, draft.EndDateTime);

                    if (teacherConflict.HasConflict)
                    {
                        var draftCourseName = await GetCourseNameAsync(draft.CourseId);
                        var teacherName = await GetTeacherNameAsync(draft.TeacherId.Value);
                        conflicts.Add(new ExamBatchConflictDto
                        {
                            ConflictType = "TeacherSessionOverlap",
                            Severity = "Error",
                            Message = $"{draftCourseName} sınavı: {teacherConflict.Message}",
                            Exam1TempId = draft.TempId,
                            Exam1CourseName = draftCourseName,
                            ResourceName = teacherName
                        });
                    }
                }

                var classroomConflict = await _conflictService
                    .CheckSingleSessionClassroomConflictAsync(
                        draft.ClassroomId, draft.StartDateTime, draft.EndDateTime);

                if (classroomConflict.HasConflict)
                {
                    var draftCourseName = await GetCourseNameAsync(draft.CourseId);
                    var classroomName = await GetClassroomNameAsync(draft.ClassroomId);
                    conflicts.Add(new ExamBatchConflictDto
                    {
                        ConflictType = "ClassroomSessionOverlap",
                        Severity = "Error",
                        Message = $"{draftCourseName} sınavı: {classroomConflict.Message}",
                        Exam1TempId = draft.TempId,
                        Exam1CourseName = draftCourseName,
                        ResourceName = classroomName
                    });
                }
            }

            return new ExamBatchValidationResultDto
            {
                IsValid = conflicts.Count == 0,
                TotalExams = request.Exams.Count,
                ConflictCount = conflicts.Count,
                Conflicts = conflicts
            };
        }


        public async Task<ExamBatchApplyResultDto> ApplyExamBatchAsync(
            ExamBatchValidationRequestDto request, int createdBy, int? departmentId)
        {
            var validation = await ValidateExamBatchAsync(request, departmentId);
            if (!validation.IsValid)
            {
                return new ExamBatchApplyResultDto
                {
                    Success = false,
                    ExamsCreated = 0,
                    ExamsUpdated = 0,
                    ErrorMessage = $"{validation.ConflictCount} çakışma tespit edildi. Lütfen önce çakışmaları düzeltin."
                };
            }

            var semester = await _context.Semesters
                .FirstOrDefaultAsync(s => s.Id == request.SemesterId && s.IsActive);

            if (semester == null)
            {
                return new ExamBatchApplyResultDto
                {
                    Success = false,
                    ExamsCreated = 0,
                    ExamsUpdated = 0,
                    ErrorMessage = "Hedef dönem bulunamadı veya aktif değil."
                };
            }

            using var transaction = await _context.Database.BeginTransactionAsync();

            try
            {
                int examsCreated = 0;
                int examsUpdated = 0;

                foreach (var draft in request.Exams)
                {
                    if (draft.OriginalExamId.HasValue)
                    {
                        var existing = await _context.ExamSessions
                            .FirstOrDefaultAsync(e => e.Id == draft.OriginalExamId.Value && e.IsActive);

                        if (existing == null)
                        {
                            _logger.LogWarning(
                                "Mevcut sınav bulunamadı: {ExamId}, yeni sınav olarak oluşturulacak",
                                draft.OriginalExamId.Value);
                            goto createNew;
                        }

                        existing.ClassroomId = draft.ClassroomId;
                        existing.TeacherId = draft.TeacherId;
                        existing.StartDateTime = draft.StartDateTime;
                        existing.EndDateTime = draft.EndDateTime;
                        existing.Notes = draft.Notes;

                        examsUpdated++;
                        continue;
                    }

                    createNew:
                    var existingForCourse = await _context.ExamSessions
                        .AnyAsync(e => e.CourseId == draft.CourseId
                            && e.SemesterId == request.SemesterId
                            && e.ExamType == request.ExamType
                            && e.IsActive);

                    if (existingForCourse)
                    {
                        _logger.LogWarning(
                            "Ders {CourseId} için {ExamType} sınavı zaten mevcut, atlıyor",
                            draft.CourseId, request.ExamType);
                        continue;
                    }

                    var exam = new ExamSession
                    {
                        CourseId = draft.CourseId,
                        ClassroomId = draft.ClassroomId,
                        SemesterId = request.SemesterId,
                        TeacherId = draft.TeacherId,
                        ExamType = request.ExamType,
                        StartDateTime = draft.StartDateTime,
                        EndDateTime = draft.EndDateTime,
                        Notes = draft.Notes,
                        IsActive = true,
                        CreatedDate = DateTime.UtcNow,
                        CreatedBy = createdBy
                    };

                    _context.ExamSessions.Add(exam);
                    examsCreated++;
                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                _logger.LogInformation(
                    "Toplu sınav uygulama başarılı: {Created} yeni, {Updated} güncellenen, Dönem: {SemesterId}, Tür: {ExamType}",
                    examsCreated, examsUpdated, request.SemesterId, request.ExamType);

                await _auditLogService.LogAsync(
                    "ExamSession.ApplyBatch",
                    createdBy,
                    $"Toplu sınav programı uygulandı: {examsCreated} yeni, {examsUpdated} güncellenen, Dönem: {semester.Name}, Tür: {request.ExamType}",
                    entityType: "Semester",
                    entityId: request.SemesterId);

                return new ExamBatchApplyResultDto
                {
                    Success = true,
                    ExamsCreated = examsCreated,
                    ExamsUpdated = examsUpdated
                };
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                _logger.LogError(ex, "Toplu sınav uygulama hatası");

                var innerMsg = ex.InnerException?.Message ?? ex.Message;

                return new ExamBatchApplyResultDto
                {
                    Success = false,
                    ExamsCreated = 0,
                    ExamsUpdated = 0,
                    ErrorMessage = $"Toplu sınav uygulanırken bir hata oluştu: {innerMsg}"
                };
            }
        }


        private static void ValidateExamDateRange(
            Semester semester, string examType,
            DateTime startDateTime, DateTime endDateTime)
        {
            if (startDateTime >= endDateTime)
                throw new InvalidOperationException("Sınav başlangıç saati bitiş saatinden önce olmalıdır.");

            DateTime? rangeStart = examType switch
            {
                "Midterm" => semester.MidtermStartDate,
                "Final" => semester.FinalStartDate,
                "Makeup" => semester.MakeupStartDate,
                _ => null
            };

            DateTime? rangeEnd = examType switch
            {
                "Midterm" => semester.MidtermEndDate,
                "Final" => semester.FinalEndDate,
                "Makeup" => semester.MakeupEndDate,
                _ => null
            };

            var examTypeName = examType switch
            {
                "Midterm" => "Vize",
                "Final" => "Final",
                "Makeup" => "Bütünleme",
                _ => examType
            };

            if (!rangeStart.HasValue || !rangeEnd.HasValue)
            {
                throw new InvalidOperationException(
                    $"Bu dönem için {examTypeName} sınav tarih aralığı tanımlanmamış. " +
                    $"Önce dönem ayarlarından {examTypeName} başlangıç ve bitiş tarihlerini girin.");
            }

            if (startDateTime.Date < rangeStart.Value.Date || endDateTime.Date > rangeEnd.Value.Date.AddDays(1))
            {
                throw new InvalidOperationException(
                    $"{examTypeName} sınavı {rangeStart.Value:dd.MM.yyyy} - {rangeEnd.Value:dd.MM.yyyy} tarih aralığında olmalıdır.");
            }
        }

        private static ExamSessionDto MapToDto(ExamSession exam)
        {
            return new ExamSessionDto
            {
                Id = exam.Id,
                CourseId = exam.CourseId,
                CourseName = exam.Course?.CourseName ?? "",
                CourseCode = exam.Course?.CourseCode ?? "",
                ClassroomId = exam.ClassroomId,
                ClassroomName = exam.Classroom?.Name ?? "",
                BuildingName = exam.Classroom?.BuildingName ?? "",
                SemesterId = exam.SemesterId,
                TeacherId = exam.TeacherId,
                TeacherName = exam.Teacher != null
                    ? $"{exam.Teacher.FirstName} {exam.Teacher.LastName}"
                    : null,
                ExamType = exam.ExamType,
                StartDateTime = exam.StartDateTime,
                EndDateTime = exam.EndDateTime,
                Notes = exam.Notes,
                IsActive = exam.IsActive
            };
        }

        private async Task<string> GetTeacherNameAsync(int teacherId)
        {
            var teacher = await _context.Users
                .Where(u => u.Id == teacherId)
                .Select(u => u.FirstName + " " + u.LastName)
                .FirstOrDefaultAsync();

            return teacher ?? "Bilinmeyen";
        }

        private async Task<string> GetClassroomNameAsync(int classroomId)
        {
            var classroom = await _context.Classrooms
                .Where(c => c.Id == classroomId)
                .Select(c => c.Name)
                .FirstOrDefaultAsync();

            return classroom ?? "Bilinmeyen";
        }

        private async Task<string> GetCourseNameAsync(int courseId)
        {
            var course = await _context.Courses
                .Where(c => c.Id == courseId)
                .Select(c => c.CourseName)
                .FirstOrDefaultAsync();

            return course ?? "Bilinmeyen";
        }
    }
}
