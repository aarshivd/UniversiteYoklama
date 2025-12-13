using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace UniversiteYoklamaAPI.Services
{
    public class DashboardService : IDashboardService
    {
        private readonly ApplicationDbContext _context;

        public DashboardService(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<AdminDashboardDto> GetAdminDashboardAsync()
        {
            var today = DateTime.Today;
            var last30Days = DateTime.Today.AddDays(-30);
            var last12Months = DateTime.Today.AddMonths(-12); // AylÄ±k veriler iÃ§in son 12 ay

            // Sistem Ä°statistikleri
            var totalCourses = await _context.Courses.CountAsync(c => c.IsActive);
            var totalStudents = await _context.Users.CountAsync(u => u.UserType == "Student" && u.IsActive);
            var totalTeachers = await _context.Users.CountAsync(u => u.UserType == "Teacher" && u.IsActive);
            var totalClassrooms = await _context.Classrooms.CountAsync();

            var allSessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                    .ThenInclude(c => c.StudentCourses)
                .Include(s => s.AttendanceRecords)
                .Include(s => s.Course.Teacher)
                .Include(s => s.Classroom)  // Session'Ä±n kendi Classroom'Ä±
                .Where(s => s.StartTime >= last30Days)
                .ToListAsync();

            var totalSessions = allSessions.Count;
            var todaySessions = allSessions.Count(s => s.StartTime.Date == today);

            var activeSessions = allSessions.Where(s => s.IsActive && s.EndTime > DateTime.Now).ToList();

            // Genel katÄ±lÄ±m oranÄ± (son 30 gÃ¼n)
            var totalPossibleAttendance = 0;
            var totalActualAttendance = 0;

            foreach (var session in allSessions)
            {
                var courseStudents = session.Course.StudentCourses.Count(sc => sc.IsActive);
                totalPossibleAttendance += courseStudents;
                totalActualAttendance += session.AttendanceRecords.Count(ar => ar.IsLocationValid);
            }

            var overallAttendanceRate = totalPossibleAttendance > 0
                ? (double)totalActualAttendance / totalPossibleAttendance * 100
                : 0;

            // BugÃ¼nkÃ¼ katÄ±lÄ±m oranÄ±
            var todayTotalPossible = 0;
            var todayTotalActual = 0;

            foreach (var session in allSessions.Where(s => s.StartTime.Date == today))
            {
                var courseStudents = session.Course.StudentCourses.Count(sc => sc.IsActive);
                todayTotalPossible += courseStudents;
                todayTotalActual += session.AttendanceRecords.Count(ar => ar.IsLocationValid);
            }

            var todayAttendanceRate = todayTotalPossible > 0
                ? (double)todayTotalActual / todayTotalPossible * 100
                : 0;

            var systemStats = new SystemStatisticsDto
            {
                TotalCourses = totalCourses,
                TotalStudents = totalStudents,
                TotalTeachers = totalTeachers,
                TotalSessions = totalSessions,
                TotalClassrooms = totalClassrooms,
                TodaySessions = todaySessions,
                TodayAttendance = todayTotalActual,
                OverallAttendanceRate = Math.Round(overallAttendanceRate, 2),
                TodayAttendanceRate = Math.Round(todayAttendanceRate, 2),
                ActiveSessionsCount = activeSessions.Count
            };

            // Son Yoklamalar (Son 10)
            var recentSessions = allSessions
                .OrderByDescending(s => s.StartTime)
                .Take(10)
                .Select(s => new RecentSessionDto
                {
                    SessionId = s.Id,
                    CourseCode = s.Course.CourseCode,
                    CourseName = s.Course.CourseName,
                    TeacherName = $"{s.Course.Teacher.FirstName} {s.Course.Teacher.LastName}",
                    StartTime = s.StartTime,
                    EndTime = s.EndTime,
                    TotalStudents = s.Course.StudentCourses.Count(sc => sc.IsActive),
                    AttendedStudents = s.AttendanceRecords.Count(ar => ar.IsLocationValid),
                    AttendanceRate = s.Course.StudentCourses.Count(sc => sc.IsActive) > 0
                        ? Math.Round((double)s.AttendanceRecords.Count(ar => ar.IsLocationValid) /
                                   s.Course.StudentCourses.Count(sc => sc.IsActive) * 100, 2)
                        : 0,
                    IsActive = s.IsActive
                })
                .ToList();

            // Ders Performans Ä°statistikleri
            var courseStats = await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.StudentCourses)
                .Include(c => c.AttendanceSessions)
                    .ThenInclude(s => s.AttendanceRecords)
                .Where(c => c.IsActive)
                .ToListAsync();

            var coursePerformances = courseStats.Select(course =>
            {
                var courseSessions = course.AttendanceSessions
                    .Where(s => s.StartTime >= last30Days)
                    .ToList();

                if (courseSessions.Count == 0)
                    return null;

                var studentCount = course.StudentCourses.Count(sc => sc.IsActive);
                var totalPossible = courseSessions.Count * studentCount;
                var totalActual = courseSessions.Sum(s => s.AttendanceRecords.Count(ar => ar.IsLocationValid));
                var attendanceRate = totalPossible > 0
                    ? (double)totalActual / totalPossible * 100
                    : 0;

                return new
                {
                    CourseId = course.Id,
                    CourseCode = course.CourseCode,
                    CourseName = course.CourseName,
                    TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                    TotalSessions = courseSessions.Count,
                    TotalStudents = studentCount,
                    AttendanceRate = Math.Round(attendanceRate, 2)
                };
            })
            .Where(c => c != null)
            .ToList();

            // En iyi performans gÃ¶steren dersler
            var topPerformingCourses = coursePerformances!
                .OrderByDescending(c => c!.AttendanceRate)
                .Take(5)
                .Select(c => new TopPerformingCourseDto
                {
                    CourseId = c!.CourseId,
                    CourseCode = c.CourseCode,
                    CourseName = c.CourseName,
                    TeacherName = c.TeacherName,
                    TotalSessions = c.TotalSessions,
                    TotalStudents = c.TotalStudents,
                    AttendanceRate = c.AttendanceRate
                })
                .ToList();

            // DÃ¼ÅŸÃ¼k performans gÃ¶steren dersler
            var lowPerformingCourses = coursePerformances!
                .Where(c => c!.AttendanceRate < 70)
                .OrderBy(c => c!.AttendanceRate)
                .Take(5)
                .Select(c => new LowPerformingCourseDto
                {
                    CourseId = c!.CourseId,
                    CourseCode = c.CourseCode,
                    CourseName = c.CourseName,
                    TeacherName = c.TeacherName,
                    TotalSessions = c.TotalSessions,
                    TotalStudents = c.TotalStudents,
                    AttendanceRate = c.AttendanceRate
                })
                .ToList();

            // *** AYLIK Ä°STATÄ°STÄ°KLER (Son 12 ay) ***
            var monthlySessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                    .ThenInclude(c => c.StudentCourses)
                .Include(s => s.AttendanceRecords)
                .Where(s => s.StartTime >= last12Months)
                .ToListAsync();

            var monthlyStats = monthlySessions
                .GroupBy(s => new { Year = s.StartTime.Year, Month = s.StartTime.Month })
                .Select(g => new MonthlyStatDto
                {
                    Date = new DateTime(g.Key.Year, g.Key.Month, 1),
                    SessionsCount = g.Count(),
                    TotalAttendance = g.Sum(s => s.AttendanceRecords.Count(ar => ar.IsLocationValid)),
                    PossibleAttendance = g.Sum(s => s.Course.StudentCourses.Count(sc => sc.IsActive)),
                    AttendanceRate = g.Sum(s => s.Course.StudentCourses.Count(sc => sc.IsActive)) > 0
                        ? Math.Round((double)g.Sum(s => s.AttendanceRecords.Count(ar => ar.IsLocationValid)) /
                                   g.Sum(s => s.Course.StudentCourses.Count(sc => sc.IsActive)) * 100, 2)
                        : 0
                })
                .OrderBy(m => m.Date)
                .ToList();

            // Risk istatistikleri
            var riskStudents = new List<(int studentId, string riskLevel)>();
            var coursesWithRisk = 0;

            foreach (var course in courseStats)
            {
                var hasRisk = false;
                foreach (var enrollment in course.StudentCourses.Where(sc => sc.IsActive))
                {
                    var theoreticalSessions = course.AttendanceSessions
                        .Where(s => s.SessionType == "Theoretical")
                        .ToList();

                    var practicalSessions = course.AttendanceSessions
                        .Where(s => s.SessionType == "Practical")
                        .ToList();

                    // Teorik devamsÄ±zlÄ±k kontrolÃ¼
                    if (course.TheoreticalAbsenceLimit.HasValue && theoreticalSessions.Any())
                    {
                        var theoreticalAttendances = theoreticalSessions
                            .SelectMany(s => s.AttendanceRecords)
                            .Count(ar => ar.StudentId == enrollment.StudentId && ar.IsLocationValid);

                        var theoreticalAbsences = theoreticalSessions.Count - theoreticalAttendances;

                        if (theoreticalAbsences >= course.TheoreticalAbsenceLimit.Value)
                        {
                            riskStudents.Add((enrollment.StudentId, "Critical"));
                            hasRisk = true;
                        }
                        else if (theoreticalAbsences == course.TheoreticalAbsenceLimit.Value - 1)
                        {
                            riskStudents.Add((enrollment.StudentId, "Warning"));
                            hasRisk = true;
                        }
                    }

                    // UygulamalÄ± devamsÄ±zlÄ±k kontrolÃ¼
                    if (course.PracticalAbsenceLimit.HasValue && practicalSessions.Any())
                    {
                        var practicalAttendances = practicalSessions
                            .SelectMany(s => s.AttendanceRecords)
                            .Count(ar => ar.StudentId == enrollment.StudentId && ar.IsLocationValid);

                        var practicalAbsences = practicalSessions.Count - practicalAttendances;

                        if (practicalAbsences >= course.PracticalAbsenceLimit.Value)
                        {
                            riskStudents.Add((enrollment.StudentId, "Critical"));
                            hasRisk = true;
                        }
                        else if (practicalAbsences == course.PracticalAbsenceLimit.Value - 1)
                        {
                            riskStudents.Add((enrollment.StudentId, "Warning"));
                            hasRisk = true;
                        }
                    }
                }

                if (hasRisk) coursesWithRisk++;
            }

            var riskStats = new RiskStatisticsDto
            {
                TotalRiskStudents = riskStudents.DistinctBy(r => r.studentId).Count(),
                CriticalRiskCount = riskStudents.Count(r => r.riskLevel == "Critical"),
                WarningRiskCount = riskStudents.Count(r => r.riskLevel == "Warning"),
                CoursesWithRisk = coursesWithRisk
            };

            // Aktif Oturumlar
            var activeSessionsList = activeSessions.Select(s => new ActiveSessionDto
            {
                SessionId = s.Id,
                CourseCode = s.Course.CourseCode,
                CourseName = s.Course.CourseName,
                TeacherName = $"{s.Course.Teacher.FirstName} {s.Course.Teacher.LastName}",
                ClassroomName = s.Classroom?.Name ?? "BelirtilmemiÅŸ",  // Session'Ä±n kendi Classroom'Ä±
                StartTime = s.StartTime,
                EndTime = s.EndTime,
                AttendedStudents = s.AttendanceRecords.Count(ar => ar.IsLocationValid),
                TotalStudents = s.Course.StudentCourses.Count(sc => sc.IsActive),
                CurrentAttendanceRate = s.Course.StudentCourses.Count(sc => sc.IsActive) > 0
                    ? Math.Round((double)s.AttendanceRecords.Count(ar => ar.IsLocationValid) /
                               s.Course.StudentCourses.Count(sc => sc.IsActive) * 100, 2)
                    : 0
            }).ToList();

            return new AdminDashboardDto
            {
                SystemStatistics = systemStats,
                RecentSessions = recentSessions,
                TopPerformingCourses = topPerformingCourses,
                LowPerformingCourses = lowPerformingCourses,
                MonthlyStats = monthlyStats, // DEÄžÄ°ÅžTÄ°RÄ°LDÄ°: DailyStats -> MonthlyStats
                RiskStatistics = riskStats,
                ActiveSessions = activeSessionsList
            };
        }

        public async Task<AdminDepartmentDashboardDto> GetAdminDepartmentDashboardAsync(int userId, int departmentId)
        {
            var today = DateTime.Today;
            var weekAgo = today.AddDays(-7);
            var monthAgo = today.AddDays(-30);
            var now = DateTime.Now;

            // Bölüm bilgisi
            var department = await _context.Departments
                .Include(d => d.Users)
                .Include(d => d.Courses)
                .Include(d => d.Classrooms)
                .FirstOrDefaultAsync(d => d.Id == departmentId);

            if (department == null)
            {
                return null;
            }

            // Temel istatistikler
            var totalStudents = department.Users.Count(u => u.UserType == "Student" && u.IsActive);
            var totalTeachers = department.Users.Count(u => u.UserType == "Teacher" && u.IsActive);
            var totalCourses = department.Courses.Count(c => c.IsActive);
            var totalClassrooms = department.Classrooms?.Count ?? 0;

            // Aktif oturumlar
            var activeSessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Where(s => s.IsActive && s.EndTime > now && s.Course.DepartmentId == departmentId)
                .CountAsync();

            // Bugünkü oturumlar
            var todaySessionsCount = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Where(s => s.StartTime.Date == today && s.Course.DepartmentId == departmentId)
                .CountAsync();

            // Bekleyen mazeretler
            var pendingExcuses = await _context.Excuses
                .Include(e => e.Student)
                .Where(e => e.Status == ExcuseStatus.Pending && e.Student.DepartmentId == departmentId)
                .CountAsync();

            // Haftalık katılım oranı
            var weeklyAttendanceRate = await CalculateAttendanceRateAsync(departmentId, weekAgo, today);

            // Aylık katılım oranı
            var monthlyAttendanceRate = await CalculateAttendanceRateAsync(departmentId, monthAgo, today);

            // Bölüm istatistikleri
            var departmentStats = new DepartmentStatsDto
            {
                DepartmentName = department.Name,
                TotalStudents = totalStudents,
                TotalTeachers = totalTeachers,
                TotalCourses = totalCourses
            };

            // İstatistikler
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

            // Bugünkü oturumlar
            var todaySessions = await GetTodayDepartmentSessionsAsync(departmentId);

            // Son aktiviteler
            var recentActivities = await GetDepartmentActivitiesAsync(departmentId, 10);

            return new AdminDepartmentDashboardDto
            {
                Statistics = statistics,
                TodaySessions = todaySessions,
                RecentActivities = recentActivities
            };
        }

        // Katılım oranı hesaplama yardımcı metodu
        private async Task<double> CalculateAttendanceRateAsync(int departmentId, DateTime startDate, DateTime endDate)
        {
            var sessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                    .ThenInclude(c => c.StudentCourses)
                .Include(s => s.AttendanceRecords)
                .Where(s => s.Course.DepartmentId == departmentId && 
                           s.StartTime.Date >= startDate && 
                           s.StartTime.Date <= endDate)
                .ToListAsync();

            if (!sessions.Any()) return 0;

            var totalPossible = sessions.Sum(s => s.Course.StudentCourses.Count(sc => sc.IsActive));
            var totalActual = sessions.Sum(s => s.AttendanceRecords.Count(ar => ar.IsLocationValid));

            return totalPossible > 0 ? (double)totalActual / totalPossible * 100 : 0;
        }

        public async Task<TeacherDashboardDto> GetTeacherDashboardAsync(int teacherId)
        {
            var today = DateTime.Today;
            var thisMonthStart = new DateTime(today.Year, today.Month, 1);
            var lastMonthStart = thisMonthStart.AddMonths(-1);
            var lastMonthEnd = thisMonthStart.AddDays(-1);
            var todayDayOfWeek = (int)today.DayOfWeek == 0 ? 7 : (int)today.DayOfWeek;
            var now = DateTime.Now;

            // Ã–ÄŸretmenin dersleri
            var courses = await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.Classroom)
                .Include(c => c.StudentCourses.Where(sc => sc.IsActive))
                .Include(c => c.AttendanceSessions)
                    .ThenInclude(s => s.AttendanceRecords)
                .Include(c => c.SessionTemplates)
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions)
                    .ThenInclude(ss => ss.Classroom)
                .Where(c => c.TeacherId == teacherId && c.IsActive)
                .ToListAsync();

            // Ä°statistikler
            var totalCourses = courses.Count;
            var totalStudents = courses.Sum(c => c.StudentCourses.Count);

            var thisMonthSessions = courses
                .SelectMany(c => c.AttendanceSessions)
                .Where(s => s.StartTime >= thisMonthStart)
                .ToList();

            var totalSessionsThisMonth = thisMonthSessions.Count;

            var todaySessions = thisMonthSessions.Count(s => s.StartTime.Date == today);

            var activeSessions = thisMonthSessions.Count(s => s.IsActive && s.EndTime > DateTime.Now);

            // Ortalama katÄ±lÄ±m oranÄ±
            var totalPossible = 0;
            var totalActual = 0;

            foreach (var course in courses)
            {
                var courseSessions = course.AttendanceSessions.Where(s => s.StartTime >= thisMonthStart).ToList();
                foreach (var session in courseSessions)
                {
                    totalPossible += course.StudentCourses.Count;
                    totalActual += session.AttendanceRecords.Count(ar => ar.IsLocationValid);
                }
            }

            var averageAttendanceRate = totalPossible > 0 ? (double)totalActual / totalPossible * 100 : 0;

            // DÃ¼ÅŸÃ¼k katÄ±lÄ±mlÄ± dersler
            var lowAttendanceCourses = 0;
            foreach (var course in courses)
            {
                var courseSessions = course.AttendanceSessions.Where(s => s.StartTime >= thisMonthStart).ToList();
                if (courseSessions.Count == 0) continue;

                var coursePossible = courseSessions.Count * course.StudentCourses.Count;
                var courseActual = courseSessions.Sum(s => s.AttendanceRecords.Count(ar => ar.IsLocationValid));
                var courseRate = coursePossible > 0 ? (double)courseActual / coursePossible * 100 : 0;

                if (courseRate < 70) lowAttendanceCourses++;
            }

            var statistics = new TeacherStatisticsDto
            {
                TotalCourses = totalCourses,
                TotalStudents = totalStudents,
                TotalSessionsThisMonth = totalSessionsThisMonth,
                TodaySessions = todaySessions,
                AverageAttendanceRate = Math.Round(averageAttendanceRate, 2),
                ActiveSessionsCount = activeSessions,
                LowAttendanceCourses = lowAttendanceCourses
            };

            // Ders listesi
            var courseDtos = courses.Select(course =>
            {
                var courseSessions = course.AttendanceSessions.Where(s => s.StartTime >= thisMonthStart).ToList();
                var coursePossible = courseSessions.Count * course.StudentCourses.Count;
                var courseActual = courseSessions.Sum(s => s.AttendanceRecords.Count(ar => ar.IsLocationValid));
                var courseRate = coursePossible > 0 ? (double)courseActual / coursePossible * 100 : 0;

                return new TeacherCourseDto
                {
                    CourseId = course.Id,
                    CourseCode = course.CourseCode,
                    CourseName = course.CourseName,
                    CourseType = course.CourseType,
                    StudentCount = course.StudentCourses.Count,
                    TotalSessions = courseSessions.Count,
                    AttendanceRate = Math.Round(courseRate, 2),
                    ClassroomName = course.Classroom.Name,
                    BuildingName = course.Classroom.BuildingName,
                    DayOfWeek = course.DayOfWeek,
                    StartTime = course.StartTime,
                    EndTime = course.EndTime
                };
            }).ToList();

            // BugÃ¼nkÃ¼ program iÃ§in oturum bazlÄ± yaklaÅŸÄ±m
            var todaySchedule = new List<TodayTeacherScheduleDto>();

            foreach (var course in courses)
            {
                // 1. SessionTemplate'lardan bugÃ¼nkÃ¼ oturumlarÄ± bul
                var todayTemplates = course.SessionTemplates
                    .Where(st => st.IsActive && st.DayOfWeek == todayDayOfWeek)
                    .ToList();

                foreach (var template in todayTemplates)
                {
                    // Bu oturum iÃ§in aktif AttendanceSession var mÄ±?
                    var activeSession = course.AttendanceSessions
                        .FirstOrDefault(s => 
                            s.StartTime.Date == today && 
                            s.IsActive &&
                            s.StartTime.TimeOfDay >= template.StartTime.Add(TimeSpan.FromMinutes(-30)) &&
                            s.StartTime.TimeOfDay <= template.EndTime);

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
                        ClassroomName = template.Classroom.Name,
                        BuildingName = template.Classroom.BuildingName,
                        StudentCount = course.StudentCourses.Count(sc => sc.IsActive),
                        SessionType = template.SessionType,
                        HasActiveSession = activeSession != null,
                        Status = status
                    });
                }

                // 2. SingleSession'lardan bugÃ¼nkÃ¼ oturumlarÄ± bul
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

                    var currentTime = TimeOnly.FromDateTime(now);
                    var singleStartTime = TimeOnly.FromDateTime(single.StartDateTime);
                    var singleEndTime = TimeOnly.FromDateTime(single.EndDateTime);

                    string status;
                    if (activeSession != null)
                    {
                        status = "Active";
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
                        ClassroomName = single.Classroom.Name,
                        BuildingName = single.Classroom.BuildingName,
                        StudentCount = course.StudentCourses.Count(sc => sc.IsActive),
                        SessionType = single.SessionType,
                        HasActiveSession = activeSession != null,
                        Status = status
                    });
                }
            }

            // Saat sÄ±rasÄ±na gÃ¶re sÄ±rala
            todaySchedule = todaySchedule.OrderBy(s => s.StartTime).ToList();

            // Son yoklamalar
            var recentSessions = courses
                .SelectMany(c => c.AttendanceSessions)
                .Where(s => s.StartTime >= thisMonthStart)
                .OrderByDescending(s => s.StartTime)
                .Take(10)
                .Select(s => new RecentSessionDto
                {
                    SessionId = s.Id,
                    CourseCode = s.Course.CourseCode,
                    CourseName = s.Course.CourseName,
                    TeacherName = $"{s.Course.Teacher.FirstName} {s.Course.Teacher.LastName}",
                    StartTime = s.StartTime,
                    EndTime = s.EndTime,
                    TotalStudents = s.Course.StudentCourses.Count,
                    AttendedStudents = s.AttendanceRecords.Count(ar => ar.IsLocationValid),
                    AttendanceRate = s.Course.StudentCourses.Count > 0
                        ? Math.Round((double)s.AttendanceRecords.Count(ar => ar.IsLocationValid) /
                                   s.Course.StudentCourses.Count * 100, 2)
                        : 0,
                    IsActive = s.IsActive
                })
                .ToList();

            // Performans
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
                lastMonthActual += session.AttendanceRecords.Count(ar => ar.IsLocationValid);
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

            // YaklaÅŸan dersler (bu haftanÄ±n geri kalanÄ±)
            var upcomingCourses = new List<UpcomingCourseDto>();
            for (int i = 0; i < 7; i++)
            {
                var targetDate = today.AddDays(i);
                var targetDayOfWeek = (int)targetDate.DayOfWeek == 0 ? 7 : (int)targetDate.DayOfWeek;

                var dayCourses = courses
                    .Where(c => c.DayOfWeek == targetDayOfWeek)
                    .Select(c => new UpcomingCourseDto
                    {
                        CourseId = c.Id,
                        CourseCode = c.CourseCode,
                        CourseName = c.CourseName,
                        DayOfWeek = c.DayOfWeek,
                        DayName = GetDayOfWeekName(c.DayOfWeek),
                        StartTime = c.StartTime,
                        EndTime = c.EndTime,
                        ClassroomName = c.Classroom.Name,
                        StudentCount = c.StudentCourses.Count
                    });

                upcomingCourses.AddRange(dayCourses);
            }

            return new TeacherDashboardDto
            {
                Statistics = statistics,
                Courses = courseDtos.OrderBy(c => c.CourseCode).ToList(),
                TodaySchedule = todaySchedule,
                RecentSessions = recentSessions,
                Performance = performance,
                UpcomingCourses = upcomingCourses.OrderBy(c => c.DayOfWeek).ThenBy(c => c.StartTime).ToList()
            };
        }

        public async Task<StudentDashboardDto> GetStudentDashboardAsync(int studentId)
        {
            var today = DateTime.Today;
            var thisWeekStart = today.AddDays(-(int)today.DayOfWeek + 1);
            var todayDayOfWeek = (int)today.DayOfWeek == 0 ? 7 : (int)today.DayOfWeek;

            // Ã–ÄŸrencinin dersleri
            var enrollments = await _context.StudentCourses
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.Classroom)
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.AttendanceSessions)
                        .ThenInclude(s => s.AttendanceRecords)
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.SessionTemplates)
                        .ThenInclude(st => st.Classroom)
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.SingleSessions)
                        .ThenInclude(ss => ss.Classroom)
                .Where(sc => sc.StudentId == studentId && sc.IsActive)
                .ToListAsync();

            var courses = enrollments.Select(e => e.Course).ToList();

            // Ä°statistikler
            var totalCourses = courses.Count;
            var allSessions = courses.SelectMany(c => c.AttendanceSessions).ToList();
            var totalSessions = allSessions.Count;

            var attendedSessions = allSessions.Count(s =>
                s.AttendanceRecords.Any(ar => ar.StudentId == studentId && ar.IsLocationValid));

            var missedSessions = totalSessions - attendedSessions;
            var overallAttendanceRate = totalSessions > 0 ? (double)attendedSessions / totalSessions * 100 : 0;

            // Risk altÄ±ndaki dersler
            var coursesAtRisk = 0;
            foreach (var course in courses)
            {
                var theoreticalSessions = course.AttendanceSessions.Where(s => s.SessionType == "Theoretical").ToList();
                var practicalSessions = course.AttendanceSessions.Where(s => s.SessionType == "Practical").ToList();

                if (course.TheoreticalAbsenceLimit.HasValue && theoreticalSessions.Any())
                {
                    var theoreticalAttendances = theoreticalSessions
                        .SelectMany(s => s.AttendanceRecords)
                        .Count(ar => ar.StudentId == studentId && ar.IsLocationValid);
                    var theoreticalAbsences = theoreticalSessions.Count - theoreticalAttendances;
                    if (theoreticalAbsences >= course.TheoreticalAbsenceLimit.Value - 1) coursesAtRisk++;
                }

                if (course.PracticalAbsenceLimit.HasValue && practicalSessions.Any())
                {
                    var practicalAttendances = practicalSessions
                        .SelectMany(s => s.AttendanceRecords)
                        .Count(ar => ar.StudentId == studentId && ar.IsLocationValid);
                    var practicalAbsences = practicalSessions.Count - practicalAttendances;
                    if (practicalAbsences >= course.PracticalAbsenceLimit.Value - 1) coursesAtRisk++;
                }
            }

            var statistics = new StudentStatisticsDto
            {
                TotalCourses = totalCourses,
                TotalSessions = totalSessions,
                AttendedSessions = attendedSessions,
                MissedSessions = missedSessions,
                OverallAttendanceRate = Math.Round(overallAttendanceRate, 2),
                CoursesAtRisk = coursesAtRisk
            };

            // Ders durumlarÄ±
            var courseStatuses = courses.Select(course =>
            {
                var courseSessions = course.AttendanceSessions.ToList();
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

                return new StudentCourseStatusDto
                {
                    CourseId = course.Id,
                    CourseCode = course.CourseCode,
                    CourseName = course.CourseName,
                    CourseType = course.CourseType,
                    TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                    TotalSessions = courseSessions.Count,
                    AttendedSessions = courseAttended,
                    MissedSessions = courseMissed,
                    AttendanceRate = Math.Round(courseRate, 2),
                    Status = status,
                    TheoreticalAbsenceLimit = course.TheoreticalAbsenceLimit,
                    PracticalAbsenceLimit = course.PracticalAbsenceLimit,
                    TheoreticalAbsences = theoreticalAbsences,
                    PracticalAbsences = practicalAbsences,
                    DayOfWeek = course.DayOfWeek,
                    StartTime = course.StartTime,
                    EndTime = course.EndTime
                };
            }).ToList();

            // BugÃ¼nkÃ¼ program iÃ§in oturum bazlÄ± yaklaÅŸÄ±m
            var todaySchedule = new List<TodayStudentScheduleDto>();

            foreach (var course in courses)
            {
                // 1. SessionTemplate'lardan bugÃ¼nkÃ¼ oturumlarÄ± bul
                var todayTemplates = course.SessionTemplates
                    .Where(st => st.IsActive && st.DayOfWeek == todayDayOfWeek)
                    .ToList();

                foreach (var template in todayTemplates)
                {
                    // Bu oturum iÃ§in aktif AttendanceSession var mÄ±?
                    var activeSession = course.AttendanceSessions
                        .FirstOrDefault(s => 
                            s.StartTime.Date == today && 
                            s.IsActive &&
                            s.StartTime.TimeOfDay >= template.StartTime.Add(TimeSpan.FromMinutes(-30)) &&
                            s.StartTime.TimeOfDay <= template.EndTime);

                    var alreadyAttended = activeSession != null &&
                        activeSession.AttendanceRecords.Any(ar => ar.StudentId == studentId);

                    todaySchedule.Add(new TodayStudentScheduleDto
                    {
                        CourseId = course.Id,
                        CourseCode = course.CourseCode,
                        CourseName = course.CourseName,
                        TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                        StartTime = template.StartTime,
                        EndTime = template.EndTime,
                        ClassroomName = template.Classroom.Name,
                        BuildingName = template.Classroom.BuildingName,
                        SessionType = template.SessionType,
                        HasActiveSession = activeSession != null,
                        ActiveSessionId = activeSession?.Id,
                        AlreadyAttended = alreadyAttended
                    });
                }

                // 2. SingleSession'lardan bugÃ¼nkÃ¼ oturumlarÄ± bul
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

                    var alreadyAttended = activeSession != null &&
                        activeSession.AttendanceRecords.Any(ar => ar.StudentId == studentId);

                    todaySchedule.Add(new TodayStudentScheduleDto
                    {
                        CourseId = course.Id,
                        CourseCode = course.CourseCode,
                        CourseName = course.CourseName,
                        TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                        StartTime = single.StartDateTime.TimeOfDay,
                        EndTime = single.EndDateTime.TimeOfDay,
                        ClassroomName = single.Classroom.Name,
                        BuildingName = single.Classroom.BuildingName,
                        SessionType = single.SessionType,
                        HasActiveSession = activeSession != null,
                        ActiveSessionId = activeSession?.Id,
                        AlreadyAttended = alreadyAttended
                    });
                }
            }

            // Saat sÄ±rasÄ±na gÃ¶re sÄ±rala
            todaySchedule = todaySchedule.OrderBy(s => s.StartTime).ToList();

            statistics.TodayScheduleCount = todaySchedule.Count;

            // Son katÄ±lÄ±mlar
            var recentAttendances = allSessions
                .OrderByDescending(s => s.StartTime)
                .Take(10)
                .Select(s =>
                {
                    var record = s.AttendanceRecords.FirstOrDefault(ar => ar.StudentId == studentId);
                    var isPresent = record != null;
                    var status = !isPresent ? "KatÄ±lmadÄ±" :
                                record!.IsLocationValid ? "KatÄ±ldÄ±" : "SÄ±nÄ±f DÄ±ÅŸÄ±nda";

                    return new RecentAttendanceDto
                    {
                        SessionId = s.Id,
                        CourseCode = s.Course.CourseCode,
                        CourseName = s.Course.CourseName,
                        SessionDate = s.StartTime,
                        CheckinTime = record?.Timestamp,
                        IsPresent = isPresent,
                        IsValidLocation = record?.IsLocationValid,
                        DistanceFromClassroom = record != null ? (double)record.DistanceFromClassroom : null,
                        Status = status
                    };
                })
                .ToList();

            // Performans
            var courseRates = courseStatuses.Where(c => c.TotalSessions > 0).ToList();
            var bestCourse = courseRates.OrderByDescending(c => c.AttendanceRate).FirstOrDefault();
            var worstCourse = courseRates.OrderBy(c => c.AttendanceRate).FirstOrDefault();

            // ArdÄ±ÅŸÄ±k katÄ±lÄ±m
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

            // Bu hafta katÄ±lÄ±m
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

            // Risk altÄ±ndaki dersler
            var riskCourses = new List<StudentRiskDto>();
            foreach (var course in courses)
            {
                var theoreticalSessions = course.AttendanceSessions.Where(s => s.SessionType == "Theoretical").ToList();
                var practicalSessions = course.AttendanceSessions.Where(s => s.SessionType == "Practical").ToList();

                if (course.TheoreticalAbsenceLimit.HasValue && theoreticalSessions.Any())
                {
                    var theoreticalAttendances = theoreticalSessions
                        .SelectMany(s => s.AttendanceRecords)
                        .Count(ar => ar.StudentId == studentId && ar.IsLocationValid);
                    var theoreticalAbsences = theoreticalSessions.Count - theoreticalAttendances;
                    var theoreticalRemaining = course.TheoreticalAbsenceLimit.Value - theoreticalAbsences;

                    if (theoreticalAbsences >= course.TheoreticalAbsenceLimit.Value)
                    {
                        riskCourses.Add(new StudentRiskDto
                        {
                            CourseId = course.Id,
                            CourseCode = course.CourseCode,
                            CourseName = course.CourseName,
                            RiskLevel = "Critical",
                            RiskType = "Theoretical",
                            CurrentAbsences = theoreticalAbsences,
                            AbsenceLimit = course.TheoreticalAbsenceLimit.Value,
                            RemainingAbsences = theoreticalRemaining
                        });
                    }
                    else if (theoreticalRemaining == 1)
                    {
                        riskCourses.Add(new StudentRiskDto
                        {
                            CourseId = course.Id,
                            CourseCode = course.CourseCode,
                            CourseName = course.CourseName,
                            RiskLevel = "Warning",
                            RiskType = "Theoretical",
                            CurrentAbsences = theoreticalAbsences,
                            AbsenceLimit = course.TheoreticalAbsenceLimit.Value,
                            RemainingAbsences = theoreticalRemaining
                        });
                    }
                }

                if (course.PracticalAbsenceLimit.HasValue && practicalSessions.Any())
                {
                    var practicalAttendances = practicalSessions
                        .SelectMany(s => s.AttendanceRecords)
                        .Count(ar => ar.StudentId == studentId && ar.IsLocationValid);
                    var practicalAbsences = practicalSessions.Count - practicalAttendances;
                    var practicalRemaining = course.PracticalAbsenceLimit.Value - practicalAbsences;

                    if (practicalAbsences >= course.PracticalAbsenceLimit.Value)
                    {
                        riskCourses.Add(new StudentRiskDto
                        {
                            CourseId = course.Id,
                            CourseCode = course.CourseCode,
                            CourseName = course.CourseName,
                            RiskLevel = "Critical",
                            RiskType = "Practical",
                            CurrentAbsences = practicalAbsences,
                            AbsenceLimit = course.PracticalAbsenceLimit.Value,
                            RemainingAbsences = practicalRemaining
                        });
                    }
                    else if (practicalRemaining == 1)
                    {
                        riskCourses.Add(new StudentRiskDto
                        {
                            CourseId = course.Id,
                            CourseCode = course.CourseCode,
                            CourseName = course.CourseName,
                            RiskLevel = "Warning",
                            RiskType = "Practical",
                            CurrentAbsences = practicalAbsences,
                            AbsenceLimit = course.PracticalAbsenceLimit.Value,
                            RemainingAbsences = practicalRemaining
                        });
                    }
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
        }

        public async Task<List<TodaySessionDto>> GetTodayDepartmentSessionsAsync(int departmentId)
        {
            var today = DateTime.Today;
            var sessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                .ThenInclude(c => c.Teacher)
                .Where(s => s.Course.DepartmentId == departmentId && s.StartTime.Date == today)
                .Select(s => new TodaySessionDto
                {
                    CourseName = s.Course.CourseName,
                    TeacherName = s.Course.Teacher.FirstName + " " + s.Course.Teacher.LastName,
                    StartTime = s.StartTime,
                    EndTime = s.EndTime,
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

            // Son yoklama oturumları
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
                    Activity = $"Yoklama alındı - {session.Course.CourseName} ({attendeeCount} katılım)",
                    ActivityType = "attendance",
                    EntityName = session.Course.CourseName,
                    EntityId = session.Id
                });
            }

            // Son mazeret bildirimleri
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

            // Son kullanıcı kayıtları
            var recentUsers = await _context.Users
                .Where(u => u.DepartmentId == departmentId && u.IsActive)
                .OrderByDescending(u => u.CreatedDate)
                .Take(limit)
                .ToListAsync();

            foreach (var user in recentUsers)
            {
                var userType = user.UserType == "Student" ? "Öğrenci" : 
                              user.UserType == "Teacher" ? "Öğretmen" : "Kullanıcı";
                activities.Add(new ActivityLogDto
                {
                    Id = idCounter++,
                    Timestamp = user.CreatedDate,
                    Activity = $"Yeni {userType} kaydı - {user.FirstName} {user.LastName}",
                    ActivityType = "user",
                    EntityName = $"{user.FirstName} {user.LastName}",
                    EntityId = user.Id
                });
            }

            // Tarihe göre sırala ve limitle
            return activities
                .OrderByDescending(a => a.Timestamp)
                .Take(limit)
                .ToList();
        }

        public async Task<List<ActivityLogDto>> GetTeacherActivitiesAsync(int teacherId, int limit)
        {
            var activities = new List<ActivityLogDto>();
            var idCounter = 1;

            // Öğretmenin son yoklama oturumları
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
                    Activity = $"Yoklama alındı - {session.Course.CourseName} ({attendeeCount}/{totalStudents} katılım)",
                    ActivityType = "attendance",
                    EntityName = session.Course.CourseName,
                    EntityId = session.Id
                });
            }

            // Öğretmenin derslerindeki mazeret bildirimleri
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

            // Öğrencinin son katılım kayıtları
            var recentAttendances = await _context.AttendanceRecords
                .Include(ar => ar.Session)
                    .ThenInclude(s => s.Course)
                .Where(ar => ar.StudentId == studentId)
                .OrderByDescending(ar => ar.Timestamp)
                .Take(limit)
                .ToListAsync();

            foreach (var attendance in recentAttendances)
            {
                var statusText = attendance.IsLocationValid ? "Katıldı" : "Sınıf dışında";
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

            // Öğrencinin mazeret bildirimleri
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
                ExcuseStatus.Approved => "onaylandı",
                ExcuseStatus.Rejected => "reddedildi",
                _ => "bilinmiyor"
            };

        private string GetDayOfWeekName(int dayOfWeek)
        {
            return dayOfWeek switch
            {
                1 => "Pazartesi",
                2 => "SalÄ±",
                3 => "Ã‡arÅŸamba",
                4 => "PerÅŸembe",
                5 => "Cuma",
                6 => "Cumartesi",
                7 => "Pazar",
                _ => "Bilinmiyor"
            };
        }
    }
}
