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
            var last12Months = _timeService.GetNow().Date.AddMonths(-12); // Aylık veriler için son 12 ay

            // Sistem İstatistikleri - SystemStatisticsDto için doğru değerler
            var totalUsers = await _context.Users.CountAsync();
            var activeUsers = await _context.Users.CountAsync(u => u.IsActive);
            var totalFaculties = await _context.Faculties.CountAsync();
            var totalDepartments = await _context.Departments.CountAsync();
            var totalCourses = await _context.Courses.CountAsync(c => c.IsActive);
            var totalSessions = await _context.AttendanceSessions.CountAsync();
            var totalAttendanceRecords = await _context.AttendanceRecords.CountAsync();
            var pendingExcuses = await _context.Excuses.CountAsync(e => e.Status == ExcuseStatus.Pending);

            // Genel katılım oranı hesaplama (veritabanı seviyesinde)
            var presentRecords = await _context.AttendanceRecords.CountAsync(ar => ar.IsLocationValid);
            var overallAttendanceRate = totalAttendanceRecords > 0
                ? (double)presentRecords / totalAttendanceRecords * 100
                : 0;

            // ✅ FIX: Use DateTime.UtcNow for timezone safety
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
                LastUpdated = DateTime.UtcNow
            };

            // Son 30 günlük oturumlar (diğer hesaplamalar için)
            var allSessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                    .ThenInclude(c => c!.StudentCourses)
                .Include(s => s.AttendanceRecords)
                .Include(s => s.Course)
                    .ThenInclude(c => c!.Teacher)
                .Include(s => s.Classroom)
                .Where(s => s.StartTime >= last30Days)
                .ToListAsync();

            // ✅ FIX: Use DateTime.UtcNow for timezone safety
            var activeSessions = allSessions.Where(s => s.IsActive && s.EndTime > DateTime.UtcNow).ToList();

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
                    StartTime = _timeService.ToLocalTime(s.StartTime),
                    EndTime = _timeService.ToLocalTime(s.EndTime),
                    TotalStudents = s.Course.StudentCourses.Count(sc => sc.IsActive),
                    AttendedStudents = s.AttendanceRecords.Count(ar => ar.IsLocationValid),
                    AttendanceRate = s.Course.StudentCourses.Count(sc => sc.IsActive) > 0
                        ? Math.Round((double)s.AttendanceRecords.Count(ar => ar.IsLocationValid) /
                                   s.Course.StudentCourses.Count(sc => sc.IsActive) * 100, 2)
                        : 0,
                    IsActive = s.IsActive
                })
                .ToList();

            // Ders Performans İstatistikleri — DB-level aggregation (no N+1)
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

            // En iyi performans gösteren dersler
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

            // Düşük performans gösteren dersler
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

            // *** AYLIK İSTATİSTİKLER (Son 12 ay) — DB-level GroupBy ***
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

            // ✅ Task 3: Risk istatistikleri - AbsenceLimitService kullanarak hesapla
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

            // Aktif Oturumlar
            var activeSessionsList = activeSessions.Select(s => new ActiveSessionDto
            {
                SessionId = s.Id,
                CourseCode = s.Course.CourseCode,
                CourseName = s.Course.CourseName,
                TeacherName = $"{s.Course.Teacher.FirstName} {s.Course.Teacher.LastName}",
                ClassroomName = s.Classroom?.Name ?? "Belirtilmemiş",  // Session'ın kendi Classroom'ı
                StartTime = _timeService.ToLocalTime(s.StartTime),
                EndTime = _timeService.ToLocalTime(s.EndTime),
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
                MonthlyStats = monthlyStats, // DEĞİŞTİRİLDİ: DailyStats -> MonthlyStats
                RiskStatistics = riskStats,
                ActiveSessions = activeSessionsList
            };
            });
        }

        public async Task<AdminDepartmentDashboardDto> GetAdminDepartmentDashboardAsync(int userId, int departmentId, int? semesterId = null)
        {
            return await _cache.GetOrCreateAsync($"AdminDepartmentDashboard_{departmentId}_{userId}", async entry => 
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);

            var now = GetLocalNow();
            var today = now.Date;
            var weekAgo = today.AddDays(-7);
            var monthAgo = today.AddDays(-30);

            // Dönem filtresi: tarih aralığını belirle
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
            var weeklyAttendanceRate = await CalculateAttendanceRateAsync(departmentId,
                semesterStart ?? weekAgo, semesterEnd ?? today);

            // Aylık katılım oranı
            var monthlyAttendanceRate = await CalculateAttendanceRateAsync(departmentId,
                semesterStart ?? monthAgo, semesterEnd ?? today);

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
            });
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

        public async Task<TeacherDashboardDto> GetTeacherDashboardAsync(int teacherId, int? semesterId = null)
        {
            return await _cache.GetOrCreateAsync($"TeacherDashboard_{teacherId}", async entry => 
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);

            // Template saatleri yerel saat (Türkiye) olarak kaydedildiği için yerel saat kullanıyoruz
            var now = GetLocalNow();
            var today = now.Date;
            var thisMonthStart = new DateTime(today.Year, today.Month, 1);
            var lastMonthStart = thisMonthStart.AddMonths(-1);
            var lastMonthEnd = thisMonthStart.AddDays(-1);
            // DayOfWeek: 0=Pazar, SessionTemplate ile uyumlu
            var todayDayOfWeek = (int)today.DayOfWeek;

            // Dönem filtresi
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

            // Öğretmenin dersleri
            var courses = await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.StudentCourses.Where(sc => sc.IsActive))
                .Include(c => c.AttendanceSessions)
                    .ThenInclude(s => s.AttendanceRecords)
                .Include(c => c.SessionTemplates)
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions)
                    .ThenInclude(ss => ss.Classroom)
                .Where(c => c.TeacherId == teacherId && c.IsActive)
                .ToListAsync();

            // İstatistikler
            var totalCourses = courses.Count;
            var totalStudents = courses.Sum(c => c.StudentCourses.Count);

            // Dönem filtresi varsa dönem aralığını, yoksa bu ayı kullan
            var periodStart = semesterStart ?? thisMonthStart;
            var periodEnd = semesterEnd ?? today.AddDays(1);

            var thisMonthSessions = courses
                .SelectMany(c => c.AttendanceSessions)
                .Where(s => s.StartTime >= periodStart && s.StartTime <= periodEnd)
                .ToList();

            var totalSessionsThisMonth = thisMonthSessions.Count;

            var todaySessions = thisMonthSessions.Count(s => s.StartTime.Date == today);

            // AttendanceSession.EndTime UTC olarak kaydedildiği için UTC ile karşılaştır
            var utcNow = DateTime.UtcNow;
            var activeSessions = thisMonthSessions.Count(s => s.IsActive && s.EndTime > utcNow);

            // Ortalama katılım oranı
            var totalPossible = 0;
            var totalActual = 0;

            foreach (var course in courses)
            {
                var courseSessions = course.AttendanceSessions.Where(s => s.StartTime >= thisMonthStart).ToList();
                foreach (var session in courseSessions)
                {
                    totalPossible += course.StudentCourses.Count;
                    totalActual += session.AttendanceRecords.Count(ar => ar.IsPresent || ar.IsExcused);
                }
            }

            var averageAttendanceRate = totalPossible > 0 ? (double)totalActual / totalPossible * 100 : 0;

            // Düşük katılımlı dersler
            var lowAttendanceCourses = 0;
            foreach (var course in courses)
            {
                var courseSessions = course.AttendanceSessions.Where(s => s.StartTime >= thisMonthStart).ToList();
                if (courseSessions.Count == 0) continue;

                var coursePossible = courseSessions.Count * course.StudentCourses.Count;
                var courseActual = courseSessions.Sum(s => s.AttendanceRecords.Count(ar => ar.IsPresent || ar.IsExcused));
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
                var courseActual = courseSessions.Sum(s => s.AttendanceRecords.Count(ar => ar.IsPresent || ar.IsExcused));
                var courseRate = coursePossible > 0 ? (double)courseActual / coursePossible * 100 : 0;

                // İlk SessionTemplate'den bilgi al (bir ders birden fazla oturuma sahip olabilir)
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
                    ClassroomName = firstTemplate?.Classroom?.Name ?? "Belirtilmemiş",
                    BuildingName = firstTemplate?.Classroom?.BuildingName ?? "",
                    DayOfWeek = firstTemplate?.DayOfWeek ?? 0,
                    StartTime = firstTemplate?.StartTime ?? TimeSpan.Zero,
                    EndTime = firstTemplate?.EndTime ?? TimeSpan.Zero
                };
            }).ToList();

            // Bugünkü program için oturum bazlı yaklaşım
            var todaySchedule = new List<TodayTeacherScheduleDto>();

            // Admin panelinden ayarlanan zaman dilimi offset'i (SystemSettings)
            var utcOffset = _timeService.GetUtcOffset();

            foreach (var course in courses)
            {
                // 1. SessionTemplate'lardan bugünkü oturumları bul
                var todayTemplates = course.SessionTemplates
                    .Where(st => st.IsActive && st.DayOfWeek == todayDayOfWeek)
                    .ToList();

                foreach (var template in todayTemplates)
                {
                    // Template saatlerini UTC'ye çevir (session.StartTime UTC olarak saklanıyor)
                    var templateStartUtc = today.Add(template.StartTime).Add(-utcOffset);
                    var templateEndUtc = today.Add(template.EndTime).Add(-utcOffset);

                    // Bu oturum için aktif AttendanceSession var mı?
                    var activeSession = course.AttendanceSessions
                        .FirstOrDefault(s =>
                            s.IsActive &&
                            s.StartTime >= templateStartUtc.AddMinutes(-30) &&
                            s.StartTime <= templateEndUtc);

                    // Tamamlanmış (aktif olmayan) oturum var mı?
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
                        ClassroomName = template.Classroom?.Name ?? "Belirtilmemiş",
                        BuildingName = template.Classroom?.BuildingName ?? "",
                        StudentCount = course.StudentCourses.Count(sc => sc.IsActive),
                        SessionType = template.SessionType,
                        HasActiveSession = activeSession != null,
                        ActiveSessionId = activeSession?.Id,
                        Status = status
                    });
                }

                // 2. SingleSession'lardan bugünkü oturumları bul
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

                    // Tamamlanmış (aktif olmayan) oturum var mı?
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
                        ClassroomName = single.Classroom?.Name ?? "Belirtilmemiş",
                        BuildingName = single.Classroom?.BuildingName ?? "",
                        StudentCount = course.StudentCourses.Count(sc => sc.IsActive),
                        SessionType = single.SessionType,
                        HasActiveSession = activeSession != null,
                        ActiveSessionId = activeSession?.Id,
                        Status = status
                    });
                }
            }

            // Saat sırasına göre sırala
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

            // Yaklaşan dersler (bu haftanın geri kalanı) - SessionTemplate'lerden oluştur
            var upcomingCourses = new List<UpcomingCourseDto>();
            for (int i = 0; i < 7; i++)
            {
                var targetDate = today.AddDays(i);
                // DayOfWeek: 0=Pazar, SessionTemplate ile uyumlu
                var targetDayOfWeek = (int)targetDate.DayOfWeek;

                // Her ders için o günkü SessionTemplate'leri bul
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
                            ClassroomName = template.Classroom?.Name ?? "Belirtilmemiş",
                            StudentCount = course.StudentCourses.Count
                        });
                    }
                }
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
            });
        }

        public async Task<StudentDashboardDto> GetStudentDashboardAsync(int studentId, int? semesterId = null)
        {
            return await _cache.GetOrCreateAsync($"StudentDashboard_{studentId}", async entry => 
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);

            var now = GetLocalNow();
            var today = now.Date;
            var thisWeekStart = today.AddDays(-(int)today.DayOfWeek + 1);
            // DayOfWeek: 0=Pazar, SessionTemplate ile uyumlu
            var todayDayOfWeek = (int)today.DayOfWeek;

            // Dönem filtresi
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

            // Öğrencinin dersleri
            var enrollments = await _context.StudentCourses
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.Teacher)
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

            // İstatistikler
            var totalCourses = courses.Count;
            var allSessions = courses.SelectMany(c => c.AttendanceSessions)
                .Where(s => !semesterStart.HasValue || (s.StartTime >= semesterStart && s.StartTime <= semesterEnd))
                .ToList();
            var totalSessions = allSessions.Count;

            var attendedSessions = allSessions.Count(s =>
                s.AttendanceRecords.Any(ar => ar.StudentId == studentId && ar.IsLocationValid));

            var missedSessions = totalSessions - attendedSessions;
            var overallAttendanceRate = totalSessions > 0 ? (double)attendedSessions / totalSessions * 100 : 0;

            // ✅ Task 3: Risk altındaki dersler - AbsenceLimitService ile hesapla (bir kez çağır, sonra tekrar kullan)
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

            // Ders durumları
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

                // İlk SessionTemplate'den bilgi al (bir ders birden fazla oturuma sahip olabilir)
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

            // Bugünkü program için oturum bazlı yaklaşım
            var todaySchedule = new List<TodayStudentScheduleDto>();

            // Admin panelinden ayarlanan zaman dilimi offset'i (SystemSettings)
            var utcOffset = _timeService.GetUtcOffset();

            foreach (var course in courses)
            {
                // 1. SessionTemplate'lardan bugünkü oturumları bul
                var todayTemplates = course.SessionTemplates
                    .Where(st => st.IsActive && st.DayOfWeek == todayDayOfWeek)
                    .ToList();

                foreach (var template in todayTemplates)
                {
                    // Template saatlerini UTC'ye çevir (session.StartTime UTC olarak saklanıyor)
                    var templateStartUtc = today.Add(template.StartTime).Add(-utcOffset);
                    var templateEndUtc = today.Add(template.EndTime).Add(-utcOffset);

                    // Bu oturum için aktif AttendanceSession var mı?
                    var activeSession = course.AttendanceSessions
                        .FirstOrDefault(s =>
                            s.IsActive &&
                            s.StartTime >= templateStartUtc.AddMinutes(-30) &&
                            s.StartTime <= templateEndUtc);

                    var studentRecord = activeSession?.AttendanceRecords
                        .FirstOrDefault(ar => ar.StudentId == studentId);
                    var alreadyAttended = studentRecord != null;

                    // Oturum durumunu belirle
                    var sessionStart = today.Add(template.StartTime);
                    var sessionEnd = today.Add(template.EndTime);
                    var templateStatus = alreadyAttended && studentRecord!.Status == AttendanceStatus.Pending ? "Pending" :
                                        alreadyAttended ? "Attended" :
                                        activeSession != null ? "Active" :
                                        now < sessionStart ? "Upcoming" :
                                        now > sessionEnd ? "Completed" : "InProgress";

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
                        Status = templateStatus
                    });
                }

                // 2. SingleSession'lardan bugünkü oturumları bul
                // SingleSession.StartDateTime UTC olarak saklanıyor, yerel saate çevir
                var todaySingleSessions = course.SingleSessions
                    .Where(ss => ss.IsActive && _timeService.ToLocalTime(ss.StartDateTime).Date == today)
                    .ToList();

                foreach (var single in todaySingleSessions)
                {
                    // UTC → yerel saat dönüşümü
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

                    // Tek seferlik oturum durumunu belirle (yerel saat ile karşılaştır)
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

            // Saat sırasına göre sırala
            todaySchedule = todaySchedule.OrderBy(s => s.StartTime).ToList();

            statistics.TodayScheduleCount = todaySchedule.Count;

            // Son katılımlar
            var recentAttendances = allSessions
                .OrderByDescending(s => s.StartTime)
                .Take(10)
                .Select(s =>
                {
                    var record = s.AttendanceRecords.FirstOrDefault(ar => ar.StudentId == studentId);
                    var isPresent = record != null;
                    var status = !isPresent ? "Katılmadı" :
                                record!.Status == AttendanceStatus.Pending ? "Bekleniyor" :
                                record.IsLocationValid ? "Katıldı" : "Sınıf Dışında";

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

            // Performans
            var courseRates = courseStatuses.Where(c => c.TotalSessions > 0).ToList();
            var bestCourse = courseRates.OrderByDescending(c => c.AttendanceRate).FirstOrDefault();
            var worstCourse = courseRates.OrderBy(c => c.AttendanceRate).FirstOrDefault();

            // Ardışık katılım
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

            // Bu hafta katılım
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

            // ✅ Task 3: Risk altındaki dersler - önceden hesaplanan allAbsenceLimits'i kullan
            var riskCourses = new List<StudentRiskDto>();

            // Her risk altındaki ders için StudentRiskDto oluştur
            foreach (var limit in allAbsenceLimits.Where(l => l.IsAtRisk))
            {
                // Teorik risk varsa ekle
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

                // Uygulama risk varsa ekle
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
                0 => "Pazar",
                1 => "Pazartesi",
                2 => "Salı",
                3 => "Çarşamba",
                4 => "Perşembe",
                5 => "Cuma",
                6 => "Cumartesi",
                _ => "Bilinmiyor"
            };
        }
    }
}