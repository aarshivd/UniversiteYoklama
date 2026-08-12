using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public partial class ReportService
    {
        public async Task<CourseAttendanceReportDto> GetCourseAttendanceReportAsync(
            int courseId, ReportFilterDto? filter = null, int? departmentId = null)
        {
            var course = await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.StudentCourses)
                    .ThenInclude(sc => sc.Student)
                .Include(c => c.SessionTemplates)
                .Include(c => c.SingleSessions)
                .FirstOrDefaultAsync(c => c.Id == courseId);

            if (course == null)
                throw new ArgumentException("Ders bulunamadı.");

            if (departmentId.HasValue && course.DepartmentId != departmentId.Value)
                throw new UnauthorizedAccessException("Bu derse erişim yetkiniz yok.");

            var (startDate, endDate, semesterId) = await ResolveSemesterDatesAsync(filter);

            var sessionsQuery = _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .Include(s => s.Classroom)
                .Where(s => s.CourseId == courseId && !s.ExamSessionId.HasValue);

            sessionsQuery = ApplySemesterFilter(sessionsQuery, startDate, endDate, semesterId);

            if (!string.IsNullOrEmpty(filter?.SessionType))
                sessionsQuery = sessionsQuery.Where(s => s.SessionType == filter.SessionType);

            var sessions = await sessionsQuery.ToListAsync();
            var enrolledStudents = course.StudentCourses.Where(sc => sc.IsActive).ToList();
            var totalStudents = enrolledStudents.Count;

            var theoreticalSessions = sessions.Where(s => s.SessionType == "Theoretical").ToList();
            var practicalSessions = sessions.Where(s => s.SessionType == "Practical").ToList();

            var templateBasedCount = 0;
            var singleBasedCount = 0;
            foreach (var session in sessions)
            {
                var source = DetermineSessionSource(session, course);
                if (source == "Template") templateBasedCount++;
                else if (source == "Single") singleBasedCount++;
            }

            var totalPossibleAttendance = totalStudents * sessions.Count;
            var totalActualAttendance = sessions.Sum(s =>
                s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
            var averageAttendance = totalPossibleAttendance > 0 ?
                (double)totalActualAttendance / totalPossibleAttendance * 100 : 0;

            var theoreticalPossible = totalStudents * theoreticalSessions.Count;
            var theoreticalActual = theoreticalSessions.Sum(s =>
                s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
            var theoreticalRate = theoreticalPossible > 0 ?
                (double)theoreticalActual / theoreticalPossible * 100 : 0;

            var practicalPossible = totalStudents * practicalSessions.Count;
            var practicalActual = practicalSessions.Sum(s =>
                s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
            var practicalRate = practicalPossible > 0 ?
                (double)practicalActual / practicalPossible * 100 : 0;

            var studentsAtRisk = 0;
            var theoreticalRiskCount = 0;
            var practicalRiskCount = 0;

            var enrolledStudentIds = enrolledStudents.Select(sc => sc.StudentId).ToList();
            var sessionIds = sessions.Select(s => s.Id).ToList();
            
            var allStudentRecords = await _context.AttendanceRecords
                .Where(ar => enrolledStudentIds.Contains(ar.StudentId) &&
                             sessionIds.Contains(ar.SessionId) &&
                             ar.IsPresent && ar.IsLocationValid)
                .ToListAsync();

            foreach (var studentCourse in enrolledStudents)
            {
                var studentRecords = allStudentRecords.Where(ar => ar.StudentId == studentCourse.StudentId).ToList();

                var missedTheoretical = theoreticalSessions.Count -
                    studentRecords.Count(ar => theoreticalSessions.Any(s => s.Id == ar.SessionId));
                var missedPractical = practicalSessions.Count -
                    studentRecords.Count(ar => practicalSessions.Any(s => s.Id == ar.SessionId));

                var theoreticalRisk = GetRiskStatus(missedTheoretical, course.TheoreticalAbsenceLimit);
                var practicalRisk = GetRiskStatus(missedPractical, course.PracticalAbsenceLimit);

                if (theoreticalRisk != "Güvenli")
                    theoreticalRiskCount++;
                if (practicalRisk != "Güvenli")
                    practicalRiskCount++;
                if (theoreticalRisk != "Güvenli" || practicalRisk != "Güvenli")
                    studentsAtRisk++;
            }

            var classroomUsages = new List<ClassroomUsageDto>();
            var classroomGroups = sessions.GroupBy(s => s.ClassroomId);
            foreach (var group in classroomGroups)
            {
                var classroom = group.First().Classroom;
                if (classroom != null)
                {
                    var classroomSessions = group.ToList();
                    var avgAttendance = classroomSessions.Any()
                        ? classroomSessions.Average(s =>
                            s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid))
                        : 0;

                    classroomUsages.Add(new ClassroomUsageDto
                    {
                        ClassroomId = classroom.Id,
                        ClassroomName = classroom.Name,
                        BuildingName = classroom.BuildingName,
                        SessionCount = group.Count(),
                        TheoreticalCount = group.Count(s => s.SessionType == "Theoretical"),
                        PracticalCount = group.Count(s => s.SessionType == "Practical"),
                        AverageAttendanceRate = Math.Round(avgAttendance, 2)
                    });
                }
            }

            var theoIds = theoreticalSessions.Select(s => s.Id).ToHashSet();
            var pracIds = practicalSessions.Select(s => s.Id).ToHashSet();
            var studentSummaries = new List<StudentSummaryDto>();

            foreach (var sc in enrolledStudents)
            {
                var student = sc.Student;
                if (student == null) continue;

                var sRecords = allStudentRecords.Where(ar => ar.StudentId == sc.StudentId).ToList();
                var attendedTheo = sRecords.Count(ar => theoIds.Contains(ar.SessionId));
                var attendedPrac = sRecords.Count(ar => pracIds.Contains(ar.SessionId));
                var totalAttended = sRecords.Count;

                var theoRate = theoreticalSessions.Count > 0
                    ? Math.Round((double)attendedTheo / theoreticalSessions.Count * 100, 2) : 0;
                var pracRate = practicalSessions.Count > 0
                    ? Math.Round((double)attendedPrac / practicalSessions.Count * 100, 2) : 0;
                var overallRate = sessions.Count > 0
                    ? Math.Round((double)totalAttended / sessions.Count * 100, 2) : 0;

                var missedTheo = theoreticalSessions.Count - attendedTheo;
                var missedPrac = practicalSessions.Count - attendedPrac;
                var tRisk = GetRiskStatus(missedTheo, course.TheoreticalAbsenceLimit);
                var pRisk = GetRiskStatus(missedPrac, course.PracticalAbsenceLimit);
                var isAtRisk = tRisk != "Güvenli" || pRisk != "Güvenli";

                string? riskType = null;
                if (tRisk != "Güvenli" && pRisk != "Güvenli") riskType = "Both";
                else if (tRisk != "Güvenli") riskType = "Theoretical";
                else if (pRisk != "Güvenli") riskType = "Practical";

                var theoRemaining = (course.TheoreticalAbsenceLimit ?? 99) - missedTheo;
                var pracRemaining = (course.PracticalAbsenceLimit ?? 99) - missedPrac;

                var worstRemaining = int.MaxValue;
                if (theoreticalSessions.Count > 0 && course.TheoreticalAbsenceLimit.HasValue) worstRemaining = Math.Min(worstRemaining, theoRemaining);
                if (practicalSessions.Count > 0 && course.PracticalAbsenceLimit.HasValue) worstRemaining = Math.Min(worstRemaining, pracRemaining);
                if (worstRemaining == int.MaxValue) worstRemaining = 99;

                var computedStatus = worstRemaining <= 0 ? "Kaldı"
                    : worstRemaining <= 2 ? "Riskli"
                    : isAtRisk ? "Risk" : "Başarılı";

                studentSummaries.Add(new StudentSummaryDto
                {
                    StudentId = sc.StudentId,
                    StudentName = $"{student.FirstName} {student.LastName}",
                    StudentNumber = student.StudentNumber ?? "",
                    AttendedSessions = totalAttended,
                    TotalSessions = sessions.Count,
                    AttendancePercentage = overallRate,
                    AttendedTheoreticalSessions = attendedTheo,
                    TotalTheoreticalSessions = theoreticalSessions.Count,
                    TheoreticalAttendancePercentage = theoRate,
                    AttendedPracticalSessions = attendedPrac,
                    TotalPracticalSessions = practicalSessions.Count,
                    PracticalAttendancePercentage = pracRate,
                    Status = computedStatus,
                    IsAtRisk = isAtRisk,
                    RiskType = riskType,
                    TheoreticalAbsenceLimit = course.TheoreticalAbsenceLimit ?? 0,
                    PracticalAbsenceLimit = course.PracticalAbsenceLimit ?? 0,
                    TheoreticalRemainingAbsences = theoRemaining,
                    PracticalRemainingAbsences = pracRemaining,
                });
            }

            return new CourseAttendanceReportDto
            {
                CourseId = courseId,
                CourseName = course.CourseName,
                CourseCode = course.CourseCode,
                CourseType = course.CourseType,
                TeacherId = course.TeacherId,
                TeacherName = course.Teacher != null
                    ? $"{course.Teacher.FirstName} {course.Teacher.LastName}"
                    : "Bilinmiyor",
                TotalSessions = sessions.Count,
                TotalTheoreticalSessions = theoreticalSessions.Count,
                TotalPracticalSessions = practicalSessions.Count,
                TemplateBasedSessions = templateBasedCount,
                SingleBasedSessions = singleBasedCount,
                TotalStudents = totalStudents,
                AverageAttendanceRate = Math.Round(averageAttendance, 2),
                TheoreticalAttendanceRate = Math.Round(theoreticalRate, 2),
                PracticalAttendanceRate = Math.Round(practicalRate, 2),
                StudentsAtRisk = studentsAtRisk,
                TheoreticalRiskCount = theoreticalRiskCount,
                PracticalRiskCount = practicalRiskCount,
                TheoreticalAbsenceLimit = course.TheoreticalAbsenceLimit,
                PracticalAbsenceLimit = course.PracticalAbsenceLimit,
                ClassroomUsages = classroomUsages,
                StudentSummaries = studentSummaries,
            };
        }

        public async Task<List<CourseAttendanceReportDto>> GetTeacherCoursesReportAsync(
            int teacherId, ReportFilterDto? filter = null, int? departmentId = null)
        {
            var coursesQuery = _context.Courses
                .Where(c => c.TeacherId == teacherId && c.IsActive && (filter != null && filter.SemesterId.HasValue ? c.SemesterId == filter.SemesterId.Value : c.Semester!.IsCurrent));

            if (departmentId.HasValue)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == departmentId.Value);
            }

            var courses = await coursesQuery.ToListAsync();

            var reports = new List<CourseAttendanceReportDto>();
            var failed = 0;
            foreach (var course in courses)
            {
                try
                {
                    var report = await GetCourseAttendanceReportAsync(course.Id, filter, departmentId);
                    reports.Add(report);
                }
                catch (Exception ex)
                {
                    failed++;
                    _logger.LogWarning(ex, "Attendance report failed for course {CourseId}, skipping.", course.Id);
                }
            }

            if (failed > 0)
                _logger.LogWarning("GetTeacherCoursesReportAsync: {FailedCount}/{TotalCount} courses failed for teacher {TeacherId}.", failed, courses.Count, teacherId);

            return reports.OrderBy(r => r.CourseName).ToList();
        }

        public async Task<List<DetailedCourseReportDto>> GetDetailedTeacherCoursesReportAsync(
            int teacherId, ReportFilterDto? filter = null, int? departmentId = null)
        {
            var coursesQuery = _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.StudentCourses)
                .Include(c => c.SessionTemplates)
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions)
                    .ThenInclude(ss => ss.Classroom)
                .Where(c => c.TeacherId == teacherId && c.IsActive && (filter != null && filter.SemesterId.HasValue ? c.SemesterId == filter.SemesterId.Value : c.Semester!.IsCurrent));

            if (departmentId.HasValue)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == departmentId.Value);
            }

            var courses = await coursesQuery.ToListAsync();
            var detailedReports = new List<DetailedCourseReportDto>();

            var (startDate, endDate, semesterId) = await ResolveSemesterDatesAsync(filter);

            foreach (var course in courses)
            {
                var sessionsQuery = _context.AttendanceSessions
                    .Include(s => s.AttendanceRecords)
                    .Include(s => s.Classroom)
                    .Where(s => s.CourseId == course.Id && !s.ExamSessionId.HasValue);

                sessionsQuery = ApplySemesterFilter(sessionsQuery, startDate, endDate, semesterId);

                var sessions = await sessionsQuery.OrderByDescending(s => s.StartTime).ToListAsync();
                var enrolledStudents = course.StudentCourses.Where(sc => sc.IsActive).ToList();

                var theoreticalSessions = sessions.Where(s => s.SessionType == "Theoretical").ToList();
                var practicalSessions = sessions.Where(s => s.SessionType == "Practical").ToList();

                var totalPossible = enrolledStudents.Count * sessions.Count;
                var totalAttended = sessions.Sum(s =>
                    s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
                var overallAbsenceRate = totalPossible > 0 ?
                    (1 - (double)totalAttended / totalPossible) * 100 : 0;

                var theoreticalPossible = enrolledStudents.Count * theoreticalSessions.Count;
                var theoreticalAttended = theoreticalSessions.Sum(s =>
                    s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
                var theoreticalAbsenceRate = theoreticalPossible > 0 ?
                    (1 - (double)theoreticalAttended / theoreticalPossible) * 100 : 0;

                var practicalPossible = enrolledStudents.Count * practicalSessions.Count;
                var practicalAttended = practicalSessions.Sum(s =>
                    s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
                var practicalAbsenceRate = practicalPossible > 0 ?
                    (1 - (double)practicalAttended / practicalPossible) * 100 : 0;

                var studentsAtRisk = 0;
                var theoreticalRisk = 0;
                var practicalRisk = 0;

                var enrolledStudentIds = enrolledStudents.Select(sc => sc.StudentId).ToList();
                var sessionIds = sessions.Select(s => s.Id).ToList();
                
                var allStudentRecordsForCourse = await _context.AttendanceRecords
                    .Where(ar => enrolledStudentIds.Contains(ar.StudentId) &&
                                sessionIds.Contains(ar.SessionId) &&
                                ar.IsPresent && ar.IsLocationValid)
                    .ToListAsync();

                foreach (var sc in enrolledStudents)
                {
                    var studentRecords = allStudentRecordsForCourse
                        .Where(ar => ar.StudentId == sc.StudentId).ToList();

                    var missedTheoretical = theoreticalSessions.Count -
                        studentRecords.Count(ar => theoreticalSessions.Any(s => s.Id == ar.SessionId));
                    var missedPractical = practicalSessions.Count -
                        studentRecords.Count(ar => practicalSessions.Any(s => s.Id == ar.SessionId));

                    var tStatus = GetRiskStatus(missedTheoretical, course.TheoreticalAbsenceLimit);
                    var pStatus = GetRiskStatus(missedPractical, course.PracticalAbsenceLimit);

                    if (tStatus != "Güvenli") theoreticalRisk++;
                    if (pStatus != "Güvenli") practicalRisk++;
                    if (tStatus != "Güvenli" || pStatus != "Güvenli") studentsAtRisk++;
                }

                var classroomUsages = new List<ClassroomUsageDto>();
                var classroomGroups = sessions.GroupBy(s => s.ClassroomId);
                foreach (var group in classroomGroups)
                {
                    var classroom = group.First().Classroom;
                    if (classroom != null)
                    {
                        classroomUsages.Add(new ClassroomUsageDto
                        {
                            ClassroomId = classroom.Id,
                            ClassroomName = classroom.Name,
                            BuildingName = classroom.BuildingName,
                            SessionCount = group.Count(),
                            TheoreticalCount = group.Count(s => s.SessionType == "Theoretical"),
                            PracticalCount = group.Count(s => s.SessionType == "Practical")
                        });
                    }
                }

                var sessionReports = new List<DetailedSessionReportDto>();
                foreach (var session in sessions)
                {
                    try
                    {
                        var sessionReport = await GetDetailedSessionReportAsync(session.Id, departmentId);
                        sessionReports.Add(sessionReport);
                    }
                    catch
                    {
                        continue;
                    }
                }

                detailedReports.Add(new DetailedCourseReportDto
                {
                    CourseId = course.Id,
                    CourseCode = course.CourseCode,
                    CourseName = course.CourseName,
                    CourseType = course.CourseType,
                    TeacherId = course.TeacherId,
                    TeacherName = course.Teacher != null
                        ? $"{course.Teacher.FirstName} {course.Teacher.LastName}"
                        : "Bilinmiyor",
                    TheoreticalAbsenceLimit = course.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = course.PracticalAbsenceLimit,
                    TotalEnrolledStudents = enrolledStudents.Count,
                    TotalSessions = sessions.Count,
                    TotalTheoreticalSessions = theoreticalSessions.Count,
                    TotalPracticalSessions = practicalSessions.Count,
                    OverallAbsenceRate = Math.Round(overallAbsenceRate, 2),
                    TheoreticalAbsenceRate = Math.Round(theoreticalAbsenceRate, 2),
                    PracticalAbsenceRate = Math.Round(practicalAbsenceRate, 2),
                    StudentsAtRiskCount = studentsAtRisk,
                    TheoreticalRiskCount = theoreticalRisk,
                    PracticalRiskCount = practicalRisk,
                    ClassroomUsages = classroomUsages,
                    Sessions = sessionReports
                });
            }

            return detailedReports.OrderBy(r => r.CourseName).ToList();
        }

        public async Task<TeacherRiskSummaryDto> GetTeacherRiskSummaryAsync(
            int teacherId, ReportFilterDto? filter = null, int? departmentId = null)
        {
            var coursesQuery = _context.Courses
                .Include(c => c.StudentCourses)
                    .ThenInclude(sc => sc.Student)
                .Where(c => c.TeacherId == teacherId && c.IsActive && (filter != null && filter.SemesterId.HasValue ? c.SemesterId == filter.SemesterId.Value : c.Semester!.IsCurrent));

            if (departmentId.HasValue)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == departmentId.Value);
            }

            var courses = await coursesQuery.ToListAsync();
            var courseRisks = new List<CourseRiskAnalysisDto>();
            var allRiskStudents = new HashSet<int>();

            foreach (var course in courses)
            {
                try
                {
                    var riskAnalysis = await GetCourseRiskAnalysisAsync(course.Id, departmentId, teacherId);
                    courseRisks.Add(riskAnalysis);

                    foreach (var student in riskAnalysis.RiskStudents)
                    {
                        allRiskStudents.Add(student.StudentId);
                    }
                }
                catch
                {
                    continue;
                }
            }

            var allRiskStudentsList = courseRisks.SelectMany(r => r.RiskStudents).ToList();

            return new TeacherRiskSummaryDto
            {
                TeacherId = teacherId,
                TotalCourses = courses.Count,
                TotalStudents = courses.Sum(c => c.StudentCourses.Count(sc => sc.IsActive)),
                TotalRiskStudents = allRiskStudents.Count,
                CriticalRiskCount = allRiskStudentsList.Count(r =>
                    r.OverallRiskLevel == AbsenceRiskLevel.Critical ||
                    r.OverallRiskLevel == AbsenceRiskLevel.Exceeded),
                HighRiskCount = allRiskStudentsList.Count(r =>
                    r.OverallRiskLevel == AbsenceRiskLevel.Warning),
                CourseRisks = courseRisks.OrderByDescending(r => r.StudentsAtRisk).ToList()
            };
        }

        public async Task<List<TeacherCourseOverviewDto>> GetTeacherCoursesOverviewAsync(
            int teacherId, int? departmentId = null)
        {
            var coursesQuery = _context.Courses
                .Include(c => c.Department)
                .Include(c => c.StudentCourses)
                .Include(c => c.AttendanceSessions)
                .Where(c => c.TeacherId == teacherId && c.IsActive);

            if (departmentId.HasValue)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == departmentId.Value);
            }

            var courses = await coursesQuery.ToListAsync();

            return courses.Select(course => new TeacherCourseOverviewDto
            {
                CourseId = course.Id,
                CourseCode = course.CourseCode,
                CourseName = course.CourseName,
                DepartmentName = course.Department?.Name ?? "Belirtilmemiş",
                CourseType = course.CourseType,
                EnrolledStudentsCount = course.StudentCourses.Count(sc => sc.IsActive),
                TotalSessionsCount = course.AttendanceSessions.Count(s => !s.ExamSessionId.HasValue),
                CompletedSessionsCount = course.AttendanceSessions.Count(s => !s.ExamSessionId.HasValue && !s.IsActive)
            }).OrderBy(c => c.CourseCode).ToList();
        }

        public async Task<List<TeacherSessionSummaryDto>> GetTeacherCourseSessionsSummaryAsync(
            int teacherId, int courseId, int? departmentId = null)
        {
            var course = await _context.Courses
                .Include(c => c.StudentCourses)
                .FirstOrDefaultAsync(c => c.Id == courseId && c.TeacherId == teacherId);

            if (course == null)
                throw new ArgumentException("Ders bulunamadı veya size ait değil.");

            if (departmentId.HasValue && course.DepartmentId != departmentId.Value)
                throw new UnauthorizedAccessException("Bu derse erişim yetkiniz yok.");

            var enrolledCount = course.StudentCourses.Count(sc => sc.IsActive);

            var sessions = await _context.AttendanceSessions
                .Include(s => s.Classroom)
                .Include(s => s.AttendanceRecords)
                .Where(s => s.CourseId == courseId)
                .OrderByDescending(s => s.StartTime)
                .ToListAsync();

            return sessions.Select(session => new TeacherSessionSummaryDto
            {
                SessionId = session.Id,
                CourseName = course.CourseName,
                CourseCode = course.CourseCode,
                SessionDate = _timeService.ToLocalTime(session.StartTime).Date,
                StartTime = _timeService.ToLocalTime(session.StartTime).ToString("HH:mm"),
                EndTime = _timeService.ToLocalTime(session.EndTime).ToString("HH:mm"),
                AttendanceStartTime = _timeService.ToLocalTime(session.StartTime),
                AttendanceEndTime = _timeService.ToLocalTime(session.EndTime),
                AttendedStudentsCount = session.AttendanceRecords
                    .Count(ar => ar.IsPresent && ar.IsLocationValid),
                EnrolledStudentsCount = enrolledCount,
                SessionType = session.ExamSessionId.HasValue ? "Exam" : (session.SessionType ?? "Theoretical"),
                ClassroomName = session.Classroom?.Name ?? "Belirtilmemiş",
                BuildingName = session.Classroom?.BuildingName ?? "",
                IsCompleted = !session.IsActive,
                ExamSessionId = session.ExamSessionId,
                ExamType = session.ExamType,
                ExamTypeName = session.ExamType switch
                {
                    "Midterm" => "Vize",
                    "Final" => "Final",
                    "Makeup" => "Bütünleme",
                    _ => session.ExamType,
                },
            }).ToList();
        }
    }
}
