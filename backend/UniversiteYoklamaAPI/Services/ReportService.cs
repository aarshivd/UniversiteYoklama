using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services.Common;

namespace UniversiteYoklamaAPI.Services
{
    public partial class ReportService : IReportService
    {
        private readonly ApplicationDbContext _context;
        private readonly ISystemTimeService _timeService;
        private readonly ILogger<ReportService> _logger;

        public ReportService(ApplicationDbContext context, ISystemTimeService timeService, ILogger<ReportService> logger)
        {
            _context = context;
            _timeService = timeService;
            _logger = logger;
        }

        private async Task<(DateTime? StartDate, DateTime? EndDate, int? SemesterId)> ResolveSemesterDatesAsync(
            ReportFilterDto? filter)
        {
            if (filter?.StartDate.HasValue == true && filter?.EndDate.HasValue == true)
            {
                return (filter.StartDate, filter.EndDate, filter.SemesterId);
            }

            if (filter?.SemesterId.HasValue == true)
            {
                var semester = await _context.Semesters.FindAsync(filter.SemesterId.Value);
                if (semester != null)
                {
                    return (semester.StartDate, semester.EndDate, semester.Id);
                }
            }

            return (filter?.StartDate, filter?.EndDate, filter?.SemesterId);
        }

        private IQueryable<AttendanceSession> ApplySemesterFilter(
            IQueryable<AttendanceSession> query,
            DateTime? startDate,
            DateTime? endDate,
            int? semesterId)
        {
            if (semesterId.HasValue)
            {
                query = query.Where(s => s.SemesterId == semesterId.Value);
            }
            else if (startDate.HasValue && endDate.HasValue)
            {
                query = query.Where(s => s.StartTime >= startDate.Value && s.StartTime <= endDate.Value);
            }
            else if (startDate.HasValue)
            {
                query = query.Where(s => s.StartTime >= startDate.Value);
            }
            else if (endDate.HasValue)
            {
                query = query.Where(s => s.StartTime <= endDate.Value);
            }

            return query;
        }

        private string DetermineSessionSource(AttendanceSession session, Course course)
        {
            var dayOfWeek = (int)session.StartTime.DayOfWeek;
            if (dayOfWeek == 0) dayOfWeek = 7;

            var matchingTemplate = course.SessionTemplates?.FirstOrDefault(st =>
                st.DayOfWeek == dayOfWeek &&
                st.ClassroomId == session.ClassroomId &&
                st.SessionType == session.SessionType);

            if (matchingTemplate != null)
                return "Template";

            var matchingSingle = course.SingleSessions?.FirstOrDefault(ss =>
                ss.StartDateTime.Date == session.StartTime.Date &&
                ss.ClassroomId == session.ClassroomId &&
                ss.SessionType == session.SessionType);

            return matchingSingle != null ? "Single" : "Unknown";
        }

        private static string GetRiskStatus(int missedCount, int? absenceLimit)
            => RiskCalculator.GetRiskStatusString(missedCount, absenceLimit);

        private static int? GetEffectiveLimit(int? countLimit, int? percentageLimit, int totalSessions)
        {
            if (countLimit.HasValue) return countLimit.Value;
            if (percentageLimit.HasValue && totalSessions > 0)
                return (int)Math.Ceiling(totalSessions * percentageLimit.Value / 100.0);
            return null;
        }

        private static string ToAbsenceRiskLevel(int missedCount, int? absenceLimit)
        {
            if (!absenceLimit.HasValue || absenceLimit.Value <= 0) return AbsenceRiskLevel.Safe;
            if (missedCount >= absenceLimit.Value) return AbsenceRiskLevel.Exceeded;
            if (missedCount >= absenceLimit.Value - 1) return AbsenceRiskLevel.Critical;
            return AbsenceRiskLevel.Safe;
        }

        private string DetermineCourseType(Course course)
        {
            var hasTheoretical = course.SessionTemplates?.Any(st => st.SessionType == "Theoretical") ?? false;
            var hasPractical = course.SessionTemplates?.Any(st => st.SessionType == "Practical") ?? false;

            if (hasTheoretical && hasPractical)
                return "Teorik/UygulamalÄ±";
            else if (hasPractical)
                return "UygulamalÄ±";
            else if (hasTheoretical)
                return "Teorik";
            else
                return "BelirtilmemiÅŸ";
        }

        public Task<CourseRiskAnalysisDto> GetCourseRiskAnalysisAsync(int courseId)
        {
            return GetCourseRiskAnalysisAsync(courseId, null, null);
        }

