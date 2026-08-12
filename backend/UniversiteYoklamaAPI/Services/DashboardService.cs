using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.Extensions.Caching.Memory;

namespace UniversiteYoklamaAPI.Services
{
    public class DashboardService : IDashboardService
    {
        private readonly ApplicationDbContext _context;
        private readonly IAbsenceLimitService _absenceLimitService;
        private readonly ISystemTimeService _timeService;
        private readonly IMemoryCache _cache;

        public DashboardService(ApplicationDbContext context, IAbsenceLimitService absenceLimitService, ISystemTimeService timeService, IMemoryCache cache)
        {
            _context = context;
            _absenceLimitService = absenceLimitService;
            _timeService = timeService;
            _cache = cache;
        }

        private DateTime GetLocalNow() => _timeService.GetNow();

        public async Task<AdminDashboardDto> GetAdminDashboardAsync()
        {
            return await _cache.GetOrCreateAsync("AdminDashboard_Global", async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);

            var today = _timeService.GetNow().Date;
            var last30Days = _timeService.GetNow().Date.AddDays(-30);
            var last12Months = _timeService.GetNow().Date.AddMonths(-12);

            var totalUsers = await _context.Users.CountAsync();
            var activeUsers = await _context.Users.CountAsync(u => u.IsActive);
            var totalFaculties = await _context.Faculties.CountAsync();
            var totalDepartments = await _context.Departments.CountAsync();
            var totalCourses = await _context.Courses.CountAsync(c => c.IsActive);
            var totalSessions = await _context.AttendanceSessions.CountAsync();
            var totalAttendanceRecords = await _context.AttendanceRecords.CountAsync();
            var pendingExcuses = await _context.Excuses.CountAsync(e => e.Status == ExcuseStatus.Pending);

            var presentRecords = await _context.AttendanceRecords.CountAsync(ar => ar.IsLocationValid);
            var overallAttendanceRate = totalAttendanceRecords > 0
                ? (double)presentRecords / totalAttendanceRecords * 100
                : 0;

            var systemStats = new SystemStatisticsDto
            {
                TotalUsers = totalUsers,
                ActiveUsers = activeUsers,
                TotalFaculties = totalFaculties,
                TotalDepartments = totalDepartments,
                TotalCourses = totalCourses,
                TotalSessions = totalSessions,
                TotalAttendanceRecords = totalAttendanceRecords,
                PendingExcuses = pendingExcuses,
                OverallAttendanceRate = Math.Round(overallAttendanceRate, 2),
                LastUpdated = UniversiteYoklamaAPI.Helpers.TimeHelper.Now
            };

            var sessionData = await _context.AttendanceSessions
                .AsNoTracking()
                .Where(s => s.StartTime >= last30Days)
                .Select(s => new
                {
                    s.Id,
                    s.StartTime,
                    s.EndTime,
                    s.IsActive,
                    CourseCode = s.Course.CourseCode,
                    CourseName = s.Course.CourseName,
                    TeacherFirstName = s.Course.Teacher != null ? s.Course.Teacher.FirstName : "",
                    TeacherLastName = s.Course.Teacher != null ? s.Course.Teacher.LastName : "",
                    ClassroomName = s.Classroom != null ? s.Classroom.Name : null,
                    ActiveStudentCount = s.Course.StudentCourses.Count(sc => sc.IsActive),
                    ValidAttendanceCount = s.AttendanceRecords.Count(ar => ar.IsLocationValid)
                })
                .ToListAsync();

            var activeSessions = sessionData.Where(s => s.IsActive && s.EndTime > UniversiteYoklamaAPI.Helpers.TimeHelper.Now).ToList();

            var recentSessions = sessionData
                .OrderByDescending(s => s.StartTime)
                .Take(10)
                .Select(s => new RecentSessionDto
                {
                    SessionId = s.Id,
                    CourseCode = s.CourseCode,
                    CourseName = s.CourseName,
                    TeacherName = $"{s.TeacherFirstName} {s.TeacherLastName}",
                    StartTime = _timeService.ToLocalTime(s.StartTime),
                    EndTime = _timeService.ToLocalTime(s.EndTime),
                    TotalStudents = s.ActiveStudentCount,
                    AttendedStudents = s.ValidAttendanceCount,
                    AttendanceRate = s.ActiveStudentCount > 0
                        ? Math.Round((double)s.ValidAttendanceCount / s.ActiveStudentCount * 100, 2)
                        : 0,
                    IsActive = s.IsActive
                })
                .ToList();

            var coursePerformances = await _context.Courses
                .AsNoTracking()
                .Where(c => c.IsActive)
                .Select(c => new
                {
                    CourseId = c.Id,
                    CourseCode = c.CourseCode,
                    CourseName = c.CourseName,
                    TeacherName = c.Teacher != null ? c.Teacher.FirstName + " " + c.Teacher.LastName : "",
                    TotalSessions = c.AttendanceSessions.Count(s => s.StartTime >= last30Days),
                    TotalStudents = c.StudentCourses.Count(sc => sc.IsActive),
                    TotalActual = c.AttendanceSessions
                        .Where(s => s.StartTime >= last30Days)
                        .SelectMany(s => s.AttendanceRecords)
                        .Count(ar => ar.IsLocationValid)
                })
                .Where(c => c.TotalSessions > 0)
                .ToListAsync();

            var coursePerformancesWithRate = coursePerformances.Select(c => new
            {
                c.CourseId,
                c.CourseCode,
                c.CourseName,
                c.TeacherName,
                c.TotalSessions,
                c.TotalStudents,
                AttendanceRate = c.TotalSessions * c.TotalStudents > 0
                    ? Math.Round((double)c.TotalActual / (c.TotalSessions * c.TotalStudents) * 100, 2)
                    : 0.0
            }).ToList();

            var topPerformingCourses = coursePerformancesWithRate
                .OrderByDescending(c => c.AttendanceRate)
                .Take(5)
                .Select(c => new TopPerformingCourseDto
                {
                    CourseId = c.CourseId,
                    CourseCode = c.CourseCode,
                    CourseName = c.CourseName,
                    TeacherName = c.TeacherName,
                    TotalSessions = c.TotalSessions,
                    TotalStudents = c.TotalStudents,
                    AttendanceRate = c.AttendanceRate
                })
                .ToList();

            var lowPerformingCourses = coursePerformancesWithRate
                .Where(c => c.AttendanceRate < 70)
                .OrderBy(c => c.AttendanceRate)
                .Take(5)
                .Select(c => new LowPerformingCourseDto
                {
                    CourseId = c.CourseId,
                    CourseCode = c.CourseCode,
                    CourseName = c.CourseName,
                    TeacherName = c.TeacherName,
                    TotalSessions = c.TotalSessions,
                    TotalStudents = c.TotalStudents,
                    AttendanceRate = c.AttendanceRate
                })
                .ToList();

            var monthlyStats = await _context.AttendanceSessions
                .AsNoTracking()
                .Where(s => s.StartTime >= last12Months)
                .GroupBy(s => new { Year = s.StartTime.Year, Month = s.StartTime.Month })
                .Select(g => new MonthlyStatDto
                {
                    Date = new DateTime(g.Key.Year, g.Key.Month, 1),
                    SessionsCount = g.Count(),
                    TotalAttendance = g.SelectMany(s => s.AttendanceRecords).Count(ar => ar.IsLocationValid),
                    PossibleAttendance = g.SelectMany(s => s.Course.StudentCourses).Count(sc => sc.IsActive),
                    AttendanceRate = g.SelectMany(s => s.Course.StudentCourses).Count(sc => sc.IsActive) > 0
                        ? Math.Round(
                            (double)g.SelectMany(s => s.AttendanceRecords).Count(ar => ar.IsLocationValid) /
                            g.SelectMany(s => s.Course.StudentCourses).Count(sc => sc.IsActive) * 100, 2)
                        : 0
                })
                .OrderBy(m => m.Date)
                .ToListAsync();

            var atRiskStudents = await _absenceLimitService.GetAtRiskStudentsAsync();

            var riskStats = new RiskStatisticsDto
            {
                TotalRiskStudents = atRiskStudents.Select(r => r.StudentId).Distinct().Count(),
                CriticalRiskCount = atRiskStudents.Count(r =>
                    r.OverallRiskLevel == AbsenceRiskLevel.Critical ||
                    r.OverallRiskLevel == AbsenceRiskLevel.Exceeded),
                WarningRiskCount = atRiskStudents.Count(r =>
                    r.OverallRiskLevel == AbsenceRiskLevel.Warning),
                CoursesWithRisk = atRiskStudents.Select(r => r.CourseId).Distinct().Count()
            };

            var activeSessionsList = activeSessions.Select(s => new ActiveSessionDto
            {
                SessionId = s.Id,
                CourseCode = s.CourseCode,
                CourseName = s.CourseName,
                TeacherName = $"{s.TeacherFirstName} {s.TeacherLastName}",
                ClassroomName = s.ClassroomName ?? "BelirtilmemiÅŸ",
                StartTime = _timeService.ToLocalTime(s.StartTime),
                EndTime = _timeService.ToLocalTime(s.EndTime),
                AttendedStudents = s.ValidAttendanceCount,
                TotalStudents = s.ActiveStudentCount,
                CurrentAttendanceRate = s.ActiveStudentCount > 0
                    ? Math.Round((double)s.ValidAttendanceCount / s.ActiveStudentCount * 100, 2)
                    : 0
            }).ToList();

            return new AdminDashboardDto
            {
                SystemStatistics = systemStats,
                RecentSessions = recentSessions,
                TopPerformingCourses = topPerformingCourses,
                LowPerformingCourses = lowPerformingCourses,
                MonthlyStats = monthlyStats,
                RiskStatistics = riskStats,
                ActiveSessions = activeSessionsList
            };
            });
        }

        public async Task<AdminDepartmentDashboardDto> GetAdminDepartmentDashboardAsync(int userId, int departmentId, int? semesterId = null)
        {
            return await _cache.GetOrCreateAsync($"AdminDepartmentDashboard_{departmentId}_{userId}_{semesterId}", async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);

            var now = GetLocalNow();
            var today = now.Date;
            var weekAgo = today.AddDays(-7);
            var monthAgo = today.AddDays(-30);

            DateTime? semesterStart = null;
            DateTime? semesterEnd = null;
            if (semesterId.HasValue)
            {
                var semester = await _context.Semesters.FindAsync(semesterId.Value);
                if (semester != null)
                {
                    semesterStart = semester.StartDate;
                    semesterEnd = semester.EndDate;
                }
            }

            var department = await _context.Departments
                .Include(d => d.Users)
                .Include(d => d.Courses.Where(c => c.IsActive && (semesterId.HasValue ? c.SemesterId == semesterId.Value : c.Semester!.IsCurrent)))
                .Include(d => d.Classrooms)
                .FirstOrDefaultAsync(d => d.Id == departmentId);

            if (department == null)
            {
                return null;
            }

            var totalStudents = department.Users.Count(u => u.UserType == "Student" && u.IsActive);
            var totalTeachers = department.Users.Count(u => u.UserType == "Teacher" && u.IsActive);
            var totalCourses = department.Courses.Count(c => c.IsActive);
            var totalClassrooms = department.Classrooms?.Count ?? 0;

            var activeSessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Where(s => s.IsActive && s.EndTime > now && s.Course.DepartmentId == departmentId)
                .CountAsync();

            var todaySessionsCount = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Where(s => s.StartTime.Date == today && s.Course.DepartmentId == departmentId)
                .CountAsync();

            var pendingExcuses = await _context.Excuses
                .Include(e => e.AttendanceRecord)
                    .ThenInclude(ar => ar.Session)
                        .ThenInclude(s => s.Course)
                .Where(e => e.Status == ExcuseStatus.Pending && e.AttendanceRecord.Session.Course.DepartmentId == departmentId)
                .CountAsync();

            var weeklyAttendanceRate = await CalculateAttendanceRateAsync(departmentId,
                semesterStart ?? weekAgo, semesterEnd ?? today);

            var monthlyAttendanceRate = await CalculateAttendanceRateAsync(departmentId,
                semesterStart ?? monthAgo, semesterEnd ?? today);

            var departmentStats = new DepartmentStatsDto
            {
                DepartmentName = department.Name,
                TotalStudents = totalStudents,
                TotalTeachers = totalTeachers,
                TotalCourses = totalCourses
            };

            var statistics = new AdminDepartmentStatisticsDto
            {
                TotalStudents = totalStudents,
                TotalTeachers = totalTeachers,
                TotalCourses = totalCourses,
                TotalClassrooms = totalClassrooms,
                ActiveSessions = activeSessions,
                TodaySessions = todaySessionsCount,
                PendingExcuses = pendingExcuses,
                WeeklyAttendanceRate = Math.Round(weeklyAttendanceRate, 1),
                MonthlyAttendanceRate = Math.Round(monthlyAttendanceRate, 1),
                DepartmentStats = departmentStats
            };

            var todaySessions = await GetTodayDepartmentSessionsAsync(departmentId);

            var recentActivities = await GetDepartmentActivitiesAsync(departmentId, 10);

            return new AdminDepartmentDashboardDto
            {
                Statistics = statistics,
                TodaySessions = todaySessions,
                RecentActivities = recentActivities
            };
            });
        }

        private async Task<double> CalculateAttendanceRateAsync(int departmentId, DateTime startDate, DateTime endDate)
        {
            var stats = await _context.AttendanceSessions
                .AsNoTracking()
                .Where(s => s.Course.DepartmentId == departmentId &&
                           s.StartTime.Date >= startDate &&
                           s.StartTime.Date <= endDate)
                .Select(s => new
                {
                    ActiveStudents = s.Course.StudentCourses.Count(sc => sc.IsActive),
                    ValidAttendances = s.AttendanceRecords.Count(ar => ar.IsLocationValid)
                })
                .ToListAsync();

            if (stats.Count == 0) return 0;

            var totalPossible = stats.Sum(s => s.ActiveStudents);
            var totalActual = stats.Sum(s => s.ValidAttendances);

            return totalPossible > 0 ? (double)totalActual / totalPossible * 100 : 0;
        }

        public async Task<TeacherDashboardDto> GetTeacherDashboardAsync(int teacherId, int? semesterId = null)
        {
            return await _cache.GetOrCreateAsync($"TeacherDashboard_{teacherId}_{semesterId}", async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);

            var now = GetLocalNow();
            var today = now.Date;
            var thisMonthStart = new DateTime(today.Year, today.Month, 1);
            var lastMonthStart = thisMonthStart.AddMonths(-1);
            var lastMonthEnd = thisMonthStart.AddDays(-1);
            var todayDayOfWeek = (int)today.DayOfWeek;

            DateTime? semesterStart = null;
            DateTime? semesterEnd = null;
            if (semesterId.HasValue)
            {
                var semester = await _context.Semesters.FindAsync(semesterId.Value);
                if (semester != null)
                {
                    semesterStart = semester.StartDate;
                    semesterEnd = semester.EndDate;
                }
            }

            var courses = await _context.Courses
                .AsSplitQuery()
                .Include(c => c.Teacher)
                .Include(c => c.Semester)
                .Include(c => c.StudentCourses.Where(sc => sc.IsActive))
                .Include(c => c.AttendanceSessions)
                    .ThenInclude(s => s.AttendanceRecords)
                .Include(c => c.SessionTemplates)
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions)
                    .ThenInclude(ss => ss.Classroom)
                .Include(c => c.ExamSessions.Where(es => es.IsActive))
                .Where(c => c.TeacherId == teacherId && c.IsActive && (semesterId.HasValue ? c.SemesterId == semesterId.Value : c.Semester!.IsCurrent))
                .ToListAsync();

            var totalCourses = courses.Count;
            var totalStudents = courses.Sum(c => c.StudentCourses.Count);

            var periodStart = semesterStart ?? thisMonthStart;
            var periodEnd = semesterEnd ?? today.AddDays(1);

            var thisMonthSessions = courses
                .SelectMany(c => c.AttendanceSessions)
                .Where(s => s.StartTime >= periodStart && s.StartTime <= periodEnd)
                .ToList();

            var totalSessionsThisMonth = thisMonthSessions.Count;

            var todaySessions = thisMonthSessions.Count(s => s.StartTime.Date == today);

            var utcNow = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            var activeSessions = thisMonthSessions.Count(s => s.IsActive && s.EndTime > utcNow);

            var overallTotalAttended = 0;
            var overallTotalSessions = 0;
            var perCourseRate = new Dictionary<int, double>();

            foreach (var course in courses)
            {
                try
                {
                    var limits = await _absenceLimitService.GetCourseAbsenceLimitsAsync(course.Id);
                    if (limits.Count == 0) continue;

                    var courseAttended = limits.Sum(l => l.TheoreticalAttendedSessions + l.PracticalAttendedSessions);
                    var courseSessionsTotal = limits.Sum(l => l.TheoreticalTotalSessions + l.PracticalTotalSessions);

                    overallTotalAttended += courseAttended;
                    overallTotalSessions += courseSessionsTotal;

                    perCourseRate[course.Id] = courseSessionsTotal > 0
                        ? Math.Round((double)courseAttended / courseSessionsTotal * 100.0, 2)
                        : 0.0;
                }
                catch
                {
                }
            }

            var averageAttendanceRate = overallTotalSessions > 0
                ? (double)overallTotalAttended / overallTotalSessions * 100
                : 0;

            var lowAttendanceCourses = perCourseRate.Values.Count(r => r < 70 && r > 0);

            var totalCompletedSessionsAllTime = await _context.AttendanceSessions
                .Where(s => s.IsFinalized && s.Course != null && s.Course.TeacherId == teacherId)
                .CountAsync();

            var statistics = new TeacherStatisticsDto
            {
                TotalCourses = totalCourses,
                TotalStudents = totalStudents,
                TotalSessionsThisMonth = totalSessionsThisMonth,
                TodaySessions = todaySessions,
                TodaySessionsCount = todaySessions,
                AverageAttendanceRate = Math.Round(averageAttendanceRate, 2),
                ActiveSessionsCount = activeSessions,
                LowAttendanceCourses = lowAttendanceCourses,
                RiskStudentsCount = 0,
                TotalCompletedSessionsAllTime = totalCompletedSessionsAllTime,
            };

            var courseDtos = courses.Select(course =>
            {
                var courseSessions = course.AttendanceSessions
                    .Where(s => s.StartTime >= thisMonthStart && !s.ExamSessionId.HasValue)
                    .ToList();
                var coursePossible = courseSessions.Count * course.StudentCourses.Count;
                var courseActual = courseSessions.Sum(s => s.AttendanceRecords.Count(ar => ar.IsPresent || ar.IsExcused));
                var courseRate = coursePossible > 0 ? (double)courseActual / coursePossible * 100 : 0;

                var firstTemplate = course.SessionTemplates.FirstOrDefault(st => st.IsActive);

                return new TeacherCourseDto
                {
                    CourseId = course.Id,
                    CourseCode = course.CourseCode,
                    CourseName = course.CourseName,
                    CourseType = course.CourseType,
                    StudentCount = course.StudentCourses.Count,
                    TotalSessions = courseSessions.Count,
                    AttendanceRate = Math.Round(courseRate, 2),
                    ClassroomName = firstTemplate?.Classroom?.Name ?? "BelirtilmemiÅŸ",
                    BuildingName = firstTemplate?.Classroom?.BuildingName ?? "",
                    DayOfWeek = firstTemplate?.DayOfWeek ?? 0,
                    StartTime = firstTemplate?.StartTime ?? TimeSpan.Zero,
                    EndTime = firstTemplate?.EndTime ?? TimeSpan.Zero
                };
            }).ToList();

            var todaySchedule = new List<TodayTeacherScheduleDto>();

            var utcOffset = _timeService.GetUtcOffset();
            var todayStartUtc = today.Add(-utcOffset);
            var todayEndUtc = todayStartUtc.AddDays(1);

            foreach (var course in courses)
            {
                if (course.Semester != null && course.Semester.IsDateInExamPeriod(today))
                    continue;

                if (course.ExamSessions.Any(es => es.StartDateTime >= todayStartUtc && es.StartDateTime < todayEndUtc))
                    continue;

                var todayTemplates = course.SessionTemplates
                    .Where(st => st.IsActive && st.DayOfWeek == todayDayOfWeek)
                    .ToList();

                foreach (var template in todayTemplates)
                {
                    var templateStartUtc = today.Add(template.StartTime).Add(-utcOffset);
                    var templateEndUtc = today.Add(template.EndTime).Add(-utcOffset);

                    var activeSession = course.AttendanceSessions
                        .FirstOrDefault(s =>
                            s.IsActive &&
                            s.StartTime >= templateStartUtc.AddMinutes(-30) &&
                            s.StartTime <= templateEndUtc);

                    var completedSession = course.AttendanceSessions
                        .FirstOrDefault(s =>
                            !s.IsActive &&
                            s.StartTime >= templateStartUtc.AddMinutes(-30) &&
                            s.StartTime <= templateEndUtc);

                    var sessionStart = today.Add(template.StartTime);
                    var sessionEnd = today.Add(template.EndTime);
                    var currentTime = TimeOnly.FromDateTime(now);
                    var templateStartTime = TimeOnly.FromTimeSpan(template.StartTime);
                    var templateEndTime = TimeOnly.FromTimeSpan(template.EndTime);

                    string status;
                    if (activeSession != null)
                    {
                        status = "Active";
                    }
                    else if (completedSession != null)
                    {
                        status = "Completed";
                    }
                    else if (currentTime >= templateStartTime && currentTime <= templateEndTime)
                    {
                        status = "InProgress";
                    }
                    else if (currentTime < templateStartTime)
                    {
                        status = "Upcoming";
                    }
                    else
                    {
                        status = "Completed";
                    }

                    todaySchedule.Add(new TodayTeacherScheduleDto
                    {
                        CourseId = course.Id,
                        CourseCode = course.CourseCode,
                        CourseName = course.CourseName,
                        CourseType = course.CourseType,
                        StartTime = template.StartTime,
                        EndTime = template.EndTime,
                        ClassroomName = template.Classroom?.Name ?? "BelirtilmemiÅŸ",
                        BuildingName = template.Classroom?.BuildingName ?? "",
                        StudentCount = course.StudentCourses.Count(sc => sc.IsActive),
                        SessionType = template.SessionType,
                        HasActiveSession = activeSession != null,
                        ActiveSessionId = activeSession?.Id,
                        Status = status
                    });
                }

                var todaySingleSessions = course.SingleSessions
                    .Where(ss => ss.IsActive && ss.StartDateTime.Date == today)
                    .ToList();

                foreach (var single in todaySingleSessions)
                {
                    var activeSession = course.AttendanceSessions
                        .FirstOrDefault(s =>
                            s.StartTime.Date == today &&
                            s.IsActive &&
                            s.StartTime >= single.StartDateTime.AddMinutes(-30) &&
                            s.StartTime <= single.EndDateTime);

                    var completedSession = course.AttendanceSessions
                        .FirstOrDefault(s =>
                            s.StartTime.Date == today &&
                            !s.IsActive &&
                            s.StartTime >= single.StartDateTime.AddMinutes(-30) &&
                            s.StartTime <= single.EndDateTime);

                    var currentTime = TimeOnly.FromDateTime(now);
                    var singleStartTime = TimeOnly.FromDateTime(single.StartDateTime);
                    var singleEndTime = TimeOnly.FromDateTime(single.EndDateTime);

                    string status;
                    if (activeSession != null)
                    {
                        status = "Active";
                    }
                    else if (completedSession != null)
                    {
                        status = "Completed";
                    }
                    else if (currentTime >= singleStartTime && currentTime <= singleEndTime)
                    {
                        status = "InProgress";
                    }
                    else if (currentTime < singleStartTime)
                    {
                        status = "Upcoming";
                    }
                    else
                    {
                        status = "Completed";
                    }

                    todaySchedule.Add(new TodayTeacherScheduleDto
                    {
                        CourseId = course.Id,
                        CourseCode = course.CourseCode,
                        CourseName = course.CourseName,
                        CourseType = course.CourseType,
                        StartTime = single.StartDateTime.TimeOfDay,
                        EndTime = single.EndDateTime.TimeOfDay,
                        ClassroomName = single.Classroom?.Name ?? "BelirtilmemiÅŸ",
                        BuildingName = single.Classroom?.BuildingName ?? "",
                        StudentCount = course.StudentCourses.Count(sc => sc.IsActive),
                        SessionType = single.SessionType,
                        HasActiveSession = activeSession != null,
                        ActiveSessionId = activeSession?.Id,
                        Status = status
                    });
                }
            }

            todaySchedule = todaySchedule.OrderBy(s => s.StartTime).ToList();

            var recentSessions = courses
                .SelectMany(c => c.AttendanceSessions)
                .Where(s => s.StartTime >= thisMonthStart)
                .OrderByDescending(s => s.StartTime)
                .Take(10)
                .Select(s => new RecentSessionDto
                {
                    SessionId = s.Id,
                    CourseCode = s.Course?.CourseCode ?? "",
                    CourseName = s.Course?.CourseName ?? "",
                    TeacherName = s.Course?.Teacher != null ? $"{s.Course.Teacher.FirstName} {s.Course.Teacher.LastName}" : "",
                    StartTime = _timeService.ToLocalTime(s.StartTime),
                    EndTime = _timeService.ToLocalTime(s.EndTime),
                    TotalStudents = s.Course?.StudentCourses.Count ?? 0,
                    AttendedStudents = s.AttendanceRecords.Count(ar => ar.IsPresent || ar.IsExcused),
                    AttendanceRate = (s.Course?.StudentCourses.Count ?? 0) > 0
                        ? Math.Round((double)s.AttendanceRecords.Count(ar => ar.IsPresent || ar.IsExcused) /
                                   s.Course!.StudentCourses.Count * 100, 2)
                        : 0,
                    IsActive = s.IsActive
                })
                .ToList();

            var lastMonthSessions = courses
                .SelectMany(c => c.AttendanceSessions)
                .Where(s => s.StartTime >= lastMonthStart && s.StartTime <= lastMonthEnd)
                .ToList();

            var lastMonthPossible = 0;
            var lastMonthActual = 0;

            foreach (var session in lastMonthSessions)
            {
                var course = courses.First(c => c.Id == session.CourseId);
                lastMonthPossible += course.StudentCourses.Count;
                lastMonthActual += session.AttendanceRecords.Count(ar => ar.IsPresent || ar.IsExcused);
            }

            var lastMonthRate = lastMonthPossible > 0 ? (double)lastMonthActual / lastMonthPossible * 100 : 0;
            var trendPercentage = lastMonthRate > 0 ? ((averageAttendanceRate - lastMonthRate) / lastMonthRate) * 100 : 0;
            var trendDirection = Math.Abs(trendPercentage) < 2 ? "stable" : trendPercentage > 0 ? "up" : "down";

            var courseRates = courseDtos.Where(c => c.TotalSessions > 0).ToList();
            var mostAttended = courseRates.OrderByDescending(c => c.AttendanceRate).FirstOrDefault();
            var leastAttended = courseRates.OrderBy(c => c.AttendanceRate).FirstOrDefault();

            var performance = new TeacherPerformanceDto
            {
                ThisMonthAttendanceRate = Math.Round(averageAttendanceRate, 2),
                LastMonthAttendanceRate = Math.Round(lastMonthRate, 2),
                TrendPercentage = Math.Round(Math.Abs(trendPercentage), 2),
                TrendDirection = trendDirection,
                MostAttendedCourseId = mostAttended?.CourseId ?? 0,
                MostAttendedCourseName = mostAttended?.CourseName ?? "Yok",
                LeastAttendedCourseId = leastAttended?.CourseId ?? 0,
                LeastAttendedCourseName = leastAttended?.CourseName ?? "Yok"
            };

            var upcomingCourses = new List<UpcomingCourseDto>();
            for (int i = 0; i < 7; i++)
            {
                var targetDate = today.AddDays(i);
                var targetDayOfWeek = (int)targetDate.DayOfWeek;

                foreach (var course in courses)
                {
                    var dayTemplates = course.SessionTemplates
                        .Where(st => st.IsActive && st.DayOfWeek == targetDayOfWeek)
                        .ToList();

                    foreach (var template in dayTemplates)
                    {
                        upcomingCourses.Add(new UpcomingCourseDto
                        {
                            CourseId = course.Id,
                            CourseCode = course.CourseCode,
                            CourseName = course.CourseName,
                            DayOfWeek = template.DayOfWeek,
                            DayName = GetDayOfWeekName(template.DayOfWeek),
                            StartTime = template.StartTime,
                            EndTime = template.EndTime,
                            ClassroomName = template.Classroom?.Name ?? "BelirtilmemiÅŸ",
                            StudentCount = course.StudentCourses.Count
                        });
                    }
                }
            }


            var activeSessionDtos = courses
                .SelectMany(c => c.AttendanceSessions.Select(s => new { Course = c, Session = s }))
                .Where(x => x.Session.IsActive && x.Session.EndTime > utcNow)
                .OrderBy(x => x.Session.StartTime)
                .Select(x =>
                {
                    var enrolled = x.Course.StudentCourses.Count;
                    var attendee = x.Session.AttendanceRecords.Count(r => r.IsPresent);
                    var rate = enrolled > 0
                        ? Math.Round((double)attendee / enrolled * 100.0, 1)
                        : 0.0;
                    return new TeacherActiveSessionDto
                    {
                        SessionId = x.Session.Id,
                        CourseId = x.Course.Id,
                        CourseCode = x.Course.CourseCode,
                        CourseName = x.Course.CourseName,
                        ClassroomName = "",
                        StartTime = _timeService.ToLocalTime(x.Session.StartTime),
                        EndTime = _timeService.ToLocalTime(x.Session.EndTime),
                        AttendeeCount = attendee,
                        EnrolledCount = enrolled,
                        AttendanceRate = rate,
                        SessionCode = x.Session.SessionCode ?? string.Empty,
                    };
                }).ToList();

            var riskStudents = new List<TeacherRiskStudentDto>();
            foreach (var course in courses)
            {
                var courseSessions = course.AttendanceSessions
                    .Where(s => s.StartTime >= thisMonthStart && !s.ExamSessionId.HasValue)
                    .ToList();
                var theoreticalSessionIds = courseSessions.Where(s => s.SessionType == "Theoretical").Select(s => s.Id).ToHashSet();
                var practicalSessionIds = courseSessions.Where(s => s.SessionType == "Practical").Select(s => s.Id).ToHashSet();
                var totalSessions = courseSessions.Count;
                if (totalSessions == 0) continue;

                var theoreticalLimit = course.TheoreticalAbsenceLimit ?? 0;
                var practicalLimit = course.PracticalAbsenceLimit ?? 0;

                foreach (var enrollment in course.StudentCourses.Where(sc => sc.IsActive && sc.Student != null))
                {
                    var studentRecords = courseSessions
                        .SelectMany(s => s.AttendanceRecords.Where(r => r.StudentId == enrollment.StudentId))
                        .ToList();

                    var attended = studentRecords.Count(r => r.IsPresent);
                    var theoreticalAttended = studentRecords.Count(r => r.IsPresent && theoreticalSessionIds.Contains(r.SessionId));
                    var practicalAttended = studentRecords.Count(r => r.IsPresent && practicalSessionIds.Contains(r.SessionId));
                    var theoreticalAbsences = Math.Max(0, theoreticalSessionIds.Count - theoreticalAttended);
                    var practicalAbsences = Math.Max(0, practicalSessionIds.Count - practicalAttended);
                    var rate = totalSessions > 0
                        ? Math.Round((double)attended / totalSessions * 100.0, 1)
                        : 0.0;

                    string? riskLevel = null;
                    int limit = 0;
                    int currentAbsences = 0;
                    if (theoreticalLimit > 0 && theoreticalAbsences >= theoreticalLimit)
                    {
                        riskLevel = "Critical"; limit = theoreticalLimit; currentAbsences = theoreticalAbsences;
                    }
                    else if (practicalLimit > 0 && practicalAbsences >= practicalLimit)
                    {
                        riskLevel = "Critical"; limit = practicalLimit; currentAbsences = practicalAbsences;
                    }
                    else if (theoreticalLimit > 0 && theoreticalAbsences >= theoreticalLimit - 1)
                    {
                        riskLevel = "Warning"; limit = theoreticalLimit; currentAbsences = theoreticalAbsences;
                    }
                    else if (practicalLimit > 0 && practicalAbsences >= practicalLimit - 1)
                    {
                        riskLevel = "Warning"; limit = practicalLimit; currentAbsences = practicalAbsences;
                    }

                    if (riskLevel != null && enrollment.Student != null)
                    {
                        riskStudents.Add(new TeacherRiskStudentDto
                        {
                            StudentId = enrollment.Student.Id,
                            StudentNumber = enrollment.Student.StudentNumber ?? string.Empty,
                            FullName = $"{enrollment.Student.FirstName} {enrollment.Student.LastName}".Trim(),
                            CourseId = course.Id,
                            CourseCode = course.CourseCode,
                            CourseName = course.CourseName,
                            RiskLevel = riskLevel,
                            AttendanceRate = rate,
                            CurrentAbsences = currentAbsences,
                            AbsenceLimit = limit,
                            RemainingAbsences = Math.Max(0, limit - currentAbsences),
                        });
                    }
                }
            }
            var topRiskStudents = riskStudents
                .OrderBy(r => r.RiskLevel == "Critical" ? 0 : 1)
                .ThenBy(r => r.RemainingAbsences)
                .Take(10)
                .ToList();
            statistics.RiskStudentsCount = riskStudents.Count;

            var coursePerformanceDtos = courseDtos.Select(c => new TeacherCoursePerformanceDto
            {
                CourseId = c.CourseId,
                CourseCode = c.CourseCode,
                CourseName = c.CourseName,
                AttendanceRate = perCourseRate.TryGetValue(c.CourseId, out var r) ? r : c.AttendanceRate,
                TotalSessions = c.TotalSessions,
                EnrolledStudents = c.StudentCount,
                AtRiskCount = riskStudents.Count(r2 => r2.CourseId == c.CourseId),
            }).ToList();

            var recentActivities = new List<TeacherActivityLogDto>();
            try
            {
                var rawLogs = await _context.AuditLogs
                    .AsNoTracking()
                    .Where(a => a.UserId == teacherId
                                && !a.Action.StartsWith("LOGIN")
                                && !a.Action.StartsWith("LOGOUT")
                                && !a.Action.StartsWith("TOKEN")
                                && !a.Action.StartsWith("WEBAUTHN")
                                && !a.Action.StartsWith("DPOP")
                                && !a.Action.StartsWith("AUTH"))
                    .OrderByDescending(a => a.CreatedAt)
                    .Take(10)
                    .Select(a => new { a.Id, a.Action, a.Details, a.CreatedAt })
                    .ToListAsync();

                recentActivities = rawLogs.Select(a => new TeacherActivityLogDto
                {
                    Id = a.Id,
                    ActionType = a.Action,
                    Description = !string.IsNullOrWhiteSpace(a.Details)
                        ? a.Details
                        : GetReadableActionLabel(a.Action),
                    Timestamp = a.CreatedAt,
                    CourseName = null,
                }).ToList();
            }
            catch
            {
                recentActivities = new List<TeacherActivityLogDto>();
            }

            return new TeacherDashboardDto
            {
                Statistics = statistics,
                Courses = courseDtos.OrderBy(c => c.CourseCode).ToList(),
                TodaySchedule = todaySchedule,
                RecentSessions = recentSessions,
                Performance = performance,
                UpcomingCourses = upcomingCourses.OrderBy(c => c.DayOfWeek).ThenBy(c => c.StartTime).ToList(),
                ActiveSessions = activeSessionDtos,
                RiskStudents = topRiskStudents,
                CoursePerformance = coursePerformanceDtos,
                RecentActivities = recentActivities,
            };
            });
        }

        public async Task<StudentDashboardDto> GetStudentDashboardAsync(int studentId, int? semesterId = null)
        {
            return await _cache.GetOrCreateAsync($"StudentDashboard_{studentId}_{semesterId}", async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);

            var now = GetLocalNow();
            var today = now.Date;
            var thisWeekStart = today.AddDays(-(int)today.DayOfWeek + 1);
            var todayDayOfWeek = (int)today.DayOfWeek;

            DateTime? semesterStart = null;
            DateTime? semesterEnd = null;
            if (semesterId.HasValue)
            {
                var semester = await _context.Semesters.FindAsync(semesterId.Value);
                if (semester != null)
                {
                    semesterStart = semester.StartDate;
                    semesterEnd = semester.EndDate;
                }
            }

            var enrollments = await _context.StudentCourses
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.Semester)
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.AttendanceSessions)
                        .ThenInclude(s => s.AttendanceRecords)
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.SessionTemplates)
                        .ThenInclude(st => st.Classroom)
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.SingleSessions)
                        .ThenInclude(ss => ss.Classroom)
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.ExamSessions.Where(es => es.IsActive))
                .Where(sc => sc.StudentId == studentId && sc.IsActive && sc.Course != null && sc.Course.IsActive && (semesterId.HasValue ? sc.Course.SemesterId == semesterId.Value : sc.Course.Semester!.IsCurrent))
                .ToListAsync();

            var courses = enrollments.Select(e => e.Course).ToList();

            var totalCourses = courses.Count;
            var allSessions = courses.SelectMany(c => c.AttendanceSessions)
                .Where(s => !semesterStart.HasValue || (s.StartTime >= semesterStart && s.StartTime <= semesterEnd))
                .ToList();
            var totalSessions = allSessions.Count;

            var attendedSessions = allSessions.Count(s =>
                s.AttendanceRecords.Any(ar => ar.StudentId == studentId && ar.IsLocationValid));

            var missedSessions = totalSessions - attendedSessions;
            var overallAttendanceRate = totalSessions > 0 ? (double)attendedSessions / totalSessions * 100 : 0;

            var allAbsenceLimits = await _absenceLimitService.GetStudentAllAbsenceLimitsAsync(studentId);
            var coursesAtRisk = allAbsenceLimits.Count(l => l.IsAtRisk);

            var statistics = new StudentStatisticsDto
            {
                TotalCourses = totalCourses,
                TotalSessions = totalSessions,
                AttendedSessions = attendedSessions,
                MissedSessions = missedSessions,
                OverallAttendanceRate = Math.Round(overallAttendanceRate, 2),
                CoursesAtRisk = coursesAtRisk
            };

            var courseStatuses = courses.Select(course =>
            {
                var courseSessions = course.AttendanceSessions
                    .Where(s => !semesterStart.HasValue || (s.StartTime >= semesterStart && s.StartTime <= semesterEnd))
                    .ToList();
                var courseAttended = courseSessions.Count(s =>
                    s.AttendanceRecords.Any(ar => ar.StudentId == studentId && ar.IsLocationValid));
                var courseMissed = courseSessions.Count - courseAttended;
                var courseRate = courseSessions.Count > 0 ? (double)courseAttended / courseSessions.Count * 100 : 0;

                var theoreticalSessions = courseSessions.Where(s => s.SessionType == "Theoretical").ToList();
                var practicalSessions = courseSessions.Where(s => s.SessionType == "Practical").ToList();

                var theoreticalAbsences = theoreticalSessions.Count - theoreticalSessions.Count(s =>
                    s.AttendanceRecords.Any(ar => ar.StudentId == studentId && ar.IsLocationValid));

                var practicalAbsences = practicalSessions.Count - practicalSessions.Count(s =>
                    s.AttendanceRecords.Any(ar => ar.StudentId == studentId && ar.IsLocationValid));

                var status = courseRate >= 90 ? "Excellent" :
                            courseRate >= 80 ? "Good" :
                            courseRate >= 70 ? "Warning" : "Critical";

                var firstTemplate = course.SessionTemplates.FirstOrDefault(st => st.IsActive);

                return new StudentCourseStatusDto
                {
                    CourseId = course.Id,
                    CourseCode = course.CourseCode,
                    CourseName = course.CourseName,
                    CourseType = course.CourseType,
                    TeacherName = course.Teacher != null ? $"{course.Teacher.FirstName} {course.Teacher.LastName}" : "",
                    TotalSessions = courseSessions.Count,
                    AttendedSessions = courseAttended,
                    MissedSessions = courseMissed,
                    AttendanceRate = Math.Round(courseRate, 2),
                    Status = status,
                    TheoreticalAbsenceLimit = course.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = course.PracticalAbsenceLimit,
                    TheoreticalAbsences = theoreticalAbsences,
                    PracticalAbsences = practicalAbsences,
                    DayOfWeek = firstTemplate?.DayOfWeek ?? 0,
                    StartTime = firstTemplate?.StartTime ?? TimeSpan.Zero,
                    EndTime = firstTemplate?.EndTime ?? TimeSpan.Zero
                };
            }).ToList();

            var todaySchedule = new List<TodayStudentScheduleDto>();

            var utcOffset = _timeService.GetUtcOffset();

            var todayTemplateIds = courses
                .SelectMany(c => c.SessionTemplates)
                .Where(st => st.IsActive && st.DayOfWeek == todayDayOfWeek)
                .Select(st => st.Id)
                .ToList();

            var todayOverridesMap = todayTemplateIds.Count == 0
                ? new Dictionary<int, Models.SessionTemplateOverride>()
                : (await _context.SessionTemplateOverrides
                    .AsNoTracking()
                    .Include(o => o.OverrideClassroom)
                    .Include(o => o.OverrideTeacher)
                    .Where(o => o.IsActive
                                && o.OverrideDate.Date == today
                                && todayTemplateIds.Contains(o.SessionTemplateId))
                    .ToListAsync())
                    .ToDictionary(o => o.SessionTemplateId);

            var todayStartUtc = today.Add(-utcOffset);
            var todayEndUtc = todayStartUtc.AddDays(1);

            foreach (var course in courses)
            {
                if (course.Semester != null && course.Semester.IsDateInExamPeriod(today))
                    continue;

                if (course.ExamSessions.Any(es => es.StartDateTime >= todayStartUtc && es.StartDateTime < todayEndUtc))
                    continue;

                var todayTemplates = course.SessionTemplates
                    .Where(st => st.IsActive && st.DayOfWeek == todayDayOfWeek)
                    .ToList();

                foreach (var template in todayTemplates)
                {
                    var templateStartUtc = today.Add(template.StartTime).Add(-utcOffset);
                    var templateEndUtc = today.Add(template.EndTime).Add(-utcOffset);

                    var activeSession = course.AttendanceSessions
                        .FirstOrDefault(s =>
                            s.IsActive &&
                            s.StartTime >= templateStartUtc.AddMinutes(-30) &&
                            s.StartTime <= templateEndUtc);

                    var studentRecord = activeSession?.AttendanceRecords
                        .FirstOrDefault(ar => ar.StudentId == studentId);
                    var alreadyAttended = studentRecord != null;

                    var sessionStart = today.Add(template.StartTime);
                    var sessionEnd = today.Add(template.EndTime);
                    var templateStatus = alreadyAttended && studentRecord!.Status == AttendanceStatus.Pending ? "Pending" :
                                        alreadyAttended ? "Attended" :
                                        activeSession != null ? "Active" :
                                        now < sessionStart ? "Upcoming" :
                                        now > sessionEnd ? "Completed" : "InProgress";

                    List<BlockTimeRangeDto>? blockRanges = null;
                    if (activeSession?.BlockGroupId != null)
                    {
                        blockRanges = course.AttendanceSessions
                            .Where(s => s.BlockGroupId == activeSession.BlockGroupId)
                            .OrderBy(s => s.StartTime)
                            .Select(s => new BlockTimeRangeDto
                            {
                                StartTime = DateTime.SpecifyKind(s.StartTime, DateTimeKind.Utc),
                                EndTime = DateTime.SpecifyKind(s.EndTime, DateTimeKind.Utc)
                            })
                            .ToList();
                    }

                    todayOverridesMap.TryGetValue(template.Id, out var todayOverride);

                    todaySchedule.Add(new TodayStudentScheduleDto
                    {
                        CourseId = course.Id,
                        CourseCode = course.CourseCode,
                        CourseName = course.CourseName,
                        TeacherName = course.Teacher != null ? $"{course.Teacher.FirstName} {course.Teacher.LastName}" : "",
                        StartTime = template.StartTime,
                        EndTime = template.EndTime,
                        ClassroomName = template.Classroom?.Name ?? "",
                        BuildingName = template.Classroom?.BuildingName ?? "",
                        SessionType = template.SessionType,
                        HasActiveSession = activeSession != null,
                        ActiveSessionId = activeSession?.Id,
                        AlreadyAttended = alreadyAttended,
                        Status = templateStatus,
                        BlockGroupId = activeSession?.BlockGroupId,
                        BlockSize = activeSession?.BlockSize,
                        BlockTimeRanges = blockRanges,
                        HasOverride = todayOverride != null,
                        OverrideClassroomName = todayOverride?.OverrideClassroom?.Name,
                        OverrideBuildingName = todayOverride?.OverrideClassroom?.BuildingName,
                        OverrideStartTime = todayOverride?.OverrideStartTime,
                        OverrideEndTime = todayOverride?.OverrideEndTime,
                        IsCancelled = todayOverride?.IsCancelled ?? false,
                        OverrideTeacherId = todayOverride?.OverrideTeacherId,
                        OverrideTeacherName = todayOverride?.OverrideTeacher != null
                            ? $"{todayOverride.OverrideTeacher.FirstName} {todayOverride.OverrideTeacher.LastName}"
                            : null,
                        OverrideNotes = todayOverride?.Notes,
                        CanCheckIn = !(todayOverride?.IsCancelled ?? false) && activeSession != null && !alreadyAttended
                    });
                }

                var todaySingleSessions = course.SingleSessions
                    .Where(ss => ss.IsActive && _timeService.ToLocalTime(ss.StartDateTime).Date == today)
                    .ToList();

                foreach (var single in todaySingleSessions)
                {
                    var singleStartLocal = _timeService.ToLocalTime(single.StartDateTime);
                    var singleEndLocal = _timeService.ToLocalTime(single.EndDateTime);

                    var activeSession = course.AttendanceSessions
                        .FirstOrDefault(s =>
                            s.IsActive &&
                            s.StartTime >= single.StartDateTime.AddMinutes(-30) &&
                            s.StartTime <= single.EndDateTime);

                    var singleStudentRecord = activeSession?.AttendanceRecords
                        .FirstOrDefault(ar => ar.StudentId == studentId);
                    var alreadyAttended = singleStudentRecord != null;

                    var singleStart = today.Add(singleStartLocal.TimeOfDay);
                    var singleEnd = today.Add(singleEndLocal.TimeOfDay);
                    var singleStatus = alreadyAttended && singleStudentRecord!.Status == AttendanceStatus.Pending ? "Pending" :
                                      alreadyAttended ? "Attended" :
                                      activeSession != null ? "Active" :
                                      now < singleStart ? "Upcoming" :
                                      now > singleEnd ? "Completed" : "InProgress";

                    todaySchedule.Add(new TodayStudentScheduleDto
                    {
                        CourseId = course.Id,
                        CourseCode = course.CourseCode,
                        CourseName = course.CourseName,
                        TeacherName = course.Teacher != null ? $"{course.Teacher.FirstName} {course.Teacher.LastName}" : "",
                        StartTime = singleStartLocal.TimeOfDay,
                        EndTime = singleEndLocal.TimeOfDay,
                        ClassroomName = single.Classroom?.Name ?? "",
                        BuildingName = single.Classroom?.BuildingName ?? "",
                        SessionType = single.SessionType,
                        HasActiveSession = activeSession != null,
                        ActiveSessionId = activeSession?.Id,
                        AlreadyAttended = alreadyAttended,
                        Status = singleStatus
                    });
                }
            }

            todaySchedule = todaySchedule.OrderBy(s => s.StartTime).ToList();

            statistics.TodayScheduleCount = todaySchedule.Count;

            var recentAttendances = allSessions
                .OrderByDescending(s => s.StartTime)
                .Take(10)
                .Select(s =>
                {
                    var record = s.AttendanceRecords.FirstOrDefault(ar => ar.StudentId == studentId);
                    var isPresent = record != null;
                    var status = !isPresent ? "KatÄ±lmadÄ±" :
                                record!.Status == AttendanceStatus.Pending ? "Bekleniyor" :
                                record.IsLocationValid ? "KatÄ±ldÄ±" : "SÄ±nÄ±f DÄ±ÅŸÄ±nda";

                    return new RecentAttendanceDto
                    {
                        SessionId = s.Id,
                        CourseCode = s.Course?.CourseCode ?? "",
                        CourseName = s.Course?.CourseName ?? "",
                        SessionDate = s.StartTime,
                        CheckinTime = record?.Timestamp,
                        IsPresent = isPresent,
                        IsValidLocation = record?.IsLocationValid,
                        DistanceFromClassroom = record?.DistanceFromClassroom != null ? (double)record.DistanceFromClassroom.Value : null,
                        Status = status
                    };
                })
                .ToList();

            var courseRates = courseStatuses.Where(c => c.TotalSessions > 0).ToList();
            var bestCourse = courseRates.OrderByDescending(c => c.AttendanceRate).FirstOrDefault();
            var worstCourse = courseRates.OrderBy(c => c.AttendanceRate).FirstOrDefault();

            var sortedAttendances = allSessions
                .OrderByDescending(s => s.StartTime)
                .Select(s => s.AttendanceRecords.Any(ar => ar.StudentId == studentId && ar.IsLocationValid))
                .ToList();

            var consecutiveAttendance = 0;
            foreach (var attended in sortedAttendances)
            {
                if (attended) consecutiveAttendance++;
                else break;
            }

            var thisWeekSessions = allSessions.Where(s => s.StartTime >= thisWeekStart).ToList();
            var thisWeekAttendance = thisWeekSessions.Count(s =>
                s.AttendanceRecords.Any(ar => ar.StudentId == studentId && ar.IsLocationValid));

            var performance = new StudentPerformanceDto
            {
                BestCourseRate = bestCourse?.AttendanceRate ?? 0,
                BestCourseName = bestCourse?.CourseName ?? "Yok",
                WorstCourseRate = worstCourse?.AttendanceRate ?? 0,
                WorstCourseName = worstCourse?.CourseName ?? "Yok",
                ConsecutiveAttendance = consecutiveAttendance,
                ThisWeekAttendance = thisWeekAttendance,
                ThisWeekTotal = thisWeekSessions.Count
            };

            var riskCourses = new List<StudentRiskDto>();

            foreach (var limit in allAbsenceLimits.Where(l => l.IsAtRisk))
            {
                if (limit.TheoreticalRiskLevel != AbsenceRiskLevel.Safe)
                {
                    riskCourses.Add(new StudentRiskDto
                    {
                        CourseId = limit.CourseId,
                        CourseCode = limit.CourseCode,
                        CourseName = limit.CourseName,
                        RiskLevel = limit.TheoreticalRiskLevel,
                        RiskType = "Theoretical",
                        CurrentAbsences = limit.TheoreticalAbsences,
                        AbsenceLimit = limit.TheoreticalAbsenceLimit ?? 0,
                        RemainingAbsences = limit.TheoreticalRemainingAbsences ?? 0
                    });
                }

                if (limit.PracticalRiskLevel != AbsenceRiskLevel.Safe)
                {
                    riskCourses.Add(new StudentRiskDto
                    {
                        CourseId = limit.CourseId,
                        CourseCode = limit.CourseCode,
                        CourseName = limit.CourseName,
                        RiskLevel = limit.PracticalRiskLevel,
                        RiskType = "Practical",
                        CurrentAbsences = limit.PracticalAbsences,
                        AbsenceLimit = limit.PracticalAbsenceLimit ?? 0,
                        RemainingAbsences = limit.PracticalRemainingAbsences ?? 0
                    });
                }
            }

            return new StudentDashboardDto
            {
                Statistics = statistics,
                Courses = courseStatuses.OrderBy(c => c.CourseCode).ToList(),
                TodaySchedule = todaySchedule,
                RecentAttendances = recentAttendances,
                Performance = performance,
                RiskCourses = riskCourses.OrderBy(r => r.RemainingAbsences).ToList()
            };
            });
        }

        public async Task<List<TodaySessionDto>> GetTodayDepartmentSessionsAsync(int departmentId)
        {
            var today = GetLocalNow().Date;
            var sessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                .ThenInclude(c => c.Teacher)
                .Where(s => s.Course.DepartmentId == departmentId && s.StartTime.Date == today)
                .Select(s => new TodaySessionDto
                {
                    CourseName = s.Course.CourseName,
                    TeacherName = s.Course.Teacher.FirstName + " " + s.Course.Teacher.LastName,
                    StartTime = _timeService.ToLocalTime(s.StartTime),
                    EndTime = _timeService.ToLocalTime(s.EndTime),
                    IsActive = s.IsActive
                })
                .ToListAsync();
            return sessions;
        }

        public async Task<DepartmentStatsDto> GetDepartmentStatsAsync(int departmentId)
        {
            var department = await _context.Departments
                .Include(d => d.Users)
                .Include(d => d.Courses)
                .FirstOrDefaultAsync(d => d.Id == departmentId);

            if (department == null)
            {
                return null;
            }

            return new DepartmentStatsDto
            {
                DepartmentName = department.Name,
                TotalStudents = department.Users.Count(u => u.UserType == "Student" && u.IsActive),
                TotalTeachers = department.Users.Count(u => u.UserType == "Teacher" && u.IsActive),
                TotalCourses = department.Courses.Count(c => c.IsActive)
            };
        }

        public async Task<AttendanceStatsDto> GetAttendanceStatsAsync(int departmentId, DateTime? startDate, DateTime? endDate)
        {
            var query = _context.AttendanceRecords
                .Include(ar => ar.Session)
                .ThenInclude(s => s.Course)
                .Where(ar => ar.Session.Course.DepartmentId == departmentId);

            if (startDate.HasValue)
            {
                query = query.Where(ar => ar.Timestamp >= startDate.Value);
            }

            if (endDate.HasValue)
            {
                query = query.Where(ar => ar.Timestamp <= endDate.Value);
            }

            var records = await query.ToListAsync();

            return new AttendanceStatsDto
            {
                TotalRecords = records.Count,
                ValidRecords = records.Count(r => r.IsLocationValid),
                InvalidRecords = records.Count(r => !r.IsLocationValid)
            };
        }

        public async Task<List<ActivityLogDto>> GetDepartmentActivitiesAsync(int departmentId, int limit)
        {
            var activities = new List<ActivityLogDto>();
            var idCounter = 1;

            var recentSessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Include(s => s.AttendanceRecords)
                .Where(s => s.Course.DepartmentId == departmentId)
                .OrderByDescending(s => s.StartTime)
                .Take(limit)
                .ToListAsync();

            foreach (var session in recentSessions)
            {
                var attendeeCount = session.AttendanceRecords.Count(ar => ar.IsLocationValid);
                activities.Add(new ActivityLogDto
                {
                    Id = idCounter++,
                    Timestamp = session.StartTime,
                    Activity = $"Yoklama alÄ±ndÄ± - {session.Course.CourseName} ({attendeeCount} katÄ±lÄ±m)",
                    ActivityType = "attendance",
                    EntityName = session.Course.CourseName,
                    EntityId = session.Id
                });
            }

            var recentExcuses = await _context.Excuses
                .Include(e => e.Student)
                .Include(e => e.AttendanceRecord)
                    .ThenInclude(ar => ar.Session)
                        .ThenInclude(s => s.Course)
                .Where(e => e.Student.DepartmentId == departmentId)
                .OrderByDescending(e => e.SubmittedAt)
                .Take(limit)
                .ToListAsync();

            foreach (var excuse in recentExcuses)
            {
                var statusText = GetExcuseStatusText(excuse.Status);
                activities.Add(new ActivityLogDto
                {
                    Id = idCounter++,
                    Timestamp = excuse.SubmittedAt,
                    Activity = $"Mazeret bildirimi - {excuse.Student.FirstName} {excuse.Student.LastName} ({statusText})",
                    ActivityType = "excuse",
                    EntityName = $"{excuse.Student.FirstName} {excuse.Student.LastName}",
                    EntityId = excuse.Id
                });
            }

            var recentUsers = await _context.Users
                .Where(u => u.DepartmentId == departmentId && u.IsActive)
                .OrderByDescending(u => u.CreatedDate)
                .Take(limit)
                .ToListAsync();

            foreach (var user in recentUsers)
            {
                var userType = user.UserType == "Student" ? "Ã–ÄŸrenci" :
                              user.UserType == "Teacher" ? "Ã–ÄŸretmen" : "KullanÄ±cÄ±";
                activities.Add(new ActivityLogDto
                {
                    Id = idCounter++,
                    Timestamp = user.CreatedDate,
                    Activity = $"Yeni {userType} kaydÄ± - {user.FirstName} {user.LastName}",
                    ActivityType = "user",
                    EntityName = $"{user.FirstName} {user.LastName}",
                    EntityId = user.Id
                });
            }

            return activities
                .OrderByDescending(a => a.Timestamp)
                .Take(limit)
                .ToList();
        }

        public async Task<List<ActivityLogDto>> GetTeacherActivitiesAsync(int teacherId, int limit)
        {
            var activities = new List<ActivityLogDto>();
            var idCounter = 1;

            var recentSessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Include(s => s.AttendanceRecords)
                .Where(s => s.Course.TeacherId == teacherId)
                .OrderByDescending(s => s.StartTime)
                .Take(limit)
                .ToListAsync();

            foreach (var session in recentSessions)
            {
                var attendeeCount = session.AttendanceRecords.Count(ar => ar.IsLocationValid);
                var totalStudents = await _context.StudentCourses
                    .CountAsync(sc => sc.CourseId == session.CourseId && sc.IsActive);
                
                activities.Add(new ActivityLogDto
                {
                    Id = idCounter++,
                    Timestamp = session.StartTime,
                    Activity = $"Yoklama alÄ±ndÄ± - {session.Course.CourseName} ({attendeeCount}/{totalStudents} katÄ±lÄ±m)",
                    ActivityType = "attendance",
                    EntityName = session.Course.CourseName,
                    EntityId = session.Id
                });
            }

            var teacherCourseIds = await _context.Courses
                .Where(c => c.TeacherId == teacherId && c.IsActive)
                .Select(c => c.Id)
                .ToListAsync();

            var recentExcuses = await _context.Excuses
                .Include(e => e.Student)
                .Include(e => e.AttendanceRecord)
                    .ThenInclude(ar => ar.Session)
                        .ThenInclude(s => s.Course)
                .Where(e => teacherCourseIds.Contains(e.AttendanceRecord.Session.CourseId))
                .OrderByDescending(e => e.SubmittedAt)
                .Take(limit)
                .ToListAsync();

            foreach (var excuse in recentExcuses)
            {
                var statusText = GetExcuseStatusText(excuse.Status);
                activities.Add(new ActivityLogDto
                {
                    Id = idCounter++,
                    Timestamp = excuse.SubmittedAt,
                    Activity = $"Mazeret - {excuse.Student.FirstName} {excuse.Student.LastName} - {excuse.AttendanceRecord.Session.Course.CourseName} ({statusText})",
                    ActivityType = "excuse",
                    EntityName = excuse.AttendanceRecord.Session.Course.CourseName,
                    EntityId = excuse.Id
                });
            }

            return activities
                .OrderByDescending(a => a.Timestamp)
                .Take(limit)
                .ToList();
        }

        public async Task<List<ActivityLogDto>> GetStudentActivitiesAsync(int studentId, int limit)
        {
            var activities = new List<ActivityLogDto>();
            var idCounter = 1;

            var recentAttendances = await _context.AttendanceRecords
                .Include(ar => ar.Session)
                    .ThenInclude(s => s.Course)
                .Where(ar => ar.StudentId == studentId)
                .OrderByDescending(ar => ar.Timestamp)
                .Take(limit)
                .ToListAsync();

            foreach (var attendance in recentAttendances)
            {
                var statusText = attendance.IsLocationValid ? "KatÄ±ldÄ±" : "SÄ±nÄ±f dÄ±ÅŸÄ±nda";
                activities.Add(new ActivityLogDto
                {
                    Id = idCounter++,
                    Timestamp = attendance.Timestamp,
                    Activity = $"Yoklama - {attendance.Session.Course.CourseName} ({statusText})",
                    ActivityType = "attendance",
                    EntityName = attendance.Session.Course.CourseName,
                    EntityId = attendance.Id
                });
            }

            var recentExcuses = await _context.Excuses
                .Include(e => e.AttendanceRecord)
                    .ThenInclude(ar => ar.Session)
                        .ThenInclude(s => s.Course)
                .Where(e => e.StudentId == studentId)
                .OrderByDescending(e => e.SubmittedAt)
                .Take(limit)
                .ToListAsync();

            foreach (var excuse in recentExcuses)
            {
                var statusText = GetExcuseStatusText(excuse.Status);
                activities.Add(new ActivityLogDto
                {
                    Id = idCounter++,
                    Timestamp = excuse.SubmittedAt,
                    Activity = $"Mazeret bildirimi - {excuse.AttendanceRecord.Session.Course.CourseName} ({statusText})",
                    ActivityType = "excuse",
                    EntityName = excuse.AttendanceRecord.Session.Course.CourseName,
                    EntityId = excuse.Id
                });
            }

            return activities
                .OrderByDescending(a => a.Timestamp)
                .Take(limit)
                .ToList();
        }
        
        private string GetExcuseStatusText(ExcuseStatus status) =>
            status switch
            {
                ExcuseStatus.Pending => "bekliyor",
                ExcuseStatus.Approved => "onaylandÄ±",
                ExcuseStatus.Rejected => "reddedildi",
                _ => "bilinmiyor"
            };

        private string GetDayOfWeekName(int dayOfWeek)
        {
            return dayOfWeek switch
            {
                0 => "Pazar",
                1 => "Pazartesi",
                2 => "SalÄ±",
                3 => "Ã‡arÅŸamba",
                4 => "PerÅŸembe",
                5 => "Cuma",
                6 => "Cumartesi",
                _ => "Bilinmiyor"
            };
        }

        private static string GetReadableActionLabel(string? action)
        {
            if (string.IsNullOrWhiteSpace(action)) return "Ä°ÅŸlem";
            return action switch
            {
                "SESSION_STARTED" => "Yoklama oturumu baÅŸlatÄ±ldÄ±",
                "SESSION_FINALIZED" => "Yoklama oturumu sonuÃ§landÄ±rÄ±ldÄ±",
                "SESSION_ENDED" => "Yoklama oturumu kapatÄ±ldÄ±",
                "ATTENDANCE_RECORDED" => "Yoklama kaydedildi",
                "ATTENDANCE_UPDATED" => "Yoklama gÃ¼ncellendi",
                "EXCUSE_APPROVED" => "Mazeret onaylandÄ±",
                "EXCUSE_REJECTED" => "Mazeret reddedildi",
                "COURSE_CREATED" => "Ders oluÅŸturuldu",
                "COURSE_UPDATED" => "Ders gÃ¼ncellendi",
                "COURSE_DELETED" => "Ders silindi",
                "COURSE_STUDENT_ASSIGNED" => "Ã–ÄŸrenci derse atandÄ±",
                "COURSE_STUDENTS_BULK_ASSIGNED" => "Ã–ÄŸrenciler toplu atandÄ±",
                "COURSE_STUDENTS_EXCEL_IMPORTED" => "Ã–ÄŸrenciler Excel'den iÃ§e aktarÄ±ldÄ±",
                _ => action.Replace('_', ' ').ToLowerInvariant()
            };
        }
    }
}
