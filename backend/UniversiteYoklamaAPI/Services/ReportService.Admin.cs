using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public partial class ReportService
    {
        /// <summary>
        /// Admin dashboard raporu (Teorik/Pratik ayrımı ve sınıf istatistikleri ile)
        /// Dönem bazlı filtreleme destekler
        /// </summary>
        public async Task<AdminAttendanceReportDto> GetAdminDashboardReportAsync(
            ReportFilterDto? filter = null, int? departmentId = null)
        {
            var coursesQuery = _context.Courses
                .Include(c => c.StudentCourses)
                .Where(c => c.IsActive);

            // Departman filtrelemesi
            if (departmentId.HasValue)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == departmentId.Value);
            }
            else if (filter?.DepartmentId.HasValue == true)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == filter.DepartmentId);
            }

            var courses = await coursesQuery.ToListAsync();

            // Ders tiplerini say
            var theoreticalCourses = courses.Count(c => c.CourseType == "Theoretical");
            var practicalCourses = courses.Count(c => c.CourseType == "Practical");
            var bothTypeCourses = courses.Count(c => c.CourseType == "Both");

            // Dönem tarihlerini çöz
            var (startDate, endDate, semesterId) = await ResolveSemesterDatesAsync(filter);

            // Oturumları getir
            var courseIds = courses.Select(c => c.Id).ToList();
            var sessionsQuery = _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .Include(s => s.Classroom)
                .Where(s => courseIds.Contains(s.CourseId) && !s.ExamSessionId.HasValue);

            // Dönem/tarih filtresi uygula
            sessionsQuery = ApplySemesterFilter(sessionsQuery, startDate, endDate, semesterId);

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
                .Where(sc => courseIds.Contains(sc.CourseId) && sc.IsActive)
                .Select(sc => sc.StudentId)
                .Distinct()
                .CountAsync();

            var totalTeachers = courses.Select(c => c.TeacherId).Distinct().Count();

            // Katılım hesaplamaları
            var totalPossibleAttendance = 0;
            var totalActualAttendance = sessions.Sum(s => 
                s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));

            foreach (var course in courses)
            {
                var courseStudentCount = course.StudentCourses.Count(sc => sc.IsActive);
                var courseSessions = sessions.Count(s => s.CourseId == course.Id);
                totalPossibleAttendance += courseStudentCount * courseSessions;
            }

            var overallAttendanceRate = totalPossibleAttendance > 0 ?
                (double)totalActualAttendance / totalPossibleAttendance * 100 : 0;

            // Teorik ve pratik katılım oranları
            var theoreticalSessionList = sessions.Where(s => s.SessionType == "Theoretical").ToList();
            var practicalSessionList = sessions.Where(s => s.SessionType == "Practical").ToList();

            var theoreticalPossible = 0;
            var practicalPossible = 0;
            foreach (var course in courses)
            {
                var courseStudentCount = course.StudentCourses.Count(sc => sc.IsActive);
                theoreticalPossible += courseStudentCount * theoreticalSessionList.Count(s => s.CourseId == course.Id);
                practicalPossible += courseStudentCount * practicalSessionList.Count(s => s.CourseId == course.Id);
            }

            var theoreticalActual = theoreticalSessionList.Sum(s => 
                s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
            var practicalActual = practicalSessionList.Sum(s => 
                s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));

            var theoreticalRate = theoreticalPossible > 0 ? (double)theoreticalActual / theoreticalPossible * 100 : 0;
            var practicalRate = practicalPossible > 0 ? (double)practicalActual / practicalPossible * 100 : 0;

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
                        classroomSessions.Average(s => 
                            s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid)) : 0;

                    classroomStats.Add(new ClassroomStatisticDto
                    {
                        ClassroomId = classroom.Id,
                        ClassroomName = classroom.Name,
                        BuildingName = classroom.BuildingName,
                        TotalSessions = classroomSessions.Count,
                        TheoreticalSessions = classroomSessions.Count(s => s.SessionType == "Theoretical"),
                        PracticalSessions = classroomSessions.Count(s => s.SessionType == "Practical"),
                        AverageAttendance = Math.Round(avgAttendance, 2),
                        UtilizationRate = sessions.Count > 0 
                            ? Math.Round((double)classroomSessions.Count / sessions.Count * 100, 2) 
                            : 0
                    });
                }
            }

            // Departman istatistikleri
            var departmentStats = new List<DepartmentStatisticDto>();
            var departmentGroups = courses.Where(c => c.DepartmentId.HasValue)
                .GroupBy(c => c.DepartmentId!.Value);

            foreach (var deptGroup in departmentGroups)
            {
                var department = await _context.Departments.FindAsync(deptGroup.Key);
                if (department != null)
                {
                    var deptCourses = deptGroup.ToList();
                    var deptCourseIds = deptCourses.Select(c => c.Id).ToList();
                    var deptSessions = sessions.Where(s => deptCourseIds.Contains(s.CourseId)).ToList();
                    
                    var deptStudents = await _context.StudentCourses
                        .Where(sc => deptCourseIds.Contains(sc.CourseId) && sc.IsActive)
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

                    var deptActual = deptSessions.Sum(s => 
                        s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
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

            // Günlük yoklama istatistikleri
            var dailyAttendance = sessions
                .GroupBy(s => s.StartTime.Date)
                .Select(g => new DailyAttendanceDto
                {
                    Date = g.Key,
                    TotalSessions = g.Count(),
                    TheoreticalSessions = g.Count(s => s.SessionType == "Theoretical"),
                    PracticalSessions = g.Count(s => s.SessionType == "Practical"),
                    TotalAttendance = g.Sum(s =>
                        s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid)),
                    AttendanceRate = 0
                })
                .OrderByDescending(d => d.Date)
                .Take(30)
                .ToList();

            // Günlük katılım oranını hesapla
            foreach (var day in dailyAttendance)
            {
                var daySessions = sessions.Where(s => s.StartTime.Date == day.Date).ToList();
                var dayPossible = 0;
                foreach (var session in daySessions)
                {
                    var course = courses.FirstOrDefault(c => c.Id == session.CourseId);
                    if (course != null)
                        dayPossible += course.StudentCourses.Count(sc => sc.IsActive);
                }
                day.AttendanceRate = dayPossible > 0
                    ? Math.Round((double)day.TotalAttendance / dayPossible * 100, 2)
                    : 0;
            }

            return new AdminAttendanceReportDto
            {
                ReportDate = DateTime.UtcNow,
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
                TheoreticalAttendanceRate = Math.Round(theoreticalRate, 2),
                PracticalAttendanceRate = Math.Round(practicalRate, 2),
                ClassroomStatistics = classroomStats.OrderByDescending(c => c.TotalSessions).ToList(),
                DepartmentStatistics = departmentStats.OrderByDescending(d => d.TotalCourses).ToList(),
                DailyAttendance = dailyAttendance
            };
        }

        /// <summary>
        /// Departman bazlı raporlar
        /// Dönem bazlı filtreleme destekler
        /// </summary>
        public async Task<List<DepartmentReportDto>> GetDepartmentReportsAsync(
            ReportFilterDto? filter = null)
        {
            var departments = await _context.Departments
                .Include(d => d.Courses)
                    .ThenInclude(c => c.StudentCourses)
                .Where(d => d.IsActive)
                .ToListAsync();

            var reports = new List<DepartmentReportDto>();

            // Dönem tarihlerini çöz
            var (startDate, endDate, semesterId) = await ResolveSemesterDatesAsync(filter);

            foreach (var dept in departments)
            {
                var deptCourses = dept.Courses.Where(c => c.IsActive).ToList();
                if (!deptCourses.Any()) continue;

                var courseIds = deptCourses.Select(c => c.Id).ToList();
                var sessionsQuery = _context.AttendanceSessions
                    .Include(s => s.AttendanceRecords)
                    .Where(s => courseIds.Contains(s.CourseId) && !s.ExamSessionId.HasValue);

                // Dönem/tarih filtresi uygula
                sessionsQuery = ApplySemesterFilter(sessionsQuery, startDate, endDate, semesterId);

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

                var totalActual = sessions.Sum(s => 
                    s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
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

        /// <summary>
        /// Tüm derslerin istatistiklerini getirir
        /// Dönem bazlı filtreleme destekler
        /// </summary>
        public async Task<List<CourseStatDto>> GetAllCoursesStatisticsAsync(ReportFilterDto? filter = null)
        {
            var coursesQuery = _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.StudentCourses)
                .Where(c => c.IsActive);

            if (filter?.DepartmentId.HasValue == true)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == filter.DepartmentId);
            }

            var courses = await coursesQuery.ToListAsync();
            var courseStats = new List<CourseStatDto>();

            // Dönem tarihlerini çöz
            var (startDate, endDate, semesterId) = await ResolveSemesterDatesAsync(filter);

            foreach (var course in courses)
            {
                var sessionsQuery = _context.AttendanceSessions
                    .Include(s => s.AttendanceRecords)
                    .Where(s => s.CourseId == course.Id && !s.ExamSessionId.HasValue);

                // Dönem/tarih filtresi uygula
                sessionsQuery = ApplySemesterFilter(sessionsQuery, startDate, endDate, semesterId);

                var sessions = await sessionsQuery.ToListAsync();
                var theoreticalSessions = sessions.Where(s => s.SessionType == "Theoretical").ToList();
                var practicalSessions = sessions.Where(s => s.SessionType == "Practical").ToList();

                var studentCount = course.StudentCourses.Count(sc => sc.IsActive);
                var totalPossible = studentCount * sessions.Count;
                var totalActual = sessions.Sum(s => 
                    s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
                var attendanceRate = totalPossible > 0 ? (double)totalActual / totalPossible * 100 : 0;

                var theoreticalPossible = studentCount * theoreticalSessions.Count;
                var theoreticalActual = theoreticalSessions.Sum(s => 
                    s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
                var theoreticalRate = theoreticalPossible > 0 ? (double)theoreticalActual / theoreticalPossible * 100 : 0;

                var practicalPossible = studentCount * practicalSessions.Count;
                var practicalActual = practicalSessions.Sum(s => 
                    s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
                var practicalRate = practicalPossible > 0 ? (double)practicalActual / practicalPossible * 100 : 0;

                // Risk altındaki öğrencileri hesapla
                var studentsAtRisk = 0;
                var enrolledStudents = course.StudentCourses.Where(sc => sc.IsActive).ToList();
                var enrolledStudentIds = enrolledStudents.Select(sc => sc.StudentId).ToList();
                var sessionIds = sessions.Select(s => s.Id).ToList();
                
                var allStudentRecords = await _context.AttendanceRecords
                    .Where(ar => enrolledStudentIds.Contains(ar.StudentId) &&
                                sessionIds.Contains(ar.SessionId) &&
                                ar.IsPresent && ar.IsLocationValid)
                    .ToListAsync();

                foreach (var sc in enrolledStudents)
                {
                    var studentRecords = allStudentRecords.Where(ar => ar.StudentId == sc.StudentId).ToList();
                    var missedTheoretical = theoreticalSessions.Count -
                        studentRecords.Count(ar => theoreticalSessions.Any(s => s.Id == ar.SessionId));
                    var missedPractical = practicalSessions.Count -
                        studentRecords.Count(ar => practicalSessions.Any(s => s.Id == ar.SessionId));

                    var theoEff = GetEffectiveLimit(course.TheoreticalAbsenceLimit, course.TheoreticalAbsenceLimitPercentage, theoreticalSessions.Count);
                    var pracEff = GetEffectiveLimit(course.PracticalAbsenceLimit, course.PracticalAbsenceLimitPercentage, practicalSessions.Count);
                    var tStatus = GetRiskStatus(missedTheoretical, theoEff);
                    var pStatus = GetRiskStatus(missedPractical, pracEff);

                    if (tStatus != "Güvenli" || pStatus != "Güvenli")
                        studentsAtRisk++;
                }

                courseStats.Add(new CourseStatDto
                {
                    CourseId = course.Id,
                    CourseCode = course.CourseCode,
                    CourseName = course.CourseName,
                    CourseType = course.CourseType,
                    TeacherName = course.Teacher != null 
                        ? $"{course.Teacher.FirstName} {course.Teacher.LastName}" 
                        : "Bilinmiyor",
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

        /// <summary>
        /// Yönetici için detaylı ders raporları
        /// Dönem bazlı filtreleme destekler
        /// </summary>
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
                .Where(c => c.IsActive);

            // Departman filtrelemesi
            if (departmentId.HasValue)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == departmentId.Value);
            }
            else if (filter?.DepartmentId.HasValue == true)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == filter.DepartmentId);
            }

            var courses = await coursesQuery.ToListAsync();
            var detailedReports = new List<DetailedCourseReportDto>();

            // Dönem tarihlerini çöz
            var (startDate, endDate, semesterId) = await ResolveSemesterDatesAsync(filter);

            foreach (var course in courses)
            {
                var sessionsQuery = _context.AttendanceSessions
                    .Include(s => s.AttendanceRecords)
                    .Include(s => s.Classroom)
                    .Where(s => s.CourseId == course.Id && !s.ExamSessionId.HasValue);

                // Dönem/tarih filtresi uygula
                sessionsQuery = ApplySemesterFilter(sessionsQuery, startDate, endDate, semesterId);

                var sessions = await sessionsQuery.OrderByDescending(s => s.StartTime).ToListAsync();
                var enrolledStudents = course.StudentCourses.Where(sc => sc.IsActive).ToList();

                var theoreticalSessions = sessions.Where(s => s.SessionType == "Theoretical").ToList();
                var practicalSessions = sessions.Where(s => s.SessionType == "Practical").ToList();

                var totalPossible = enrolledStudents.Count * sessions.Count;
                var totalAttended = sessions.Sum(s => 
                    s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
                var overallAbsenceRate = totalPossible > 0 ? (1 - (double)totalAttended / totalPossible) * 100 : 0;

                var theoreticalPossible = enrolledStudents.Count * theoreticalSessions.Count;
                var theoreticalAttended = theoreticalSessions.Sum(s => 
                    s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
                var theoreticalAbsenceRate = theoreticalPossible > 0 ? (1 - (double)theoreticalAttended / theoreticalPossible) * 100 : 0;

                var practicalPossible = enrolledStudents.Count * practicalSessions.Count;
                var practicalAttended = practicalSessions.Sum(s => 
                    s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
                var practicalAbsenceRate = practicalPossible > 0 ? (1 - (double)practicalAttended / practicalPossible) * 100 : 0;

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

                    var theoEff = GetEffectiveLimit(course.TheoreticalAbsenceLimit, course.TheoreticalAbsenceLimitPercentage, theoreticalSessions.Count);
                    var pracEff = GetEffectiveLimit(course.PracticalAbsenceLimit, course.PracticalAbsenceLimitPercentage, practicalSessions.Count);
                    var tStatus = GetRiskStatus(missedTheoretical, theoEff);
                    var pStatus = GetRiskStatus(missedPractical, pracEff);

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
                foreach (var session in sessions.Take(10)) // Son 10 oturum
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

            return detailedReports.OrderBy(r => r.CourseCode).ToList();
        }

        /// <summary>
        /// Risk altındaki öğrencileri ders/oturum tipi bazlı detaylı getirir
        /// </summary>
        public async Task<List<StudentAtRiskDetailDto>> GetStudentsAtRiskAsync(
            double minAttendancePercentage = 70.0, int? departmentId = null)
        {
            var coursesQuery = _context.Courses
                .Include(c => c.StudentCourses)
                    .ThenInclude(sc => sc.Student)
                .Include(c => c.Department)
                .Where(c => c.IsActive);

            if (departmentId.HasValue)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == departmentId.Value);
            }

            var courses = await coursesQuery.ToListAsync();
            var riskRows = new List<StudentAtRiskDetailDto>();

            foreach (var course in courses)
            {
                var sessions = await _context.AttendanceSessions
                    .Include(s => s.AttendanceRecords)
                    .Where(s => s.CourseId == course.Id && !s.ExamSessionId.HasValue)
                    .ToListAsync();

                if (!sessions.Any()) continue;

                var theoreticalSessions = sessions.Where(s => s.SessionType == "Theoretical").ToList();
                var practicalSessions = sessions.Where(s => s.SessionType == "Practical").ToList();
                var sessionIds = sessions.Select(s => s.Id).ToHashSet();
                var theoIds = theoreticalSessions.Select(s => s.Id).ToHashSet();
                var pracIds = practicalSessions.Select(s => s.Id).ToHashSet();
                var deptName = course.Department?.Name ?? "";

                foreach (var sc in course.StudentCourses.Where(x => x.IsActive))
                {
                    var student = sc.Student;
                    if (student == null) continue;

                    var studentRecords = await _context.AttendanceRecords
                        .Where(ar => ar.StudentId == student.Id &&
                                    sessionIds.Contains(ar.SessionId) &&
                                    ar.IsPresent)
                        .ToListAsync();

                    var attendedTheo = studentRecords.Count(ar => theoIds.Contains(ar.SessionId));
                    var attendedPrac = studentRecords.Count(ar => pracIds.Contains(ar.SessionId));
                    var missedTheo = theoreticalSessions.Count - attendedTheo;
                    var missedPrac = practicalSessions.Count - attendedPrac;

                    var theoEffective = GetEffectiveLimit(course.TheoreticalAbsenceLimit, course.TheoreticalAbsenceLimitPercentage, theoreticalSessions.Count);
                    var pracEffective = GetEffectiveLimit(course.PracticalAbsenceLimit, course.PracticalAbsenceLimitPercentage, practicalSessions.Count);
                    var tStatus = GetRiskStatus(missedTheo, theoEffective);
                    var pStatus = GetRiskStatus(missedPrac, pracEffective);

                    var studentName = $"{student.FirstName} {student.LastName}";
                    var studentNumber = student.StudentNumber ?? "";

                    // Teorik oturum riski varsa satır ekle
                    if (theoreticalSessions.Count > 0 && tStatus != "Güvenli")
                    {
                        var theoRate = Math.Round((double)attendedTheo / theoreticalSessions.Count * 100, 2);
                        riskRows.Add(new StudentAtRiskDetailDto
                        {
                            StudentId = student.Id,
                            StudentName = studentName,
                            StudentNumber = studentNumber,
                            DepartmentName = deptName,
                            CourseId = course.Id,
                            CourseName = course.CourseName,
                            CourseCode = course.CourseCode,
                            SessionType = "Theoretical",
                            TotalSessions = theoreticalSessions.Count,
                            AttendedSessions = attendedTheo,
                            AbsenceLimit = theoEffective ?? 0,
                            RemainingAbsences = Math.Max(0, (theoEffective ?? 0) - missedTheo),
                            AttendanceRate = theoRate,
                            RiskLevel = ToRiskLevel(tStatus),
                        });
                    }

                    // Pratik oturum riski varsa satır ekle
                    if (practicalSessions.Count > 0 && pStatus != "Güvenli")
                    {
                        var pracRate = Math.Round((double)attendedPrac / practicalSessions.Count * 100, 2);
                        riskRows.Add(new StudentAtRiskDetailDto
                        {
                            StudentId = student.Id,
                            StudentName = studentName,
                            StudentNumber = studentNumber,
                            DepartmentName = deptName,
                            CourseId = course.Id,
                            CourseName = course.CourseName,
                            CourseCode = course.CourseCode,
                            SessionType = "Practical",
                            TotalSessions = practicalSessions.Count,
                            AttendedSessions = attendedPrac,
                            AbsenceLimit = pracEffective ?? 0,
                            RemainingAbsences = Math.Max(0, (pracEffective ?? 0) - missedPrac),
                            AttendanceRate = pracRate,
                            RiskLevel = ToRiskLevel(pStatus),
                        });
                    }

                    // Teorik/pratik limit yoksa genel katılıma bak
                    if (theoreticalSessions.Count == 0 && practicalSessions.Count == 0)
                    {
                        var totalAttended = studentRecords.Count;
                        var pct = sessions.Count > 0 ? (double)totalAttended / sessions.Count * 100 : 100;
                        if (pct < minAttendancePercentage)
                        {
                            riskRows.Add(new StudentAtRiskDetailDto
                            {
                                StudentId = student.Id,
                                StudentName = studentName,
                                StudentNumber = studentNumber,
                                DepartmentName = deptName,
                                CourseId = course.Id,
                                CourseName = course.CourseName,
                                CourseCode = course.CourseCode,
                                SessionType = "Theoretical",
                                TotalSessions = sessions.Count,
                                AttendedSessions = totalAttended,
                                AbsenceLimit = 0,
                                RemainingAbsences = 0,
                                AttendanceRate = Math.Round(pct, 2),
                                RiskLevel = pct < 30 ? "Critical" : pct < 50 ? "High" : "Medium",
                            });
                        }
                    }
                }
            }

            return riskRows
                .OrderBy(r => r.RiskLevel == "Critical" ? 0 : r.RiskLevel == "High" ? 1 : 2)
                .ThenBy(r => r.AttendanceRate)
                .ToList();
        }

        /// <summary>Risk durumunu İngilizce seviye koduna çevirir</summary>
        private static string ToRiskLevel(string status) => status switch
        {
            "Aştı" => "Exceeded",
            "Kritik" => "Critical",
            "Risk" => "High",
            _ => "Medium",
        };

        /// <summary>
        /// Yönetici için genel risk özeti
        /// </summary>
        public async Task<TeacherRiskSummaryDto> GetAdminRiskSummaryAsync(
            ReportFilterDto? filter = null, int? departmentId = null)
        {
            var coursesQuery = _context.Courses
                .Include(c => c.StudentCourses)
                .Where(c => c.IsActive);

            if (departmentId.HasValue)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == departmentId.Value);
            }
            else if (filter?.DepartmentId.HasValue == true)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == filter.DepartmentId);
            }

            var courses = await coursesQuery.ToListAsync();
            var courseRisks = new List<CourseRiskAnalysisDto>();
            var allRiskStudents = new HashSet<int>();

            foreach (var course in courses)
            {
                try
                {
                    var riskAnalysis = await GetCourseRiskAnalysisAsync(course.Id, departmentId);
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

            // Risk seviyelerine göre say
            var allRiskStudentsList = courseRisks.SelectMany(r => r.RiskStudents).ToList();

            return new TeacherRiskSummaryDto
            {
                TeacherId = 0, // Admin için 0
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

        /// <summary>
        /// Oturum öğrenci yoklama detay listesi
        /// </summary>
        public async Task<SessionAttendanceReportDto> GetSessionAttendanceDetailsAsync(
            int sessionId, int? departmentId = null, int? userId = null)
        {
            var session = await _context.AttendanceSessions
                .Include(s => s.Course)
                    .ThenInclude(c => c!.Teacher)
                .Include(s => s.Course)
                    .ThenInclude(c => c!.StudentCourses)
                        .ThenInclude(sc => sc.Student)
                .Include(s => s.Classroom)
                .Include(s => s.AttendanceRecords)
                .FirstOrDefaultAsync(s => s.Id == sessionId);

            if (session == null)
                throw new ArgumentException("Oturum bulunamadı.");

            if (session.Course == null)
                throw new ArgumentException("Oturuma ait ders bulunamadı.");

            // Departman kontrolü
            if (departmentId.HasValue && session.Course.DepartmentId != departmentId.Value)
                throw new UnauthorizedAccessException("Bu oturuma erişim yetkiniz yok.");

            // Öğretmen kontrolü
            if (userId.HasValue && session.TeacherId != userId.Value)
                throw new UnauthorizedAccessException("Bu oturum size ait değil.");

            var enrolledStudents = session.Course.StudentCourses
                .Where(sc => sc.IsActive && sc.Student != null)
                .Select(sc => sc.Student!)
                .ToList();

            // Yoklama denemelerini toplu olarak al
            var allSessionAttempts = await _context.AttendanceAttempts
                .Where(aa => aa.SessionId == sessionId)
                .ToListAsync();

            // Her öğrenci için en son denemeyi bul
            var latestAttemptsPerStudent = allSessionAttempts
                .GroupBy(aa => aa.StudentId)
                .ToDictionary(
                    g => g.Key,
                    g => g.OrderByDescending(aa => aa.AttemptTime).FirstOrDefault()
                );

            // Mazeretleri toplu olarak al
            var attendanceRecordIds = session.AttendanceRecords.Select(ar => ar.Id).ToList();
            var allExcuses = await _context.Excuses
                .Where(e => attendanceRecordIds.Contains(e.AttendanceRecordId))
                .ToListAsync();

            var studentAttendances = new List<SessionStudentAttendanceDetailDto>();

            foreach (var student in enrolledStudents)
            {
                var attendanceRecord = session.AttendanceRecords
                    .FirstOrDefault(ar => ar.StudentId == student.Id);

                // Mazeret kontrolü
                Excuse? excuse = null;
                if (attendanceRecord?.Id > 0)
                {
                    excuse = allExcuses.FirstOrDefault(e => e.AttendanceRecordId == attendanceRecord.Id);
                }

                // Öğrencinin en son yoklama denemesini al
                latestAttemptsPerStudent.TryGetValue(student.Id, out var latestAttempt);
                var attemptCount = allSessionAttempts.Count(aa => aa.StudentId == student.Id);

                // Mesafe bilgisini belirle (önce record'dan, yoksa attempt'ten)
                decimal? finalDistance = attendanceRecord?.DistanceFromClassroom;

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
                    if (finalDistance.HasValue)
                    {
                        failureReason = $"Sınıfa {finalDistance:F0}m mesafede";
                    }
                }

                // Son başarısız deneme nedeni
                if (latestAttempt != null && !latestAttempt.IsSuccessful && string.IsNullOrEmpty(failureReason))
                {
                    failureReason = latestAttempt.FailureReason;
                }

                var studentName = $"{student.FirstName ?? ""} {student.LastName ?? ""}".Trim();
                if (string.IsNullOrWhiteSpace(studentName))
                {
                    studentName = "Unknown";
                }

                studentAttendances.Add(new SessionStudentAttendanceDetailDto
                {
                    RecordId = attendanceRecord?.Id ?? 0,
                    StudentId = student.Id,
                    StudentNumber = student.StudentNumber ?? "Unknown",
                    StudentName = studentName,
                    IsPresent = attendanceRecord?.IsPresent ?? false,
                    AttendanceTime = attendanceRecord?.Timestamp,
                    IsLocationValid = attendanceRecord?.IsLocationValid ?? false,
                    DistanceFromClassroom = finalDistance,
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

            return new SessionAttendanceReportDto
            {
                SessionId = session.Id,
                CourseName = session.Course.CourseName ?? "Unknown",
                CourseCode = session.Course.CourseCode ?? "Unknown",
                SessionDate = _timeService.ToLocalTime(session.StartTime).Date,
                StartTime = _timeService.ToLocalTime(session.StartTime).ToString("HH:mm"),
                EndTime = _timeService.ToLocalTime(session.EndTime).ToString("HH:mm"),
                AttendanceStartTime = _timeService.ToLocalTime(session.StartTime),
                AttendanceEndTime = _timeService.ToLocalTime(session.EndTime),
                SessionType = session.SessionType ?? "Unknown",
                ClassroomName = session.Classroom?.Name ?? "Belirtilmemiş",
                BuildingName = session.Classroom?.BuildingName ?? "",
                TeacherName = session.Course.Teacher != null
                    ? $"{session.Course.Teacher.FirstName ?? ""} {session.Course.Teacher.LastName ?? ""}".Trim()
                    : "Bilinmiyor",
                EnrolledStudentsCount = enrolledStudents.Count,
                AttendedStudentsCount = attendedCount,
                AbsentStudentsCount = absentCount,
                OutOfClassStudentsCount = outOfClassCount,
                ExcusedStudentsCount = excusedCount,
                AttendanceRate = enrolledStudents.Count > 0
                    ? Math.Round((double)attendedCount / enrolledStudents.Count * 100, 2)
                    : 0,
                StudentAttendances = studentAttendances
                    .OrderBy(sa => sa.StudentNumber)
                    .ToList()
            };
        }

        /// <summary>
        /// Admin raporu (Bölüm bazlı) - Tam implementasyon
        /// </summary>
        public async Task<AdminReportDto> GetAdminReportAsync(
            DateTime? startDate, DateTime? endDate, int? departmentId = null)
        {
            var department = departmentId.HasValue
                ? await _context.Departments.FindAsync(departmentId.Value)
                : null;

            var coursesQuery = _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.StudentCourses)
                .Where(c => c.IsActive);

            if (departmentId.HasValue)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == departmentId.Value);
            }

            var courses = await coursesQuery.ToListAsync();

            // Oturumları getir
            var courseIds = courses.Select(c => c.Id).ToList();
            var sessionsQuery = _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .Include(s => s.Classroom)
                .Where(s => courseIds.Contains(s.CourseId) && !s.ExamSessionId.HasValue);

            if (startDate.HasValue)
                sessionsQuery = sessionsQuery.Where(s => s.StartTime >= startDate.Value);
            if (endDate.HasValue)
                sessionsQuery = sessionsQuery.Where(s => s.StartTime <= endDate.Value);

            var sessions = await sessionsQuery.ToListAsync();

            // İstatistikler
            var theoreticalCourses = courses.Count(c => c.CourseType == "Theoretical");
            var practicalCourses = courses.Count(c => c.CourseType == "Practical");
            var theoreticalSessions = sessions.Count(s => s.SessionType == "Theoretical");
            var practicalSessions = sessions.Count(s => s.SessionType == "Practical");

            var totalStudents = await _context.StudentCourses
                .Where(sc => courseIds.Contains(sc.CourseId) && sc.IsActive)
                .Select(sc => sc.StudentId)
                .Distinct()
                .CountAsync();

            var totalTeachers = courses.Select(c => c.TeacherId).Distinct().Count();

            // Katılım hesaplamaları
            var totalPossible = 0;
            foreach (var course in courses)
            {
                var courseStudentCount = course.StudentCourses.Count(sc => sc.IsActive);
                var courseSessions = sessions.Count(s => s.CourseId == course.Id);
                totalPossible += courseStudentCount * courseSessions;
            }

            var totalActual = sessions.Sum(s => 
                s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
            var overallRate = totalPossible > 0 ? (double)totalActual / totalPossible * 100 : 0;

            // Teorik/Pratik oranları
            var theoreticalSessionList = sessions.Where(s => s.SessionType == "Theoretical").ToList();
            var practicalSessionList = sessions.Where(s => s.SessionType == "Practical").ToList();

            var theoreticalPossible = 0;
            var practicalPossible = 0;
            foreach (var course in courses)
            {
                var studentCount = course.StudentCourses.Count(sc => sc.IsActive);
                theoreticalPossible += studentCount * theoreticalSessionList.Count(s => s.CourseId == course.Id);
                practicalPossible += studentCount * practicalSessionList.Count(s => s.CourseId == course.Id);
            }

            var theoreticalActual = theoreticalSessionList.Sum(s => 
                s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));
            var practicalActual = practicalSessionList.Sum(s => 
                s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid));

            var theoreticalRate = theoreticalPossible > 0 ? (double)theoreticalActual / theoreticalPossible * 100 : 0;
            var practicalRate = practicalPossible > 0 ? (double)practicalActual / practicalPossible * 100 : 0;

            // Risk altındaki öğrenciler
            var riskStudents = await GetStudentsAtRiskAsync(70.0, departmentId);
            var criticalCount = riskStudents.Count(s => s.RiskLevel == "Critical");

            // Ders istatistikleri
            var courseStats = await GetAllCoursesStatisticsAsync(new ReportFilterDto 
            { 
                DepartmentId = departmentId,
                StartDate = startDate,
                EndDate = endDate
            });

            // Günlük yoklama
            var dailyAttendance = sessions
                .GroupBy(s => s.StartTime.Date)
                .Select(g => new DailyAttendanceDto
                {
                    Date = g.Key,
                    TotalSessions = g.Count(),
                    TheoreticalSessions = g.Count(s => s.SessionType == "Theoretical"),
                    PracticalSessions = g.Count(s => s.SessionType == "Practical"),
                    TotalAttendance = g.Sum(s =>
                        s.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid)),
                    AttendanceRate = 0
                })
                .OrderByDescending(d => d.Date)
                .Take(30)
                .ToList();

            // Günlük katılım oranını hesapla
            foreach (var day in dailyAttendance)
            {
                var daySessions = sessions.Where(s => s.StartTime.Date == day.Date).ToList();
                var dayPossible = 0;
                foreach (var session in daySessions)
                {
                    var course = courses.FirstOrDefault(c => c.Id == session.CourseId);
                    if (course != null)
                        dayPossible += course.StudentCourses.Count(sc => sc.IsActive);
                }
                day.AttendanceRate = dayPossible > 0
                    ? Math.Round((double)day.TotalAttendance / dayPossible * 100, 2)
                    : 0;
            }

            // Bekleyen mazeret sayısı
            var pendingExcusesQuery = _context.Excuses
                .Where(e => e.Status == ExcuseStatus.Pending);
            if (departmentId.HasValue)
            {
                pendingExcusesQuery = pendingExcusesQuery
                    .Where(e => e.Student != null && e.Student.DepartmentId == departmentId.Value);
            }
            var pendingExcuses = await pendingExcusesQuery.CountAsync();

            return new AdminReportDto
            {
                DepartmentId = departmentId ?? 0,
                DepartmentName = department?.Name ?? "Tüm Bölümler",
                ReportDate = DateTime.UtcNow,
                StartDate = startDate,
                EndDate = endDate,
                TotalCourses = courses.Count,
                TotalTheoreticalCourses = theoreticalCourses,
                TotalPracticalCourses = practicalCourses,
                TotalSessions = sessions.Count,
                TotalTheoreticalSessions = theoreticalSessions,
                TotalPracticalSessions = practicalSessions,
                TotalStudents = totalStudents,
                TotalTeachers = totalTeachers,
                OverallAttendanceRate = Math.Round(overallRate, 2),
                TheoreticalAttendanceRate = Math.Round(theoreticalRate, 2),
                PracticalAttendanceRate = Math.Round(practicalRate, 2),
                StudentsAtRisk = riskStudents.Count,
                CriticalRiskStudents = criticalCount,
                PendingExcuses = pendingExcuses,
                CourseStats = courseStats,
                DailyAttendance = dailyAttendance,
                ClassroomStatistics = new List<DepartmentStatisticDto>()
            };
        }
    }
}