        public async Task<CourseRiskAnalysisDto> GetCourseRiskAnalysisAsync(
            int courseId, int? departmentId = null, int? teacherId = null)
        {
            var course = await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.StudentCourses)
                    .ThenInclude(sc => sc.Student)
                .FirstOrDefaultAsync(c => c.Id == courseId);

            if (course == null)
                throw new ArgumentException("Ders bulunamadÄ±.");

            if (departmentId.HasValue && course.DepartmentId != departmentId.Value)
                throw new UnauthorizedAccessException("Bu derse eriÅŸim yetkiniz yok.");

            if (teacherId.HasValue && course.TeacherId != teacherId.Value)
                throw new UnauthorizedAccessException("Bu ders size ait deÄŸil.");

            var sessions = await _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .Where(s => s.CourseId == courseId && !s.ExamSessionId.HasValue)
                .ToListAsync();

            var theoreticalSessions = sessions.Where(s => s.SessionType == "Theoretical").ToList();
            var practicalSessions = sessions.Where(s => s.SessionType == "Practical").ToList();

            static int? EffectiveLimit(int? numericLimit, int? percentageLimit, int totalSessions)
            {
                if (numericLimit.HasValue) return numericLimit;
                if (percentageLimit.HasValue && totalSessions > 0)
                    return (int)Math.Ceiling(totalSessions * percentageLimit.Value / 100.0);
                return null;
            }
            var effectiveTheoreticalLimit = EffectiveLimit(
                course.TheoreticalAbsenceLimit,
                course.TheoreticalAbsenceLimitPercentage,
                theoreticalSessions.Count);
            var effectivePracticalLimit = EffectiveLimit(
                course.PracticalAbsenceLimit,
                course.PracticalAbsenceLimitPercentage,
                practicalSessions.Count);

            var enrolledStudents = course.StudentCourses.Where(sc => sc.IsActive).ToList();
            var riskStudents = new List<RiskStudentDto>();
            var studentsAtRisk = 0;
            var studentsAtCriticalRisk = 0;

            foreach (var sc in enrolledStudents)
            {
                var student = sc.Student;
                if (student == null) continue;

                var studentRecords = await _context.AttendanceRecords
                    .Where(ar => ar.StudentId == student.Id &&
                                sessions.Select(s => s.Id).Contains(ar.SessionId))
                    .ToListAsync();

                var missedTheoretical = theoreticalSessions.Count -
                    studentRecords.Count(ar => theoreticalSessions.Any(s => s.Id == ar.SessionId));
                var missedPractical = practicalSessions.Count -
                    studentRecords.Count(ar => practicalSessions.Any(s => s.Id == ar.SessionId));

                var theoLevel = ToAbsenceRiskLevel(missedTheoretical, effectiveTheoreticalLimit);
                var pracLevel = ToAbsenceRiskLevel(missedPractical, effectivePracticalLimit);

                var isAtRisk = theoLevel != AbsenceRiskLevel.Safe || pracLevel != AbsenceRiskLevel.Safe;
                var isCritical = theoLevel == AbsenceRiskLevel.Critical || theoLevel == AbsenceRiskLevel.Exceeded
                              || pracLevel == AbsenceRiskLevel.Critical || pracLevel == AbsenceRiskLevel.Exceeded;

                if (isAtRisk)
                {
                    studentsAtRisk++;
                    if (isCritical) studentsAtCriticalRisk++;

                    var overallRisk = isCritical
                        ? (theoLevel == AbsenceRiskLevel.Exceeded || pracLevel == AbsenceRiskLevel.Exceeded
                            ? AbsenceRiskLevel.Exceeded : AbsenceRiskLevel.Critical)
                        : AbsenceRiskLevel.Warning;
                    var lastAttendance = studentRecords
                        .OrderByDescending(ar => ar.Timestamp)
                        .FirstOrDefault()?.Timestamp;

                    riskStudents.Add(new RiskStudentDto
                    {
                        StudentId = student.Id,
                        StudentName = $"{student.FirstName} {student.LastName}",
                        StudentNumber = student.StudentNumber ?? "",
                        CourseId = courseId,
                        CourseName = course.CourseName,
                        TheoreticalAbsences = missedTheoretical,
                        PracticalAbsences = missedPractical,
                        TheoreticalLimit = effectiveTheoreticalLimit,
                        PracticalLimit = effectivePracticalLimit,
                        TheoreticalRiskLevel = theoLevel,
                        PracticalRiskLevel = pracLevel,
                        OverallRiskLevel = overallRisk,
                        LastAttendanceDate = lastAttendance
                    });
                }
            }

            var riskPercentage = enrolledStudents.Count > 0
                ? (double)studentsAtRisk / enrolledStudents.Count * 100
                : 0;

