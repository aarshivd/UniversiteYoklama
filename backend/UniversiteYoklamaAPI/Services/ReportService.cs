using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public partial class ReportService : IReportService
    {
        private readonly ApplicationDbContext _context;
        private readonly ISystemTimeService _timeService;

        public ReportService(ApplicationDbContext context, ISystemTimeService timeService)
        {
            _context = context;
            _timeService = timeService;
        }

        /// <summary>
        /// Dönem ID'sinden tarih aralığını çözer
        /// SemesterId varsa o dönemin tarihlerini, yoksa aktif dönemin tarihlerini döner
        /// </summary>
        private async Task<(DateTime? StartDate, DateTime? EndDate, int? SemesterId)> ResolveSemesterDatesAsync(
            ReportFilterDto? filter)
        {
            // Eğer StartDate ve EndDate zaten varsa, onları kullan
            if (filter?.StartDate.HasValue == true && filter?.EndDate.HasValue == true)
            {
                return (filter.StartDate, filter.EndDate, filter.SemesterId);
            }

            // SemesterId varsa o dönemi kullan
            if (filter?.SemesterId.HasValue == true)
            {
                var semester = await _context.Semesters.FindAsync(filter.SemesterId.Value);
                if (semester != null)
                {
                    return (semester.StartDate, semester.EndDate, semester.Id);
                }
            }

            // Varsayılan olarak aktif dönemi kullan (isteğe bağlı - null da dönebilir)
            // Şimdilik null dönüyoruz - tüm veriler gelsin
            return (filter?.StartDate, filter?.EndDate, filter?.SemesterId);
        }

        /// <summary>
        /// Oturumları dönem bazlı filtreler
        /// </summary>
        private IQueryable<AttendanceSession> ApplySemesterFilter(
            IQueryable<AttendanceSession> query,
            DateTime? startDate,
            DateTime? endDate,
            int? semesterId)
        {
            // SemesterId varsa oturumları SemesterId ile filtrele
            if (semesterId.HasValue)
            {
                query = query.Where(s => s.SemesterId == semesterId.Value);
            }
            // Tarih aralığı varsa tarihe göre filtrele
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

        /// <summary>
        /// Oturumun Template'ten mi Single'dan mı geldiğini belirler
        /// </summary>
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

        /// <summary>
        /// Devamsızlık sayısına göre risk durumunu belirler (Türkçe — geriye uyumluluk)
        /// </summary>
        private string GetRiskStatus(int missedCount, int? absenceLimit)
        {
            if (!absenceLimit.HasValue)
                return "Güvenli";

            if (missedCount > absenceLimit.Value)
                return "Aştı";   // exceeded limit → "Kaldı"
            if (missedCount >= absenceLimit.Value)
                return "Kritik"; // at limit, 0 remaining → "Riskli"
            if (missedCount >= absenceLimit.Value - 1)
                return "Risk";   // 1 remaining → "Riskli"
            return "Güvenli";
        }

        /// <summary>
        /// Sayısal veya yüzdelik limitten efektif devamsızlık limitini hesaplar
        /// Sayısal limit önceliklidir, yoksa yüzdelik limitten hesaplanır
        /// </summary>
        private static int? GetEffectiveLimit(int? countLimit, int? percentageLimit, int totalSessions)
        {
            if (countLimit.HasValue) return countLimit.Value;
            if (percentageLimit.HasValue && totalSessions > 0)
                return (int)Math.Ceiling(totalSessions * percentageLimit.Value / 100.0);
            return null;
        }

        /// <summary>
        /// Devamsızlık sayısına göre AbsenceRiskLevel seviyesi hesaplar
        /// </summary>
        private static string ToAbsenceRiskLevel(int missedCount, int? absenceLimit)
        {
            if (!absenceLimit.HasValue) return AbsenceRiskLevel.Safe;
            if (missedCount > absenceLimit.Value) return AbsenceRiskLevel.Exceeded;
            if (missedCount >= absenceLimit.Value) return AbsenceRiskLevel.Critical;
            if (missedCount >= absenceLimit.Value - 1) return AbsenceRiskLevel.Warning;
            return AbsenceRiskLevel.Safe;
        }

        /// <summary>
        /// Dersin tipini belirler (Teorik/Uygulamalı/Her İkisi)
        /// </summary>
        private string DetermineCourseType(Course course)
        {
            var hasTheoretical = course.SessionTemplates?.Any(st => st.SessionType == "Theoretical") ?? false;
            var hasPractical = course.SessionTemplates?.Any(st => st.SessionType == "Practical") ?? false;

            if (hasTheoretical && hasPractical)
                return "Teorik/Uygulamalı";
            else if (hasPractical)
                return "Uygulamalı";
            else if (hasTheoretical)
                return "Teorik";
            else
                return "Belirtilmemiş";
        }

        /// <summary>
        /// Ders risk analizi - Overload 1 (sadece courseId)
        /// </summary>
        public Task<CourseRiskAnalysisDto> GetCourseRiskAnalysisAsync(int courseId)
        {
            return GetCourseRiskAnalysisAsync(courseId, null, null);
        }

        /// <summary>
        /// Ders risk analizi - Overload 2 (filtreli)
        /// </summary>
        public async Task<CourseRiskAnalysisDto> GetCourseRiskAnalysisAsync(
            int courseId, int? departmentId = null, int? teacherId = null)
        {
            var course = await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.StudentCourses)
                    .ThenInclude(sc => sc.Student)
                .FirstOrDefaultAsync(c => c.Id == courseId);

            if (course == null)
                throw new ArgumentException("Ders bulunamadı.");

            // Departman kontrolü
            if (departmentId.HasValue && course.DepartmentId != departmentId.Value)
                throw new UnauthorizedAccessException("Bu derse erişim yetkiniz yok.");

            // Öğretmen kontrolü
            if (teacherId.HasValue && course.TeacherId != teacherId.Value)
                throw new UnauthorizedAccessException("Bu ders size ait değil.");

            var sessions = await _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .Where(s => s.CourseId == courseId && !s.ExamSessionId.HasValue)
                .ToListAsync();

            var theoreticalSessions = sessions.Where(s => s.SessionType == "Theoretical").ToList();
            var practicalSessions = sessions.Where(s => s.SessionType == "Practical").ToList();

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

                // Compute AbsenceRiskLevel directly from missed counts
                var theoLevel = ToAbsenceRiskLevel(missedTheoretical, course.TheoreticalAbsenceLimit);
                var pracLevel = ToAbsenceRiskLevel(missedPractical, course.PracticalAbsenceLimit);

                var isAtRisk = theoLevel != AbsenceRiskLevel.Safe || pracLevel != AbsenceRiskLevel.Safe;
                var isCritical = theoLevel == AbsenceRiskLevel.Critical || theoLevel == AbsenceRiskLevel.Exceeded
                              || pracLevel == AbsenceRiskLevel.Critical || pracLevel == AbsenceRiskLevel.Exceeded;

                if (isAtRisk)
                {
                    studentsAtRisk++;
                    if (isCritical) studentsAtCriticalRisk++;

                    // Overall = worst of the two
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
                        TheoreticalLimit = course.TheoreticalAbsenceLimit,
                        PracticalLimit = course.PracticalAbsenceLimit,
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

        /// <summary>
        /// Oturum raporu (temel bilgiler)
        /// </summary>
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
                throw new ArgumentException("Oturum bulunamadı.");

            // Departman kontrolü
            if (departmentId.HasValue && session.Course?.DepartmentId != departmentId.Value)
                throw new UnauthorizedAccessException("Bu oturuma erişim yetkiniz yok.");

            // Öğretmen kontrolü
            if (userId.HasValue && session.TeacherId != userId.Value)
                throw new UnauthorizedAccessException("Bu oturum size ait değil.");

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
                ClassroomName = session.Classroom?.Name ?? "Belirtilmemiş",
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

        /// <summary>
        /// Detaylı oturum raporu (öğrenci detayları, sınıf bilgileri ile)
        /// </summary>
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
                throw new ArgumentException("Oturum bulunamadı.");

            // Departman kontrolü
            if (departmentId.HasValue && session.Course?.DepartmentId != departmentId.Value)
                throw new UnauthorizedAccessException("Bu oturuma erişim yetkiniz yok.");

            // Öğretmen kontrolü
            if (userId.HasValue && session.TeacherId != userId.Value)
                throw new UnauthorizedAccessException("Bu oturum size ait değil.");

            var enrolledStudents = session.Course?.StudentCourses
                .Where(sc => sc.IsActive && sc.Student != null)
                .Select(sc => sc.Student!)
                .ToList() ?? new List<User>();

            var studentsAttendance = new List<SessionStudentAttendanceDto>();

            foreach (var student in enrolledStudents)
            {
                var record = session.AttendanceRecords.FirstOrDefault(ar => ar.StudentId == student.Id);

                // Öğrencinin bu dersteki toplam devamsızlığını hesapla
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
                    attendanceStatus = "Katılmadı";
                    notAttendedReason = "Yoklamaya hiç katılmadı";
                }
                else if (record.IsExcused)
                {
                    attendanceStatus = "Mazeretli";
                }
                else if (!record.IsPresent)
                {
                    attendanceStatus = "Katılmadı";
                    notAttendedReason = "Yoklama kaydı oluşturulamadı";
                }
                else if (!record.IsLocationValid)
                {
                    attendanceStatus = "Sınıf Dışında";
                    notAttendedReason = record.DistanceFromClassroom.HasValue
                        ? $"Sınıfa {record.DistanceFromClassroom:F0}m uzaklıkta"
                        : "Konum doğrulanamadı";
                }
                else
                {
                    attendanceStatus = "Katıldı";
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
                    TotalAbsencesInCourse = totalAbsences
                });
            }

            var presentCount = studentsAttendance.Count(sa => sa.AttendanceStatus == "Katıldı" || sa.AttendanceStatus == "Mazeretli");
            var absentCount = studentsAttendance.Count(sa => sa.AttendanceStatus == "Katılmadı");

            return new DetailedSessionReportDto
            {
                SessionId = session.Id,
                SessionCode = session.SessionCode,
                SessionType = session.SessionType ?? "Theoretical",
                SessionDate = _timeService.ToLocalTime(session.StartTime).Date,
                ClassroomId = session.ClassroomId,
                ClassroomName = session.Classroom?.Name ?? "Belirtilmemiş",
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

        /// <summary>
        /// Yönetici rapor sayfası için tüm derslerin özet listesi
        /// </summary>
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

            // Aktif dönemi al (planlanan oturum hesabı için)
            var currentSemester = await _context.Semesters
                .FirstOrDefaultAsync(s => s.IsCurrent && s.IsActive);
            var semesterWeeks = currentSemester?.TotalWeeks ?? 14;

            // İptal edilen override'ları batch sorgula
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

            // Tüm session ID'lerini topla
            var allSessionIds = courses
                .SelectMany(c => c.AttendanceSessions)
                .Select(s => s.Id)
                .ToList();

            // Tek sorguda tüm session'lar için katılım istatistiklerini getir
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

            // Öğrenci bazlı katılım bilgisi (risk hesabı için)
            var studentAttendance = await _context.AttendanceRecords
                .Where(ar => allSessionIds.Contains(ar.SessionId) && ar.IsPresent)
                .GroupBy(ar => new { ar.SessionId, ar.StudentId })
                .Select(g => new { g.Key.SessionId, g.Key.StudentId })
                .ToListAsync();

            // SessionId -> katılan öğrenci ID'leri lookup
            var sessionStudentLookup = studentAttendance
                .ToLookup(x => x.SessionId, x => x.StudentId);

            return courses.Select(course =>
            {
                var enrolledCount = course.StudentCourses.Count(sc => sc.IsActive);
                var allSessions = course.AttendanceSessions.Where(s => !s.ExamSessionId.HasValue).ToList();
                var courseSessionIds = allSessions.Select(s => s.Id).ToHashSet();

                // Katılım oranı: TÜM oturumlar üzerinden hesapla
                var totalPossible = allSessions.Count * enrolledCount;
                var totalPresent = allSessions.Sum(s =>
                    statsDict.TryGetValue(s.Id, out var stat) ? stat.PresentCount : 0);
                var attendanceRate = totalPossible > 0
                    ? Math.Round((double)totalPresent / totalPossible * 100, 1)
                    : 0;

                // Risk altındaki öğrenci sayısı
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

                // Son oturum tarihi
                var lastSession = allSessions
                    .OrderByDescending(s => s.StartTime)
                    .FirstOrDefault();

                // Planlanan toplam oturum = (haftalık şablonlar * dönem haftası) + tek seferlikler - iptaller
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
                        : "Atanmamış",
                    DepartmentName = course.Department?.Name ?? "Belirtilmemiş",
                    CourseType = course.CourseType,
                    EnrolledStudentsCount = enrolledCount,
                    TotalSessionsCount = allSessions.Count,
                    CompletedSessionsCount = allSessions.Count(s => s.EndTime < DateTime.UtcNow),
                    PlannedTotalSessionsCount = Math.Max(plannedTotal, allSessions.Count),
                    AttendanceRate = attendanceRate,
                    StudentsAtRisk = studentsAtRisk,
                    LastSessionDate = _timeService.ToLocalTime(lastSession?.StartTime)
                };
            }).OrderBy(c => c.CourseCode).ToList();
        }

        /// <summary>
        /// Belirli bir dersin tüm oturumlarının listesi
        /// </summary>
        public async Task<List<CourseSessionSummaryDto>> GetCourseSessionsSummaryAsync(
            int courseId, int? departmentId = null)
        {
            var course = await _context.Courses
                .Include(c => c.StudentCourses)
                .FirstOrDefaultAsync(c => c.Id == courseId);

            if (course == null)
                throw new ArgumentException("Ders bulunamadı.");

            if (departmentId.HasValue && course.DepartmentId != departmentId.Value)
                throw new UnauthorizedAccessException("Bu derse erişim yetkiniz yok.");

            var enrolledCount = course.StudentCourses.Count(sc => sc.IsActive);

            var sessions = await _context.AttendanceSessions
                .Include(s => s.Classroom)
                .Include(s => s.AttendanceRecords)
                .Where(s => s.CourseId == courseId && !s.ExamSessionId.HasValue)
                .OrderByDescending(s => s.StartTime)
                .ToListAsync();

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
                ClassroomName = session.Classroom?.Name ?? "Belirtilmemiş",
                BuildingName = session.Classroom?.BuildingName ?? "",
                IsCompleted = session.EndTime < DateTime.UtcNow,
                ExamSessionId = session.ExamSessionId,
                ExamType = session.ExamType
            }).ToList();
        }

        /// <summary>
        /// Tüm risk altındaki öğrencileri getirir
        /// </summary>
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

            foreach (var course in courses)
            {
                try
                {
                    var riskAnalysis = await GetCourseRiskAnalysisAsync(course.Id);
                    allRiskStudents.AddRange(riskAnalysis.RiskStudents);
                }
                catch
                {
                    continue;
                }
            }

            return allRiskStudents
                .OrderByDescending(r => r.OverallRiskLevel)
                .ThenBy(r => r.StudentNumber)
                .ToList();
        }

        // =====================================================================
        // SINAV YOKLAMA RAPORU
        // =====================================================================

        public async Task<List<ExamAttendanceReportDto>> GetExamAttendanceReportAsync(
            int semesterId, int? departmentId = null)
        {
            // 1. Dönemdeki aktif sınavları çek
            var examSessionsQuery = _context.ExamSessions
                .Include(e => e.Course)
                    .ThenInclude(c => c!.StudentCourses)
                .Include(e => e.Classroom)
                .Include(e => e.Teacher)
                .Include(e => e.Course!.Teacher)
                .Where(e => e.SemesterId == semesterId && e.IsActive);

            // Department bazlı filtreleme
            if (departmentId.HasValue)
            {
                examSessionsQuery = examSessionsQuery
                    .Where(e => e.Course!.DepartmentId == departmentId.Value);
            }

            var examSessions = await examSessionsQuery
                .OrderBy(e => e.StartDateTime)
                .ToListAsync();

            if (examSessions.Count == 0)
                return new List<ExamAttendanceReportDto>();

            // 2. İlgili sınavların attendance session'larını toplu çek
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

            // 3. DTO'ları oluştur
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

                    dto.Students = records.Select(r => new ExamStudentAttendanceDto
                    {
                        StudentNumber = r.Student?.StudentNumber ?? "",
                        StudentName = r.Student != null ? $"{r.Student.FirstName} {r.Student.LastName}" : "",
                        IsPresent = r.IsPresent,
                        AttendanceTime = r.Timestamp != default ? r.Timestamp.ToString("o") : null,
                        Status = r.IsExcused ? "Mazeretli"
                               : r.IsPresent && r.IsLocationValid ? "Katıldı"
                               : r.IsPresent && !r.IsLocationValid ? "Sınıf Dışında"
                               : "Katılmadı",
                        IsLocationValid = r.IsLocationValid,
                        DistanceFromClassroom = r.DistanceFromClassroom.HasValue
                            ? (double)r.DistanceFromClassroom.Value
                            : null,
                        IsExcused = r.IsExcused,
                        ExcuseReason = r.Excuse?.Reason,
                        ExcuseStatus = r.Excuse?.Status.ToString(),
                    }).OrderBy(s => s.StudentNumber).ToList();
                }

                result.Add(dto);
            }

            return result;
        }
    }
}