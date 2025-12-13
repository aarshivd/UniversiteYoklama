using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public partial class ReportService
    {
        public async Task<AdminAttendanceReportDto> GetAdminDashboardReportAsync(
            ReportFilterDto? filter = null, int? departmentId = null)
        {
            var coursesQuery = _context.Courses.Include(c => c.StudentCourses).AsQueryable();

            if (filter?.DepartmentId.HasValue == true)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == filter.DepartmentId);
            }

            var courses = await coursesQuery.Where(c => c.IsActive).ToListAsync();

            // Ders tiplerini say
            var theoreticalCourses = courses.Count(c => c.CourseType == "Theoretical");
            var practicalCourses = courses.Count(c => c.CourseType == "Practical");
            var bothTypeCourses = courses.Count(c => c.CourseType == "Both");

            // Oturumları getir
            var sessionsQuery = _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .Include(s => s.Classroom)
                .Where(s => courses.Select(c => c.Id).Contains(s.CourseId));

            if (filter != null)
            {
                if (filter.StartDate.HasValue)
                    sessionsQuery = sessionsQuery.Where(s => s.StartTime >= filter.StartDate.Value);
                if (filter.EndDate.HasValue)
                    sessionsQuery = sessionsQuery.Where(s => s.StartTime <= filter.EndDate.Value);
            }

            var sessions = await sessionsQuery.ToListAsync();

            // Oturum tiplerine göre ayır
            var theoreticalSessions = sessions.Count(s => s.SessionType == "Theoretical");
            var practicalSessions = sessions.Count(s => s.SessionType == "Practical");

            // Template ve Single oturumları say
            var templateBasedSessions = 0;
            var singleBasedSessions = 0;

            foreach (var session in sessions)
            {
                var course = courses.FirstOrDefault(c => c.Id == session.CourseId);
                if (course != null)
                {
                    var source = DetermineSessionSource(session, course);
                    if (source == "Template") templateBasedSessions++;
                    else if (source == "Single") singleBasedSessions++;
                }
            }

            // Öğrenci ve öğretmen sayıları
            var totalStudents = await _context.StudentCourses
                .Where(sc => courses.Select(c => c.Id).Contains(sc.CourseId) && sc.IsActive)
                .Select(sc => sc.StudentId)
                .Distinct()
                .CountAsync();

            var totalTeachers = courses.Select(c => c.TeacherId).Distinct().Count();

            // Katılım hesaplamaları
            var totalPossibleAttendance = 0;
            var totalActualAttendance = sessions.Sum(s => s.AttendanceRecords.Count);

            foreach (var course in courses)
            {
                var courseStudentCount = course.StudentCourses.Count(sc => sc.IsActive);
                var courseSessions = sessions.Count(s => s.CourseId == course.Id);
                totalPossibleAttendance += courseStudentCount * courseSessions;
            }

            var overallAttendanceRate = totalPossibleAttendance > 0 ?
                (double)totalActualAttendance / totalPossibleAttendance * 100 : 0;

            // Sınıf kullanım istatistikleri
            var classroomStats = new List<ClassroomStatisticDto>();
            var classroomGroups = sessions.GroupBy(s => s.ClassroomId);

            foreach (var group in classroomGroups)
            {
                var classroom = group.First().Classroom;
                if (classroom != null)
                {
                    var classroomSessions = group.ToList();
                    var avgAttendance = classroomSessions.Any() ?
                        classroomSessions.Average(s => s.AttendanceRecords.Count) : 0;

                    classroomStats.Add(new ClassroomStatisticDto
                    {
                        ClassroomId = classroom.Id,
                        ClassroomName = classroom.Name,
                        BuildingName = classroom.BuildingName,
                        TotalSessions = classroomSessions.Count,
                        TheoreticalSessions = classroomSessions.Count(s => s.SessionType == "Theoretical"),
                        PracticalSessions = classroomSessions.Count(s => s.SessionType == "Practical"),
                        AverageAttendance = Math.Round(avgAttendance, 2),
                        UtilizationRate = Math.Round((double)classroomSessions.Count / sessions.Count * 100, 2)
                    });
                }
            }

            // Departman istatistikleri
            var departmentStats = new List<DepartmentStatisticDto>();
            var departmentGroups = courses.Where(c => c.DepartmentId.HasValue)
                .GroupBy(c => c.DepartmentId.Value);

            foreach (var deptGroup in departmentGroups)
            {
                var department = await _context.Departments.FindAsync(deptGroup.Key);
                if (department != null)
                {
                    var deptCourses = deptGroup.ToList();
                    var deptSessions = sessions.Where(s => deptCourses.Select(c => c.Id).Contains(s.CourseId)).ToList();
                    var deptStudents = await _context.StudentCourses
                        .Where(sc => deptCourses.Select(c => c.Id).Contains(sc.CourseId) && sc.IsActive)
                        .Select(sc => sc.StudentId)
                        .Distinct()
                        .CountAsync();

                    var deptPossible = 0;
                    foreach (var course in deptCourses)
                    {
                        var courseStudentCount = course.StudentCourses.Count(sc => sc.IsActive);
                        var courseSessions = deptSessions.Count(s => s.CourseId == course.Id);
                        deptPossible += courseStudentCount * courseSessions;
                    }

                    var deptActual = deptSessions.Sum(s => s.AttendanceRecords.Count);
                    var deptAttendanceRate = deptPossible > 0 ?
                        (double)deptActual / deptPossible * 100 : 0;

                    departmentStats.Add(new DepartmentStatisticDto
                    {
                        DepartmentId = department.Id,
                        DepartmentName = department.Name,
                        TotalCourses = deptCourses.Count,
                        TotalStudents = deptStudents,
                        TotalSessions = deptSessions.Count,
                        AverageAttendanceRate = Math.Round(deptAttendanceRate, 2)
                    });
                }
            }

            return new AdminAttendanceReportDto
            {
                ReportDate = DateTime.Now,
                TotalCourses = courses.Count,
                TotalTheoreticalCourses = theoreticalCourses,
                TotalPracticalCourses = practicalCourses,
                TotalBothTypeCourses = bothTypeCourses,
                TotalSessions = sessions.Count,
                TotalTheoreticalSessions = theoreticalSessions,
                TotalPracticalSessions = practicalSessions,
                TemplateBasedSessions = templateBasedSessions,
                SingleBasedSessions = singleBasedSessions,
                TotalStudents = totalStudents,
                TotalTeachers = totalTeachers,
                OverallAttendanceRate = Math.Round(overallAttendanceRate, 2),
                ClassroomStatistics = classroomStats.OrderByDescending(c => c.TotalSessions).ToList(),
                DepartmentStatistics = departmentStats.OrderByDescending(d => d.TotalCourses).ToList()
            };
        }

        public async Task<List<DepartmentReportDto>> GetDepartmentReportsAsync(
            ReportFilterDto? filter = null)
        {
            var departments = await _context.Departments
                .Include(d => d.Courses)
                    .ThenInclude(c => c.StudentCourses)
                .Where(d => d.IsActive)
                .ToListAsync();

            var reports = new List<DepartmentReportDto>();

            foreach (var dept in departments)
            {
                var deptCourses = dept.Courses.Where(c => c.IsActive).ToList();
                if (!deptCourses.Any()) continue;

                var sessionsQuery = _context.AttendanceSessions
                    .Include(s => s.AttendanceRecords)
                    .Where(s => deptCourses.Select(c => c.Id).Contains(s.CourseId));

                if (filter != null)
                {
                    if (filter.StartDate.HasValue)
                        sessionsQuery = sessionsQuery.Where(s => s.StartTime >= filter.StartDate.Value);
                    if (filter.EndDate.HasValue)
                        sessionsQuery = sessionsQuery.Where(s => s.StartTime <= filter.EndDate.Value);
                }

                var sessions = await sessionsQuery.ToListAsync();

                var totalStudents = deptCourses
                    .SelectMany(c => c.StudentCourses)
                    .Where(sc => sc.IsActive)
                    .Select(sc => sc.StudentId)
                    .Distinct()
                    .Count();

                var totalPossible = 0;
                foreach (var course in deptCourses)
                {
                    var courseStudentCount = course.StudentCourses.Count(sc => sc.IsActive);
                    var courseSessions = sessions.Count(s => s.CourseId == course.Id);
                    totalPossible += courseStudentCount * courseSessions;
                }

                var totalActual = sessions.Sum(s => s.AttendanceRecords.Count);
                var attendanceRate = totalPossible > 0 ?
                    (double)totalActual / totalPossible * 100 : 0;

                reports.Add(new DepartmentReportDto
                {
                    DepartmentId = dept.Id,
                    DepartmentName = dept.Name,
                    TotalCourses = deptCourses.Count,
                    TotalStudents = totalStudents,
                    TotalSessions = sessions.Count,
                    TotalAttendanceRecords = totalActual,
                    AverageAttendanceRate = Math.Round(attendanceRate, 2)
                });
            }

            return reports.OrderByDescending(r => r.TotalCourses).ToList();
        }

        public async Task<List<CourseStatDto>> GetAllCoursesStatisticsAsync(ReportFilterDto? filter = null)
        {
            var coursesQuery = _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.StudentCourses)
                .AsQueryable();

            if (filter?.DepartmentId.HasValue == true)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == filter.DepartmentId);
            }

            var courses = await coursesQuery.Where(c => c.IsActive).ToListAsync();
            var courseStats = new List<CourseStatDto>();

            foreach (var course in courses)
            {
                var sessionsQuery = _context.AttendanceSessions
                    .Include(s => s.AttendanceRecords)
                    .Where(s => s.CourseId == course.Id);

                if (filter != null)
                {
                    if (filter.StartDate.HasValue)
                        sessionsQuery = sessionsQuery.Where(s => s.StartTime >= filter.StartDate.Value);
                    if (filter.EndDate.HasValue)
                        sessionsQuery = sessionsQuery.Where(s => s.StartTime <= filter.EndDate.Value);
                }

                var sessions = await sessionsQuery.ToListAsync();
                var theoreticalSessions = sessions.Where(s => s.SessionType == "Theoretical").ToList();
                var practicalSessions = sessions.Where(s => s.SessionType == "Practical").ToList();

                var studentCount = course.StudentCourses.Count(sc => sc.IsActive);
                var totalPossible = studentCount * sessions.Count;
                var totalActual = sessions.Sum(s => s.AttendanceRecords.Count);
                var attendanceRate = totalPossible > 0 ? (double)totalActual / totalPossible * 100 : 0;

                var theoreticalPossible = studentCount * theoreticalSessions.Count;
                var theoreticalActual = theoreticalSessions.Sum(s => s.AttendanceRecords.Count);
                var theoreticalRate = theoreticalPossible > 0 ? (double)theoreticalActual / theoreticalPossible * 100 : 0;

                var practicalPossible = studentCount * practicalSessions.Count;
                var practicalActual = practicalSessions.Sum(s => s.AttendanceRecords.Count);
                var practicalRate = practicalPossible > 0 ? (double)practicalActual / practicalPossible * 100 : 0;

                // Risk altındaki öğrencileri hesapla
                var studentsAtRisk = 0;
                var enrolledStudents = course.StudentCourses.Where(sc => sc.IsActive).ToList();
                var enrolledStudentIds = enrolledStudents.Select(sc => sc.StudentId).ToList();
                var allStudentRecords = await _context.AttendanceRecords
                    .Where(ar => enrolledStudentIds.Contains(ar.StudentId) &&
                                sessions.Select(s => s.Id).Contains(ar.SessionId))
                    .ToListAsync();

                foreach (var sc in enrolledStudents)
                {
                    var studentRecords = allStudentRecords.Where(ar => ar.StudentId == sc.StudentId).ToList();
                    var missedTheoretical = theoreticalSessions.Count -
                        studentRecords.Count(ar => theoreticalSessions.Any(s => s.Id == ar.SessionId));
                    var missedPractical = practicalSessions.Count -
                        studentRecords.Count(ar => practicalSessions.Any(s => s.Id == ar.SessionId));

                    var tStatus = GetRiskStatus(missedTheoretical, course.TheoreticalAbsenceLimit);
                    var pStatus = GetRiskStatus(missedPractical, course.PracticalAbsenceLimit);

                    if (tStatus != "Güvenli" || pStatus != "Güvenli")
                        studentsAtRisk++;
                }

                courseStats.Add(new CourseStatDto
                {
                    CourseId = course.Id,
                    CourseCode = course.CourseCode,
                    CourseName = course.CourseName,
                    CourseType = course.CourseType,
                    TeacherName = course.Teacher != null ? $"{course.Teacher.FirstName} {course.Teacher.LastName}" : "Bilinmiyor",
                    TotalSessions = sessions.Count,
                    TheoreticalSessions = theoreticalSessions.Count,
                    PracticalSessions = practicalSessions.Count,
                    AttendanceRate = Math.Round(attendanceRate, 2),
                    TheoreticalAttendanceRate = Math.Round(theoreticalRate, 2),
                    PracticalAttendanceRate = Math.Round(practicalRate, 2),
                    StudentCount = studentCount,
                    StudentsAtRisk = studentsAtRisk
                });
            }

            return courseStats.OrderByDescending(c => c.TotalSessions).ToList();
        }

        public async Task<List<DetailedCourseReportDto>> GetDetailedAdminCoursesReportAsync(
            ReportFilterDto? filter = null, int? departmentId = null)
        {
            var coursesQuery = _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.StudentCourses)
                .Include(c => c.SessionTemplates)
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions)
                    .ThenInclude(ss => ss.Classroom)
                .AsQueryable();

            if (filter?.DepartmentId.HasValue == true)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == filter.DepartmentId);
            }

            var courses = await coursesQuery.Where(c => c.IsActive).ToListAsync();
            var detailedReports = new List<DetailedCourseReportDto>();

            foreach (var course in courses)
            {
                var sessionsQuery = _context.AttendanceSessions
                    .Include(s => s.AttendanceRecords)
                    .Include(s => s.Classroom)
                    .Where(s => s.CourseId == course.Id);

                if (filter != null)
                {
                    if (filter.StartDate.HasValue)
                        sessionsQuery = sessionsQuery.Where(s => s.StartTime >= filter.StartDate.Value);
                    if (filter.EndDate.HasValue)
                        sessionsQuery = sessionsQuery.Where(s => s.StartTime <= filter.EndDate.Value);
                }

                var sessions = await sessionsQuery.OrderByDescending(s => s.StartTime).ToListAsync();
                var enrolledStudents = course.StudentCourses.Where(sc => sc.IsActive).ToList();

                var theoreticalSessions = sessions.Where(s => s.SessionType == "Theoretical").ToList();
                var practicalSessions = sessions.Where(s => s.SessionType == "Practical").ToList();

                var totalPossible = enrolledStudents.Count * sessions.Count;
                var totalAttended = sessions.Sum(s => s.AttendanceRecords.Count);
                var overallAbsenceRate = totalPossible > 0 ? (1 - (double)totalAttended / totalPossible) * 100 : 0;

                var theoreticalPossible = enrolledStudents.Count * theoreticalSessions.Count;
                var theoreticalAttended = theoreticalSessions.Sum(s => s.AttendanceRecords.Count);
                var theoreticalAbsenceRate = theoreticalPossible > 0 ? (1 - (double)theoreticalAttended / theoreticalPossible) * 100 : 0;

                var practicalPossible = enrolledStudents.Count * practicalSessions.Count;
                var practicalAttended = practicalSessions.Sum(s => s.AttendanceRecords.Count);
                var practicalAbsenceRate = practicalPossible > 0 ? (1 - (double)practicalAttended / practicalPossible) * 100 : 0;

                var studentsAtRisk = 0;
                var theoreticalRisk = 0;
                var practicalRisk = 0;

                var enrolledStudentIds = enrolledStudents.Select(sc => sc.StudentId).ToList();
                var allStudentRecordsForCourse = await _context.AttendanceRecords
                    .Where(ar => enrolledStudentIds.Contains(ar.StudentId) &&
                                sessions.Select(s => s.Id).Contains(ar.SessionId))
                    .ToListAsync();

                foreach (var sc in enrolledStudents)
                {
                    var studentRecords = allStudentRecordsForCourse.Where(ar => ar.StudentId == sc.StudentId).ToList();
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
                    var sessionReport = await GetDetailedSessionReportAsync(session.Id);
                    sessionReports.Add(sessionReport);
                }

                detailedReports.Add(new DetailedCourseReportDto
                {
                    CourseId = course.Id,
                    CourseCode = course.CourseCode,
                    CourseName = course.CourseName,
                    CourseType = course.CourseType,
                    TeacherId = course.TeacherId,
                    TeacherName = course.Teacher != null ? $"{course.Teacher.FirstName} {course.Teacher.LastName}" : "Bilinmiyor",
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

            return detailedReports;
        }

        public async Task<List<StudentSummaryDto>> GetStudentsAtRiskAsync(
            double minAttendancePercentage = 70.0, int? departmentId = null)
        {
            var students = await _context.Users
                .Include(u => u.StudentCourses)
                    .ThenInclude(sc => sc.Course)
                .Where(u => u.UserType == "Student")
                .ToListAsync();

            var riskStudents = new List<StudentSummaryDto>();

            foreach (var student in students)
            {
                var activeCourses = student.StudentCourses.Where(sc => sc.IsActive).ToList();
                if (!activeCourses.Any()) continue;

                int totalSessions = 0;
                int attendedSessions = 0;
                bool hasRisk = false;

                foreach (var sc in activeCourses)
                {
                    var sessions = await _context.AttendanceSessions
                        .Where(s => s.CourseId == sc.CourseId)
                        .ToListAsync();

                    var studentRecords = await _context.AttendanceRecords
                        .Where(ar => ar.StudentId == student.Id &&
                                    sessions.Select(s => s.Id).Contains(ar.SessionId))
                        .CountAsync();

                    totalSessions += sessions.Count;
                    attendedSessions += studentRecords;

                    var attendancePercentage = sessions.Count > 0 ?
                        (double)studentRecords / sessions.Count * 100 : 0;

                    if (attendancePercentage < minAttendancePercentage)
                        hasRisk = true;
                }

                if (hasRisk && totalSessions > 0)
                {
                    var overallPercentage = (double)attendedSessions / totalSessions * 100;
                    var lastAttendance = await _context.AttendanceRecords
                        .Where(ar => ar.StudentId == student.Id)
                        .OrderByDescending(ar => ar.Timestamp)
                        .Select(ar => ar.Timestamp)
                        .FirstOrDefaultAsync();

                    riskStudents.Add(new StudentSummaryDto
                    {
                        StudentId = student.Id,
                        StudentName = $"{student.FirstName} {student.LastName}",
                        StudentNumber = student.StudentNumber ?? "",
                        AttendedSessions = attendedSessions,
                        TotalSessions = totalSessions,
                        AttendancePercentage = Math.Round(overallPercentage, 2),
                        AttendedTheoreticalSessions = 0,
                        TotalTheoreticalSessions = 0,
                        TheoreticalAttendancePercentage = 0,
                        AttendedPracticalSessions = 0,
                        TotalPracticalSessions = 0,
                        PracticalAttendancePercentage = 0,
                        Status = overallPercentage < 50 ? "Kritik" : "Risk",
                        LastAttendance = lastAttendance,
                        IsAtRisk = true,
                        RiskType = "Both"
                    });
                }
            }

            return riskStudents.OrderBy(s => s.AttendancePercentage).ToList();
        }

        public async Task<TeacherRiskSummaryDto> GetAdminRiskSummaryAsync(
            ReportFilterDto? filter = null, int? departmentId = null)
        {
            var courses = await _context.Courses
                .Include(c => c.StudentCourses)
                    .ThenInclude(sc => sc.Student)
                .Where(c => c.IsActive)
                .ToListAsync();

            var courseRisks = new List<CourseRiskAnalysisDto>();
            var allRiskStudents = new HashSet<int>();

            foreach (var course in courses)
            {
                var riskAnalysis = await GetCourseRiskAnalysisAsync(course.Id, filter);
                courseRisks.Add(riskAnalysis);

                foreach (var student in riskAnalysis.RiskStudents)
                {
                    allRiskStudents.Add(student.StudentId);
                }
            }

            var totalStudents = await _context.StudentCourses
                .Where(sc => sc.IsActive)
                .Select(sc => sc.StudentId)
                .Distinct()
                .CountAsync();

            return new TeacherRiskSummaryDto
            {
                TeacherId = 0,
                TotalCourses = courses.Count,
                TotalStudents = totalStudents,
                TotalRiskStudents = allRiskStudents.Count,
                CourseRisks = courseRisks
            };
        }

        public async Task<List<AdminCourseOverviewDto>> GetAdminCoursesOverviewAsync()
        {
            var courses = await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.Department)
                .Include(c => c.StudentCourses.Where(sc => sc.IsActive))
                .Include(c => c.AttendanceSessions)
                .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                .Where(c => c.IsActive)
                .OrderBy(c => c.CourseName)
                .ToListAsync();

            return courses.Select(c => new AdminCourseOverviewDto
            {
                CourseId = c.Id,
                CourseCode = c.CourseCode,
                CourseName = c.CourseName,
                TeacherName = $"{c.Teacher.FirstName} {c.Teacher.LastName}",
                DepartmentName = c.Department?.Name ?? "Belirtilmemiş",
                CourseType = DetermineCourseType(c),
                EnrolledStudentsCount = c.StudentCourses.Count(sc => sc.IsActive),
                TotalSessionsCount = c.AttendanceSessions.Count,
                CompletedSessionsCount = c.AttendanceSessions.Count(s => !s.IsActive || s.EndTime < DateTime.Now)
            }).ToList();
        }

        public async Task<List<CourseSessionSummaryDto>> GetCourseSessionsSummaryAsync(int courseId)
        {
            var course = await _context.Courses
                .Include(c => c.AttendanceSessions)
                    .ThenInclude(s => s.Classroom)
                .Include(c => c.AttendanceSessions)
                    .ThenInclude(s => s.AttendanceRecords)
                .Include(c => c.StudentCourses.Where(sc => sc.IsActive))
                .FirstOrDefaultAsync(c => c.Id == courseId);

            if (course == null)
                throw new ArgumentException("Ders bulunamadı");

            var enrolledCount = course.StudentCourses.Count(sc => sc.IsActive);

            var sessions = course.AttendanceSessions
                .OrderByDescending(s => s.StartTime)
                .Select(s => new CourseSessionSummaryDto
                {
                    SessionId = s.Id,
                    CourseName = course.CourseName,
                    SessionDate = s.StartTime.Date,
                    StartTime = s.StartTime.ToString("HH:mm"),
                    EndTime = s.EndTime.ToString("HH:mm"),
                    AttendanceStartTime = s.StartTime,
                    AttendanceEndTime = s.EndTime,
                    AttendedStudentsCount = s.AttendanceRecords.Count(r => r.IsPresent),
                    EnrolledStudentsCount = enrolledCount,
                    SessionType = s.SessionType,
                    ClassroomName = s.Classroom?.Name ?? "Belirtilmemiş",
                    BuildingName = s.Classroom?.BuildingName ?? "",
                    IsCompleted = !s.IsActive || s.EndTime < DateTime.Now
                })
                .ToList();

            return sessions;
        }

        public async Task<SessionReportDto> GetSessionReportAsync(int sessionId)
        {
            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(s => s.Classroom)
                .Include(s => s.AttendanceRecords)
                .FirstOrDefaultAsync(s => s.Id == sessionId);

            if (session == null)
                throw new ArgumentException("Oturum bulunamadı.");

            var enrolledCount = await _context.StudentCourses
                .CountAsync(sc => sc.CourseId == session.CourseId && sc.IsActive);

            return new SessionReportDto
            {
                SessionId = session.Id,
                SessionCode = session.SessionCode,
                SessionType = session.SessionType ?? "Unknown",
                SessionDate = session.StartTime,
                StartTime = session.StartTime,
                EndTime = session.EndTime,
                CourseId = session.CourseId,
                CourseName = session.Course.CourseName,
                CourseCode = session.Course.CourseCode,
                TeacherName = session.Course.Teacher != null ? $"{session.Course.Teacher.FirstName} {session.Course.Teacher.LastName}" : "Bilinmiyor",
                ClassroomId = session.ClassroomId,
                ClassroomName = session.Classroom?.Name ?? "Bilinmeyen",
                BuildingName = session.Classroom?.BuildingName ?? "Bilinmeyen",
                TotalEnrolled = enrolledCount,
                TotalPresent = session.AttendanceRecords.Count,
                TotalAbsent = enrolledCount - session.AttendanceRecords.Count,
                AttendanceRate = enrolledCount > 0 ?
                    Math.Round((double)session.AttendanceRecords.Count / enrolledCount * 100, 2) : 0,
                ValidLocationCount = session.AttendanceRecords.Count(ar => ar.IsLocationValid),
                InvalidLocationCount = session.AttendanceRecords.Count(ar => !ar.IsLocationValid)
            };
        }

        public async Task<DetailedSessionReportDto> GetDetailedSessionReportAsync(int sessionId)
        {
            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(s => s.Course)
                    .ThenInclude(c => c.StudentCourses)
                        .ThenInclude(sc => sc.Student)
                .Include(s => s.Classroom)
                .Include(s => s.AttendanceRecords)
                    .ThenInclude(ar => ar.Student)
                .FirstOrDefaultAsync(s => s.Id == sessionId);

            if (session == null)
                throw new ArgumentException("Oturum bulunamadı.");

            var enrolledStudents = session.Course.StudentCourses
                .Where(sc => sc.IsActive)
                .Select(sc => sc.Student)
                .ToList();

            var attendanceList = new List<SessionStudentAttendanceDto>();

            var totalSessionsForType = await _context.AttendanceSessions
                .CountAsync(s => s.CourseId == session.CourseId && s.SessionType == session.SessionType);

            var studentIds = enrolledStudents.Select(s => s.Id).ToList();
            var studentAttendanceCounts = await _context.AttendanceRecords
                .Where(ar => studentIds.Contains(ar.StudentId) &&
                             ar.Session.CourseId == session.CourseId &&
                             ar.Session.SessionType == session.SessionType)
                .GroupBy(ar => ar.StudentId)
                .Select(g => new { StudentId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.StudentId, x => x.Count);

            foreach (var student in enrolledStudents)
            {
                var record = session.AttendanceRecords
                    .FirstOrDefault(ar => ar.StudentId == student.Id);

                studentAttendanceCounts.TryGetValue(student.Id, out var attendedCount);
                var studentMissedCount = totalSessionsForType - attendedCount;

                var absenceLimit = session.SessionType == "Theoretical" ?
                    session.Course.TheoreticalAbsenceLimit :
                    session.Course.PracticalAbsenceLimit;

                var isAtRisk = absenceLimit.HasValue && studentMissedCount >= absenceLimit.Value - 1;

                attendanceList.Add(new SessionStudentAttendanceDto
                {
                    StudentId = student.Id,
                    StudentName = $"{student.FirstName} {student.LastName}",
                    StudentNumber = student.StudentNumber ?? "",
                    CheckinTime = record?.Timestamp,
                    IsPresent = record != null,
                    IsValidLocation = record?.IsLocationValid,
                    DistanceFromClassroom = record != null && record.DistanceFromClassroom.HasValue ? (double?)record.DistanceFromClassroom.Value : null,
                    AttendanceStatus = record != null ?
                        (record.IsLocationValid ? "Var" : "Sınıf Dışı") : "Yok",
                    NotAttendedReason = record == null ? "Yoklama alınmadı" : null,
                    IsAtRiskInCourse = isAtRisk,
                    TotalAbsencesInCourse = studentMissedCount
                });
            }

            return new DetailedSessionReportDto
            {
                SessionId = session.Id,
                SessionCode = session.SessionCode,
                SessionType = session.SessionType ?? "Unknown",
                SessionDate = session.StartTime,
                StartTime = session.StartTime,
                EndTime = session.EndTime,
                CourseId = session.CourseId,
                CourseName = session.Course.CourseName,
                CourseCode = session.Course.CourseCode,
                TeacherName = session.Course.Teacher != null ? $"{session.Course.Teacher.FirstName} {session.Course.Teacher.LastName}" : "Bilinmiyor",
                ClassroomId = session.ClassroomId,
                ClassroomName = session.Classroom?.Name ?? "Bilinmeyen",
                BuildingName = session.Classroom?.BuildingName ?? "Bilinmeyen",
                TotalEnrolled = enrolledStudents.Count,
                TotalPresent = session.AttendanceRecords.Count,
                TotalAbsent = enrolledStudents.Count - session.AttendanceRecords.Count,
                AttendanceRate = enrolledStudents.Count > 0 ?
                    Math.Round((double)session.AttendanceRecords.Count / enrolledStudents.Count * 100, 2) : 0,
                ValidLocationCount = session.AttendanceRecords.Count(ar => ar.IsLocationValid),
                InvalidLocationCount = session.AttendanceRecords.Count(ar => !ar.IsLocationValid),
                StudentsAttendance = attendanceList.OrderBy(s => s.StudentName).ToList()
            };
        }

        public async Task<CourseRiskAnalysisDto> GetCourseRiskAnalysisAsync(
            int courseId, ReportFilterDto? filter = null)
        {
            var course = await _context.Courses
                .Include(c => c.StudentCourses)
                    .ThenInclude(sc => sc.Student)
                .FirstOrDefaultAsync(c => c.Id == courseId);

            if (course == null)
                throw new ArgumentException("Ders bulunamadı.");

            var sessionsQuery = _context.AttendanceSessions
                .Where(s => s.CourseId == courseId);

            if (filter != null)
            {
                if (filter.StartDate.HasValue)
                    sessionsQuery = sessionsQuery.Where(s => s.StartTime >= filter.StartDate.Value);
                if (filter.EndDate.HasValue)
                    sessionsQuery = sessionsQuery.Where(s => s.StartTime <= filter.EndDate.Value);
            }

            var sessions = await sessionsQuery.ToListAsync();
            var theoreticalSessions = sessions.Where(s => s.SessionType == "Theoretical").ToList();
            var practicalSessions = sessions.Where(s => s.SessionType == "Practical").ToList();

            var riskStudents = new List<RiskStudentDto>();
            var enrolledStudents = course.StudentCourses.Where(sc => sc.IsActive).ToList();
            var enrolledStudentIds = enrolledStudents.Select(sc => sc.StudentId).ToList();

            var allStudentRecords = await _context.AttendanceRecords
                .Where(ar => enrolledStudentIds.Contains(ar.StudentId) &&
                             sessions.Select(s => s.Id).Contains(ar.SessionId))
                .ToListAsync();

            foreach (var sc in enrolledStudents)
            {
                var student = sc.Student;
                var studentRecords = allStudentRecords.Where(ar => ar.StudentId == student.Id).ToList();

                var attendedTheoretical = studentRecords.Count(ar =>
                    theoreticalSessions.Any(s => s.Id == ar.SessionId));
                var attendedPractical = studentRecords.Count(ar =>
                    practicalSessions.Any(s => s.Id == ar.SessionId));

                var missedTheoretical = theoreticalSessions.Count - attendedTheoretical;
                var missedPractical = practicalSessions.Count - attendedPractical;

                var theoreticalStatus = GetRiskStatus(missedTheoretical, course.TheoreticalAbsenceLimit);
                var practicalStatus = GetRiskStatus(missedPractical, course.PracticalAbsenceLimit);

                if (theoreticalStatus != "Güvenli" || practicalStatus != "Güvenli")
                {
                    riskStudents.Add(new RiskStudentDto
                    {
                        StudentId = student.Id,
                        StudentName = $"{student.FirstName} {student.LastName}",
                        StudentNumber = student.StudentNumber ?? "",
                        CourseId = courseId,
                        CourseName = course.CourseName,
                        TheoreticalAbsences = missedTheoretical,
                        PracticalAbsences = missedPractical,
                        TheoreticalLimit = course.TheoreticalAbsenceLimit,
                        PracticalLimit = course.PracticalAbsenceLimit,
                        TheoreticalRiskLevel = theoreticalStatus,
                        PracticalRiskLevel = practicalStatus,
                        OverallRiskLevel = (theoreticalStatus == "Kritik" || practicalStatus == "Kritik") ?
                            "Kritik" : "Risk",
                        LastAttendanceDate = studentRecords.Any() ?
                            studentRecords.Max(ar => ar.Timestamp) : null
                    });
                }
            }

            return new CourseRiskAnalysisDto
            {
                CourseId = courseId,
                CourseName = course.CourseName,
                CourseCode = course.CourseCode,
                TotalEnrolledStudents = enrolledStudents.Count,
                StudentsAtRisk = riskStudents.Count,
                StudentsAtCriticalRisk = riskStudents.Count(s => s.OverallRiskLevel == "Kritik"),
                RiskPercentage = enrolledStudents.Count > 0 ?
                    Math.Round((double)riskStudents.Count / enrolledStudents.Count * 100, 2) : 0,
                RiskStudents = riskStudents.OrderByDescending(s => s.OverallRiskLevel)
                    .ThenByDescending(s => s.TheoreticalAbsences + s.PracticalAbsences)
                    .ToList()
            };
        }

        public async Task<List<RiskStudentDto>> GetAllRiskStudentsAsync(
            ReportFilterDto? filter = null)
        {
            var allRiskStudents = new List<RiskStudentDto>();
            var courses = await _context.Courses
                .Include(c => c.StudentCourses)
                .Where(c => c.IsActive)
                .ToListAsync();

            foreach (var course in courses)
            {
                try
                {
                    var courseRiskAnalysis = await GetCourseRiskAnalysisAsync(course.Id, filter);
                    allRiskStudents.AddRange(courseRiskAnalysis.RiskStudents);
                }
                catch
                {
                    continue;
                }
            }

            // Aynı öğrenci birden fazla derste risk altında olabilir
            return allRiskStudents
                .GroupBy(s => s.StudentId)
                .Select(g => g.OrderByDescending(s => s.OverallRiskLevel).First())
                .OrderByDescending(s => s.OverallRiskLevel)
                .ToList();
        }

        // ========================================
        // GÜNCELLENMİŞ METOD BURADA BAŞLIYOR
        // ========================================

        /// <summary>
        /// Admin ve Teacher: Oturum detaylı yoklama raporu - MESAFELERİ DAHİL EDİLMİŞ
        /// </summary>
        public async Task<SessionAttendanceReportDto> GetSessionAttendanceDetailsAsync(int sessionId)
        {
            Console.WriteLine($"[INFO] GetSessionAttendanceDetailsAsync called for sessionId: {sessionId}");

            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                    .ThenInclude(c => c.StudentCourses)
                        .ThenInclude(sc => sc.Student)
                .Include(s => s.Course.Teacher)
                .Include(s => s.Classroom)
                .Include(s => s.AttendanceRecords)
                .FirstOrDefaultAsync(s => s.Id == sessionId);

            if (session == null)
            {
                throw new ArgumentException($"Session with ID {sessionId} not found");
            }

            // Kayıtlı öğrencileri al
            var enrolledStudents = session.Course.StudentCourses
                .Where(sc => sc?.IsActive == true && sc.Student != null)
                .Select(sc => sc.Student)
                .Where(s => s != null && !string.IsNullOrEmpty(s.StudentNumber))
                .ToList() ?? new List<User>();

            if (!enrolledStudents.Any())
                return new SessionAttendanceReportDto
                {
                    SessionId = session.Id,
                    CourseName = session.Course.CourseName ?? "Unknown",
                    CourseCode = session.Course.CourseCode ?? "Unknown",
                    SessionDate = session.StartTime.Date,
                    StartTime = session.StartTime.ToString("HH:mm"),
                    EndTime = session.EndTime.ToString("HH:mm"),
                    AttendanceStartTime = session.StartTime,
                    AttendanceEndTime = session.EndTime,
                    SessionType = session.SessionType ?? "Unknown",
                    ClassroomName = session.Classroom?.Name ?? "Belirtilmemiş",
                    BuildingName = session.Classroom?.BuildingName ?? "",
                    TeacherName = $"{session.Course.Teacher.FirstName ?? ""} {session.Course.Teacher.LastName ?? ""}".Trim(),
                    StudentAttendances = new List<SessionStudentAttendanceDetailDto>()
                };

            // Tüm öğrenciler için yoklama durumlarını hazırla
            var studentAttendances = new List<SessionStudentAttendanceDetailDto>();

            // Performance optimization: Load all related data upfront
            var attendanceRecordIds = session.AttendanceRecords?
                .Where(ar => ar?.Id > 0)
                .Select(ar => ar.Id)
                .ToList() ?? new List<int>();

            // Mazeretleri yükle (sadece onaylanmış olanlar)
            var allExcuses = await _context.Excuses
                .Include(e => e.AttendanceRecord)
                .Where(e => attendanceRecordIds.Contains(e.AttendanceRecordId))
                .ToListAsync();

            // ✅ YENİ: Yoklama denemelerini yükle (mesafe bilgisi için)
            // En son denemeyi almak için OrderByDescending kullan
            var allSessionAttempts = await _context.AttendanceAttempts
                .Where(aa => aa.SessionId == sessionId)
                .ToListAsync();
            
            // Her öğrenci için en son denemeyi grupla
            var latestAttemptsPerStudent = allSessionAttempts
                .GroupBy(aa => aa.StudentId)
                .ToDictionary(
                    g => g.Key,
                    g => g.OrderByDescending(aa => aa.AttemptTime).FirstOrDefault()
                );

            foreach (var student in enrolledStudents)
            {
                var attendanceRecord = session.AttendanceRecords?
                    .FirstOrDefault(ar => ar?.StudentId == student.Id);

                // Mazeret kontrolü
                Excuse? excuse = null;
                if (attendanceRecord?.Id > 0)
                {
                    excuse = allExcuses.FirstOrDefault(e => e.AttendanceRecordId == attendanceRecord.Id);
                }

                // ✅ YENİ: Öğrencinin en son yoklama denemesini al
                latestAttemptsPerStudent.TryGetValue(student.Id, out var latestAttempt);

                var attemptCount = allSessionAttempts.Count(aa => aa.StudentId == student.Id);

                // ✅ YENİ: Mesafe bilgisini belirle (önce record'dan, yoksa attempt'ten)
                decimal? finalDistance = attendanceRecord?.DistanceFromClassroom;
                
                // Eğer record'da mesafe yoksa ama attempt'te varsa, onu kullan
                if (!finalDistance.HasValue && latestAttempt?.DistanceFromClassroom.HasValue == true)
                {
                    finalDistance = latestAttempt.DistanceFromClassroom;
                }

                // Yoklama durumunu belirle
                string attendanceStatus;
                string? failureReason = null;

                if (attendanceRecord == null)
                {
                    attendanceStatus = "Katılmadı";
                    failureReason = latestAttempt?.FailureReason ?? "Yoklamaya hiç katılmadı";
                }
                else if (attendanceRecord.IsExcused)
                {
                    attendanceStatus = "Mazeretli";
                    failureReason = null;
                }
                else if (!attendanceRecord.IsPresent)
                {
                    attendanceStatus = "Katılmadı";
                    failureReason = "Yoklamaya katılmadı";
                }
                else if (!attendanceRecord.IsLocationValid)
                {
                    attendanceStatus = "Sınıf Dışında";
                    if (finalDistance.HasValue)
                    {
                        failureReason = $"Sınıfa {finalDistance:F0}m uzaklıkta";
                    }
                    else if (latestAttempt != null && !string.IsNullOrEmpty(latestAttempt.FailureReason))
                    {
                        failureReason = latestAttempt.FailureReason;
                    }
                }
                else
                {
                    attendanceStatus = "Katıldı";
                    // ✅ YENİ: Başarılı katılımda da mesafe gösterilsin
                    if (finalDistance.HasValue)
                    {
                        failureReason = $"Sınıfa {finalDistance:F0}m mesafede";
                    }
                }

                // Son başarısız deneme nedeni (eğer yukarıda set edilmemişse)
                if (latestAttempt != null && !latestAttempt.IsSuccessful && string.IsNullOrEmpty(failureReason))
                {
                    failureReason = latestAttempt.FailureReason;
                }

                var studentName = "Unknown";
                if (!string.IsNullOrWhiteSpace(student.FirstName) || !string.IsNullOrWhiteSpace(student.LastName))
                {
                    studentName = $"{student.FirstName ?? ""} {student.LastName ?? ""}".Trim();
                }

                // ✅ YENİ: DistanceFromClassroom her zaman set ediliyor
                studentAttendances.Add(new SessionStudentAttendanceDetailDto
                {
                    StudentId = student.Id,
                    StudentNumber = student.StudentNumber ?? "Unknown",
                    StudentName = studentName,
                    IsPresent = attendanceRecord?.IsPresent ?? false,
                    AttendanceTime = attendanceRecord?.Timestamp,
                    IsLocationValid = attendanceRecord?.IsLocationValid ?? false,
                    DistanceFromClassroom = finalDistance, // ✅ Her zaman set ediliyor
                    AttendanceStatus = attendanceStatus,
                    IsExcused = attendanceRecord?.IsExcused ?? false,
                    ExcuseReason = excuse?.Reason,
                    ExcuseStatus = excuse?.Status.ToString(),
                    AttemptCount = attemptCount,
                    LastAttemptTime = latestAttempt?.AttemptTime,
                    LastFailureReason = failureReason
                });
            }

            // İstatistikleri hesapla
            var attendedCount = studentAttendances.Count(sa =>
                (sa.IsPresent && sa.IsLocationValid) || sa.IsExcused);

            var absentCount = studentAttendances.Count(sa =>
                !sa.IsPresent && !sa.IsExcused);

            var outOfClassCount = studentAttendances.Count(sa =>
                sa.IsPresent && !sa.IsLocationValid && !sa.IsExcused);

            var excusedCount = studentAttendances.Count(sa => sa.IsExcused);

            var report = new SessionAttendanceReportDto
            {
                SessionId = session.Id,
                CourseName = session.Course.CourseName ?? "Unknown",
                CourseCode = session.Course.CourseCode ?? "Unknown",
                SessionDate = session.StartTime.Date,
                StartTime = session.StartTime.ToString("HH:mm"),
                EndTime = session.EndTime.ToString("HH:mm"),
                AttendanceStartTime = session.StartTime,
                AttendanceEndTime = session.EndTime,
                SessionType = session.SessionType ?? "Unknown",
                ClassroomName = session.Classroom?.Name ?? "Belirtilmemiş",
                BuildingName = session.Classroom?.BuildingName ?? "",
                TeacherName = $"{session.Course.Teacher?.FirstName ?? ""} {session.Course.Teacher?.LastName ?? ""}".Trim(),
                EnrolledStudentsCount = enrolledStudents.Count,
                AttendedStudentsCount = attendedCount,
                AbsentStudentsCount = absentCount,
                OutOfClassStudentsCount = outOfClassCount,
                ExcusedStudentsCount = excusedCount,
                AttendanceRate = enrolledStudents.Count > 0
                    ? (double)attendedCount / enrolledStudents.Count * 100
                    : 0,
                StudentAttendances = studentAttendances
                    .OrderBy(sa => sa.StudentNumber)
                    .ToList()
            };

            Console.WriteLine($"[INFO] Report generated successfully for session {sessionId}");
            Console.WriteLine($"[INFO] Total students: {report.EnrolledStudentsCount}, Attended: {report.AttendedStudentsCount}");
            Console.WriteLine($"[INFO] Students with distance info: {studentAttendances.Count(sa => sa.DistanceFromClassroom.HasValue)}");

            return report;
        }

        /// <summary>
        /// Admin raporu (Bölüm bazlı) - Stub implementasyon
        /// </summary>
        public async Task<AdminReportDto> GetAdminReportAsync(
            DateTime? startDate, DateTime? endDate, int? departmentId = null)
        {
            return await Task.FromResult(new AdminReportDto
            {
                DepartmentId = departmentId ?? 0,
                DepartmentName = "Tüm Bölümler",
                ReportDate = DateTime.Now,
                StartDate = startDate,
                EndDate = endDate,
                TotalCourses = 0,
                TotalSessions = 0,
                TotalStudents = 0,
                TotalTeachers = 0,
                OverallAttendanceRate = 0,
                StudentsAtRisk = 0,
                CriticalRiskStudents = 0,
                CourseStats = new List<CourseStatDto>(),
                DailyAttendance = new List<DailyAttendanceDto>(),
                ClassroomStatistics = new List<DepartmentStatisticDto>()
            });
        }
    }
}