            return new CourseRiskAnalysisDto
            {
                CourseId = courseId,
                CourseCode = course.CourseCode,
                CourseName = course.CourseName,
                TotalEnrolledStudents = enrolledStudents.Count,
                StudentsAtRisk = studentsAtRisk,
                StudentsAtCriticalRisk = studentsAtCriticalRisk,
                RiskPercentage = Math.Round(riskPercentage, 2),
                RiskStudents = riskStudents.OrderByDescending(r => r.OverallRiskLevel).ToList()
            };
        }

        public async Task<SessionReportDto> GetSessionReportAsync(
            int sessionId, int? departmentId = null, int? userId = null)
        {
            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(s => s.Course)
                    .ThenInclude(c => c.StudentCourses)
                .Include(s => s.Classroom)
                .Include(s => s.AttendanceRecords)
                .FirstOrDefaultAsync(s => s.Id == sessionId);

            if (session == null)
                throw new ArgumentException("Oturum bulunamadÄ±.");

            if (departmentId.HasValue && session.Course?.DepartmentId != departmentId.Value)
                throw new UnauthorizedAccessException("Bu oturuma eriÅŸim yetkiniz yok.");

            if (userId.HasValue && session.TeacherId != userId.Value)
                throw new UnauthorizedAccessException("Bu oturum size ait deÄŸil.");

            var enrolledCount = session.Course?.StudentCourses.Count(sc => sc.IsActive) ?? 0;
            var presentCount = session.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid);
            var absentCount = enrolledCount - presentCount;
            var validLocationCount = session.AttendanceRecords.Count(ar => ar.IsLocationValid);
            var invalidLocationCount = session.AttendanceRecords.Count(ar => !ar.IsLocationValid);

            return new SessionReportDto
            {
                SessionId = session.Id,
                SessionCode = session.SessionCode,
                SessionType = session.SessionType ?? "Theoretical",
                SessionDate = _timeService.ToLocalTime(session.StartTime).Date,
                ClassroomId = session.ClassroomId,
                ClassroomName = session.Classroom?.Name ?? "BelirtilmemiÅŸ",
                BuildingName = session.Classroom?.BuildingName ?? "",
                StartTime = _timeService.ToLocalTime(session.StartTime),
                EndTime = _timeService.ToLocalTime(session.EndTime),
                CourseId = session.CourseId,
                CourseName = session.Course?.CourseName ?? "Bilinmiyor",
                CourseCode = session.Course?.CourseCode ?? "",
                TeacherName = session.Course?.Teacher != null
                    ? $"{session.Course.Teacher.FirstName} {session.Course.Teacher.LastName}"
                    : "Bilinmiyor",
                TotalEnrolled = enrolledCount,
                TotalPresent = presentCount,
                TotalAbsent = absentCount,
                ValidLocationCount = validLocationCount,
                InvalidLocationCount = invalidLocationCount,
                AttendanceRate = enrolledCount > 0
                    ? Math.Round((double)presentCount / enrolledCount * 100, 2)
                    : 0
            };
        }

        public async Task<DetailedSessionReportDto> GetDetailedSessionReportAsync(
            int sessionId, int? departmentId = null, int? userId = null)
        {
            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(s => s.Course)
                    .ThenInclude(c => c.StudentCourses)
                        .ThenInclude(sc => sc.Student)
                .Include(s => s.Classroom)
                .Include(s => s.AttendanceRecords)
                .FirstOrDefaultAsync(s => s.Id == sessionId);

            if (session == null)
                throw new ArgumentException("Oturum bulunamadÄ±.");

            if (departmentId.HasValue && session.Course?.DepartmentId != departmentId.Value)
                throw new UnauthorizedAccessException("Bu oturuma eriÅŸim yetkiniz yok.");

            if (userId.HasValue && session.TeacherId != userId.Value)
                throw new UnauthorizedAccessException("Bu oturum size ait deÄŸil.");

            var enrolledStudents = session.Course?.StudentCourses
                .Where(sc => sc.IsActive && sc.Student != null)
                .Select(sc => sc.Student!)
                .ToList() ?? new List<User>();

            var studentsAttendance = new List<SessionStudentAttendanceDto>();

            foreach (var student in enrolledStudents)
            {
                var record = session.AttendanceRecords.FirstOrDefault(ar => ar.StudentId == student.Id);

                var totalAbsences = await _context.AttendanceSessions
                    .Where(s => s.CourseId == session.CourseId && s.Id != sessionId && !s.ExamSessionId.HasValue)
                    .SelectMany(s => s.AttendanceRecords)
                    .CountAsync(ar => ar.StudentId == student.Id && (!ar.IsPresent || !ar.IsLocationValid));

                var isAtRisk = false;
                if (session.Course != null)
                {
                    var theoreticalLimit = session.Course.TheoreticalAbsenceLimit;
                    var practicalLimit = session.Course.PracticalAbsenceLimit;
                    var limit = session.SessionType == "Theoretical" ? theoreticalLimit : practicalLimit;
                    isAtRisk = limit.HasValue && totalAbsences >= limit.Value - 1;
                }

                string attendanceStatus;
                string? notAttendedReason = null;

                if (record == null)
                {
                    attendanceStatus = "KatÄ±lmadÄ±";
                    notAttendedReason = "Yoklamaya hiÃ§ katÄ±lmadÄ±";
                }
                else if (record.IsExcused)
                {
                    attendanceStatus = "Mazeretli";
                }
                else if (!record.IsPresent)
                {
                    attendanceStatus = "KatÄ±lmadÄ±";
                    notAttendedReason = "Yoklama kaydÄ± oluÅŸturulamadÄ±";
                }
                else if (!record.IsLocationValid)
                {
                    attendanceStatus = "SÄ±nÄ±f DÄ±ÅŸÄ±nda";
                    notAttendedReason = record.DistanceFromClassroom.HasValue
                        ? $"SÄ±nÄ±fa {record.DistanceFromClassroom:F0}m uzaklÄ±kta"
                        : "Konum doÄŸrulanamadÄ±";
                }
                else
                {
                    attendanceStatus = "KatÄ±ldÄ±";
                }

                studentsAttendance.Add(new SessionStudentAttendanceDto
                {
                    StudentId = student.Id,
                    StudentName = $"{student.FirstName} {student.LastName}",
                    StudentNumber = student.StudentNumber ?? "",
                    CheckinTime = _timeService.ToLocalTime(record?.Timestamp),
                    IsPresent = record?.IsPresent ?? false,
                    IsValidLocation = record?.IsLocationValid,
                    DistanceFromClassroom = record?.DistanceFromClassroom.HasValue == true
                        ? (double?)record.DistanceFromClassroom.Value
                        : null,
                    AttendanceStatus = attendanceStatus,
                    NotAttendedReason = notAttendedReason,
                    IsAtRiskInCourse = isAtRisk,
                    TotalAbsencesInCourse = totalAbsences,
                    ProfilePhotoUpdatedAt = student.ProfilePhotoUpdatedAt
                });
            }

            var presentCount = studentsAttendance.Count(sa => sa.AttendanceStatus == "KatÄ±ldÄ±" || sa.AttendanceStatus == "Mazeretli");
            var absentCount = studentsAttendance.Count(sa => sa.AttendanceStatus == "KatÄ±lmadÄ±");

            return new DetailedSessionReportDto
            {
                SessionId = session.Id,
                SessionCode = session.SessionCode,
                SessionType = session.SessionType ?? "Theoretical",
                SessionDate = _timeService.ToLocalTime(session.StartTime).Date,
                ClassroomId = session.ClassroomId,
                ClassroomName = session.Classroom?.Name ?? "BelirtilmemiÅŸ",
                BuildingName = session.Classroom?.BuildingName ?? "",
                StartTime = _timeService.ToLocalTime(session.StartTime),
                EndTime = _timeService.ToLocalTime(session.EndTime),
                CourseId = session.CourseId,
                CourseName = session.Course?.CourseName ?? "Bilinmiyor",
                CourseCode = session.Course?.CourseCode ?? "",
                TeacherName = session.Course?.Teacher != null
                    ? $"{session.Course.Teacher.FirstName} {session.Course.Teacher.LastName}"
                    : "Bilinmiyor",
                TotalEnrolled = enrolledStudents.Count,
                TotalPresent = presentCount,
                TotalAbsent = absentCount,
                ValidLocationCount = studentsAttendance.Count(sa => sa.IsValidLocation == true),
                InvalidLocationCount = studentsAttendance.Count(sa => sa.IsValidLocation == false),
                AttendanceRate = enrolledStudents.Count > 0
                    ? Math.Round((double)presentCount / enrolledStudents.Count * 100, 2)
                    : 0,
                StudentsAttendance = studentsAttendance
                    .OrderBy(sa => sa.StudentNumber)
                    .ToList()
            };
        }

        public async Task<List<AdminCourseOverviewDto>> GetAdminCoursesOverviewAsync(int? departmentId = null)
        {
            var coursesQuery = _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.Department)
                .Include(c => c.StudentCourses)
                .Include(c => c.AttendanceSessions)
                .Include(c => c.SessionTemplates)
                .Include(c => c.SingleSessions)
                .Where(c => c.IsActive);

            if (departmentId.HasValue)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == departmentId.Value);
            }

            var courses = await coursesQuery.ToListAsync();

            var currentSemester = await _context.Semesters
                .FirstOrDefaultAsync(s => s.IsCurrent && s.IsActive);
            var semesterWeeks = currentSemester?.TotalWeeks ?? 14;

            var allTemplateIds = courses
                .SelectMany(c => c.SessionTemplates.Where(st => st.IsActive).Select(st => st.Id))
                .ToList();
            var cancelledOverrides = allTemplateIds.Count > 0
                ? await _context.SessionTemplateOverrides
                    .Where(o => allTemplateIds.Contains(o.SessionTemplateId) && o.IsCancelled && o.IsActive)
                    .GroupBy(o => o.SessionTemplateId)
                    .Select(g => new { TemplateId = g.Key, Count = g.Count() })
                    .ToDictionaryAsync(x => x.TemplateId, x => x.Count)
                : new Dictionary<int, int>();

            var allSessionIds = courses
                .SelectMany(c => c.AttendanceSessions)
                .Select(s => s.Id)
                .ToList();

            var sessionStats = await _context.AttendanceRecords
                .Where(ar => allSessionIds.Contains(ar.SessionId))
                .GroupBy(ar => ar.SessionId)
                .Select(g => new
                {
                    SessionId = g.Key,
                    PresentCount = g.Count(ar => ar.IsPresent),
                })
                .ToListAsync();

            var statsDict = sessionStats.ToDictionary(x => x.SessionId);

            var studentAttendance = await _context.AttendanceRecords
                .Where(ar => allSessionIds.Contains(ar.SessionId) && ar.IsPresent)
                .GroupBy(ar => new { ar.SessionId, ar.StudentId })
                .Select(g => new { g.Key.SessionId, g.Key.StudentId })
                .ToListAsync();

            var sessionStudentLookup = studentAttendance
                .ToLookup(x => x.SessionId, x => x.StudentId);

            return courses.Select(course =>
            {
                var enrolledCount = course.StudentCourses.Count(sc => sc.IsActive);
                var allSessions = course.AttendanceSessions.Where(s => !s.ExamSessionId.HasValue).ToList();
                var courseSessionIds = allSessions.Select(s => s.Id).ToHashSet();

                var totalPossible = allSessions.Count * enrolledCount;
                var totalPresent = allSessions.Sum(s =>
                    statsDict.TryGetValue(s.Id, out var stat) ? stat.PresentCount : 0);
                var attendanceRate = totalPossible > 0
                    ? Math.Round((double)totalPresent / totalPossible * 100, 1)
                    : 0;

                var studentsAtRisk = 0;
                if (allSessions.Count > 0 && enrolledCount > 0)
                {
                    var activeStudentIds = course.StudentCourses
                        .Where(sc => sc.IsActive)
                        .Select(sc => sc.StudentId)
                        .ToHashSet();

                    studentsAtRisk = activeStudentIds.Count(studentId =>
                    {
                        var attended = courseSessionIds.Count(sid =>
                            sessionStudentLookup[sid].Contains(studentId));
                        var rate = (double)attended / allSessions.Count * 100;
                        return rate < 70;
                    });
                }

                var lastSession = allSessions
                    .OrderByDescending(s => s.StartTime)
                    .FirstOrDefault();

                var templateCount = course.SessionTemplates.Count(st => st.IsActive);
                var singleCount = course.SingleSessions.Count(ss => ss.IsActive);
                var cancelledCount = course.SessionTemplates
                    .Where(st => st.IsActive)
                    .Sum(st => cancelledOverrides.GetValueOrDefault(st.Id, 0));
                var plannedTotal = (templateCount * semesterWeeks) + singleCount - cancelledCount;

                return new AdminCourseOverviewDto
                {
                    CourseId = course.Id,
                    CourseCode = course.CourseCode,
                    CourseName = course.CourseName,
                    TeacherName = course.Teacher != null
                        ? $"{course.Teacher.FirstName} {course.Teacher.LastName}"
                        : "AtanmamÄ±ÅŸ",
                    DepartmentName = course.Department?.Name ?? "BelirtilmemiÅŸ",
                    CourseType = course.CourseType,
                    EnrolledStudentsCount = enrolledCount,
                    TotalSessionsCount = allSessions.Count,
                    CompletedSessionsCount = allSessions.Count(s => s.EndTime < UniversiteYoklamaAPI.Helpers.TimeHelper.Now),
                    PlannedTotalSessionsCount = Math.Max(plannedTotal, allSessions.Count),
                    AttendanceRate = attendanceRate,
                    StudentsAtRisk = studentsAtRisk,
                    LastSessionDate = _timeService.ToLocalTime(lastSession?.StartTime)
                };
            }).OrderBy(c => c.CourseCode).ToList();
        }

        private static readonly HashSet<string> CourseOverviewSortColumns =
            new(StringComparer.OrdinalIgnoreCase) { "courseCode", "courseName", "attendanceRate", "studentsAtRisk", "enrolledStudentsCount", "totalSessionsCount" };

        public async Task<PagedResult<AdminCourseOverviewDto>> GetAdminCoursesOverviewPagedAsync(
            int page, int pageSize, string? sortBy, string? sortDir, int? departmentId = null)
        {
            pageSize = Math.Min(pageSize, 200);
            page = Math.Max(page, 1);

            if (!string.IsNullOrEmpty(sortBy) && !CourseOverviewSortColumns.Contains(sortBy))
                sortBy = "courseCode";

            var all = await GetAdminCoursesOverviewAsync(departmentId);

            var sorted = (sortBy?.ToLowerInvariant(), sortDir?.ToLowerInvariant() == "desc") switch
            {
                ("coursename", false) => all.OrderBy(x => x.CourseName),
                ("coursename", true) => all.OrderByDescending(x => x.CourseName),
                ("attendancerate", false) => all.OrderBy(x => x.AttendanceRate),
                ("attendancerate", true) => all.OrderByDescending(x => x.AttendanceRate),
                ("studentsatrisk", false) => all.OrderBy(x => x.StudentsAtRisk),
                ("studentsatrisk", true) => all.OrderByDescending(x => x.StudentsAtRisk),
                ("enrolledstudentscount", false) => all.OrderBy(x => x.EnrolledStudentsCount),
                ("enrolledstudentscount", true) => all.OrderByDescending(x => x.EnrolledStudentsCount),
                ("totalsessionscount", false) => all.OrderBy(x => x.TotalSessionsCount),
                ("totalsessionscount", true) => all.OrderByDescending(x => x.TotalSessionsCount),
                (_, true) => all.OrderByDescending(x => x.CourseCode),
                _ => all.OrderBy(x => x.CourseCode),
            };

            var items = sorted.Skip((page - 1) * pageSize).Take(pageSize).ToList();
            return new PagedResult<AdminCourseOverviewDto>
            {
                Items = items,
                TotalCount = all.Count,
                Page = page,
                PageSize = pageSize,
            };
        }

        public async Task<PagedResult<StudentAtRiskDetailDto>> GetStudentsAtRiskPagedAsync(
            int page, int pageSize, double minAttendancePercentage, int? departmentId = null)
        {
            pageSize = Math.Min(pageSize, 200);
            page = Math.Max(page, 1);
            var all = await GetStudentsAtRiskAsync(minAttendancePercentage, departmentId);
            var items = all.Skip((page - 1) * pageSize).Take(pageSize).ToList();
            return new PagedResult<StudentAtRiskDetailDto>
            {
                Items = items,
                TotalCount = all.Count,
                Page = page,
                PageSize = pageSize,
            };
        }

        private static readonly HashSet<string> RiskStudentSortColumns =
            new(StringComparer.OrdinalIgnoreCase) { "studentName", "attendanceRate", "riskLevel", "courseName" };

        public async Task<PagedResult<RiskStudentDto>> GetAllRiskStudentsPagedAsync(
            int page, int pageSize, string? sortBy, string? sortDir, ReportFilterDto? filter = null)
        {
            pageSize = Math.Min(pageSize, 200);
            page = Math.Max(page, 1);

            if (!string.IsNullOrEmpty(sortBy) && !RiskStudentSortColumns.Contains(sortBy))
                sortBy = "studentName";

            var all = await GetAllRiskStudentsAsync(filter);

            var sorted = (sortBy?.ToLowerInvariant(), sortDir?.ToLowerInvariant() == "desc") switch
            {
                ("risklevel", false) => all.OrderBy(x => x.OverallRiskLevel),
                ("risklevel", true) => all.OrderByDescending(x => x.OverallRiskLevel),
                ("coursename", false) => all.OrderBy(x => x.CourseName),
                ("coursename", true) => all.OrderByDescending(x => x.CourseName),
                (_, true) => all.OrderByDescending(x => x.StudentName),
                _ => all.OrderBy(x => x.StudentName),
            };

            var items = sorted.Skip((page - 1) * pageSize).Take(pageSize).ToList();
            return new PagedResult<RiskStudentDto>
            {
                Items = items,
                TotalCount = all.Count,
                Page = page,
                PageSize = pageSize,
            };
        }

        public async Task<List<CourseSessionSummaryDto>> GetCourseSessionsSummaryAsync(
            int courseId, int? departmentId = null)
        {
            var course = await _context.Courses
                .Include(c => c.StudentCourses)
                .FirstOrDefaultAsync(c => c.Id == courseId);

            if (course == null)
                throw new ArgumentException("Ders bulunamadÄ±.");

            if (departmentId.HasValue && course.DepartmentId != departmentId.Value)
                throw new UnauthorizedAccessException("Bu derse eriÅŸim yetkiniz yok.");

            var enrolledCount = course.StudentCourses.Count(sc => sc.IsActive);

            var sessions = await _context.AttendanceSessions
                .Include(s => s.Classroom)
                .Include(s => s.AttendanceRecords)
                .AsNoTracking()
                .Where(s => s.CourseId == courseId && !s.ExamSessionId.HasValue)
                .OrderByDescending(s => s.StartTime)
                .ToListAsync();

            var blockGroupIds = sessions
                .Where(s => s.BlockGroupId.HasValue)
                .Select(s => s.BlockGroupId!.Value)
                .Distinct()
                .ToHashSet();

            Dictionary<Guid, List<int>> blockMembersMap = new();
            if (blockGroupIds.Count > 0)
            {
                var memberRows = await _context.AttendanceSessions
                    .AsNoTracking()
                    .Where(s => s.BlockGroupId.HasValue && blockGroupIds.Contains(s.BlockGroupId!.Value))
                    .Select(s => new { s.BlockGroupId, s.Id })
                    .ToListAsync();

                foreach (var row in memberRows)
                {
                    if (!blockMembersMap.ContainsKey(row.BlockGroupId!.Value))
                        blockMembersMap[row.BlockGroupId!.Value] = new List<int>();
                    blockMembersMap[row.BlockGroupId!.Value].Add(row.Id);
                }
            }

            return sessions.Select(session => new CourseSessionSummaryDto
            {
                SessionId = session.Id,
                CourseName = course.CourseName,
                SessionDate = _timeService.ToLocalTime(session.StartTime).Date,
                StartTime = _timeService.ToLocalTime(session.StartTime).ToString("HH:mm"),
                EndTime = _timeService.ToLocalTime(session.EndTime).ToString("HH:mm"),
                AttendanceStartTime = _timeService.ToLocalTime(session.StartTime),
                AttendanceEndTime = _timeService.ToLocalTime(session.EndTime),
                AttendedStudentsCount = session.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid),
                EnrolledStudentsCount = enrolledCount,
                SessionType = session.SessionType ?? "Theoretical",
                ClassroomName = session.Classroom?.Name ?? "BelirtilmemiÅŸ",
                BuildingName = session.Classroom?.BuildingName ?? "",
                IsCompleted = session.EndTime < UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                ExamSessionId = session.ExamSessionId,
                ExamType = session.ExamType,
                BlockGroupId = session.BlockGroupId,
                IsBlockOwner = session.BlockGroupId.HasValue && session.BlockOwnerSessionId == session.Id,
                BlockSize = session.BlockSize,
                BlockMemberSessionIds = session.BlockGroupId.HasValue
                    ? blockMembersMap.GetValueOrDefault(session.BlockGroupId.Value)
                    : null
            }).ToList();
        }

        public async Task<List<RiskStudentDto>> GetAllRiskStudentsAsync(ReportFilterDto? filter = null)
        {
            var coursesQuery = _context.Courses
                .Include(c => c.StudentCourses)
                    .ThenInclude(sc => sc.Student)
                .Where(c => c.IsActive);

            if (filter?.DepartmentId.HasValue == true)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == filter.DepartmentId);
            }

            var courses = await coursesQuery.ToListAsync();
            var allRiskStudents = new List<RiskStudentDto>();

            var failed = 0;
            foreach (var course in courses)
            {
                try
                {
                    var riskAnalysis = await GetCourseRiskAnalysisAsync(course.Id);
                    allRiskStudents.AddRange(riskAnalysis.RiskStudents);
                }
                catch (Exception ex)
                {
                    failed++;
                    _logger.LogWarning(ex, "Risk analysis failed for course {CourseId}, skipping.", course.Id);
                }
            }

            if (failed > 0)
                _logger.LogWarning("GetAllRiskStudentsAsync: {FailedCount}/{TotalCount} courses failed.", failed, courses.Count);

            return allRiskStudents
                .OrderByDescending(r => r.OverallRiskLevel)
                .ThenBy(r => r.StudentNumber)
                .ToList();
        }


        public async Task<List<ExamAttendanceReportDto>> GetExamAttendanceReportAsync(
            int semesterId, int? departmentId = null, int? facultyId = null)
        {
            var examSessionsQuery = _context.ExamSessions
                .Include(e => e.Course)
                    .ThenInclude(c => c!.StudentCourses)
                .Include(e => e.Classroom)
                .Include(e => e.Teacher)
                .Include(e => e.Course!.Teacher)
                .Where(e => e.SemesterId == semesterId && e.IsActive);

            if (departmentId.HasValue)
            {
                examSessionsQuery = examSessionsQuery
                    .Where(e => e.Course!.DepartmentId == departmentId.Value);
            }
            else if (facultyId.HasValue)
            {
                examSessionsQuery = examSessionsQuery
                    .Where(e => e.Course!.Department!.FacultyId == facultyId.Value);
            }

            var examSessions = await examSessionsQuery
                .OrderBy(e => e.StartDateTime)
                .ToListAsync();

            if (examSessions.Count == 0)
                return new List<ExamAttendanceReportDto>();

            var examSessionIds = examSessions.Select(e => e.Id).ToList();

            var attendanceSessions = await _context.AttendanceSessions
                .Include(a => a.AttendanceRecords)
                    .ThenInclude(r => r.Student)
                .Include(a => a.AttendanceRecords)
                    .ThenInclude(r => r.Excuse)
                .Where(a => a.ExamSessionId.HasValue && examSessionIds.Contains(a.ExamSessionId.Value))
                .ToListAsync();

            var attendanceByExamId = attendanceSessions
                .GroupBy(a => a.ExamSessionId!.Value)
                .ToDictionary(g => g.Key, g => g.First());

            var result = new List<ExamAttendanceReportDto>();

            foreach (var exam in examSessions)
            {
                var course = exam.Course!;
                var enrolledCount = course.StudentCourses.Count(sc => sc.IsActive);
                var teacher = exam.Teacher ?? course.Teacher;
                var teacherName = teacher != null ? $"{teacher.FirstName} {teacher.LastName}" : null;

                var dto = new ExamAttendanceReportDto
                {
                    ExamSessionId = exam.Id,
                    CourseId = course.Id,
                    CourseName = course.CourseName,
                    CourseCode = course.CourseCode,
                    ExamType = exam.ExamType,
                    ExamTypeName = exam.ExamTypeName,
                    ExamDate = exam.StartDateTime.ToString("yyyy-MM-dd"),
                    TimeRange = $"{exam.StartDateTime:HH:mm} - {exam.EndDateTime:HH:mm}",
                    ClassroomName = exam.Classroom?.Name ?? "",
                    TeacherName = teacherName,
                    EnrolledCount = enrolledCount,
                };

                if (attendanceByExamId.TryGetValue(exam.Id, out var attSession))
                {
                    dto.AttendanceSessionId = attSession.Id;
                    dto.IsFinalized = attSession.IsFinalized;

                    var records = attSession.AttendanceRecords.ToList();
                    dto.AttendedCount = records.Count(r => r.IsPresent);
                    dto.OutOfClassCount = records.Count(r => r.IsPresent && !r.IsLocationValid);
                    dto.ExcusedCount = records.Count(r => r.IsExcused);
                    dto.AttendanceRate = enrolledCount > 0
                        ? Math.Round(dto.AttendedCount * 100.0 / enrolledCount, 1)
                        : 0;

                    dto.Students = records.Select(r =>
                    {
                        var (statusName, statusKey) = r.IsExcused
                            ? ("Mazeretli", Reports.ReportStatusKeys.Excused)
                            : r.IsPresent && r.IsLocationValid
                                ? ("KatÄ±ldÄ±", Reports.ReportStatusKeys.Present)
                                : r.IsPresent && !r.IsLocationValid
                                    ? ("SÄ±nÄ±f DÄ±ÅŸÄ±nda", Reports.ReportStatusKeys.OutOfClass)
                                    : ("KatÄ±lmadÄ±", Reports.ReportStatusKeys.Absent);
                        return new ExamStudentAttendanceDto
                        {
                            StudentNumber = r.Student?.StudentNumber ?? "",
                            StudentName = r.Student != null ? $"{r.Student.FirstName} {r.Student.LastName}" : "",
                            IsPresent = r.IsPresent,
                            AttendanceTime = r.Timestamp != default
                                ? _timeService.ToLocalTime(r.Timestamp).ToString("o")
                                : null,
                            Status = statusName,
                            StatusKey = statusKey,
                            IsLocationValid = r.IsLocationValid,
                            DistanceFromClassroom = r.DistanceFromClassroom.HasValue
                                ? (double)r.DistanceFromClassroom.Value
                                : null,
                            IsExcused = r.IsExcused,
                            ExcuseReason = r.Excuse?.Reason,
                            ExcuseStatus = r.Excuse?.Status.ToString(),
                            MarkSource = r.MarkSource.ToString(),
                        };
                    }).OrderBy(s => s.StudentNumber).ToList();
                }

                result.Add(dto);
            }

            return result;
        }
    }
}
