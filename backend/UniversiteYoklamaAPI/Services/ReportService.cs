using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public partial class ReportService : IReportService
    {
        private readonly ApplicationDbContext _context;

        public ReportService(ApplicationDbContext context)
        {
            _context = context;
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
        /// Devamsızlık sayısına göre risk durumunu belirler
        /// </summary>
        private string GetRiskStatus(int missedCount, int? absenceLimit)
        {
            if (!absenceLimit.HasValue)
                return "Güvenli";

            if (missedCount >= absenceLimit.Value)
                return "Kritik";
            else if (missedCount >= absenceLimit.Value - 1)
                return "Risk";
            else
                return "Güvenli";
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
                .Where(s => s.CourseId == courseId)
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

                var theoreticalStatus = GetRiskStatus(missedTheoretical, course.TheoreticalAbsenceLimit);
                var practicalStatus = GetRiskStatus(missedPractical, course.PracticalAbsenceLimit);

                var isAtRisk = theoreticalStatus != "Güvenli" || practicalStatus != "Güvenli";
                var isCritical = theoreticalStatus == "Kritik" || practicalStatus == "Kritik";

                if (isAtRisk)
                {
                    studentsAtRisk++;
                    if (isCritical) studentsAtCriticalRisk++;

                    var overallRisk = isCritical ? "Kritik" : "Risk";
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
                        TheoreticalRiskLevel = theoreticalStatus,
                        PracticalRiskLevel = practicalStatus,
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
                SessionDate = session.StartTime.Date,
                ClassroomId = session.ClassroomId,
                ClassroomName = session.Classroom?.Name ?? "Belirtilmemiş",
                BuildingName = session.Classroom?.BuildingName ?? "",
                StartTime = session.StartTime,
                EndTime = session.EndTime,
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
                    .Where(s => s.CourseId == session.CourseId && s.Id != sessionId)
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
                    CheckinTime = record?.Timestamp,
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
                SessionDate = session.StartTime.Date,
                ClassroomId = session.ClassroomId,
                ClassroomName = session.Classroom?.Name ?? "Belirtilmemiş",
                BuildingName = session.Classroom?.BuildingName ?? "",
                StartTime = session.StartTime,
                EndTime = session.EndTime,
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
                .Where(c => c.IsActive);

            if (departmentId.HasValue)
            {
                coursesQuery = coursesQuery.Where(c => c.DepartmentId == departmentId.Value);
            }

            var courses = await coursesQuery.ToListAsync();

            return courses.Select(course => new AdminCourseOverviewDto
            {
                CourseId = course.Id,
                CourseCode = course.CourseCode,
                CourseName = course.CourseName,
                TeacherName = course.Teacher != null
                    ? $"{course.Teacher.FirstName} {course.Teacher.LastName}"
                    : "Atanmamış",
                DepartmentName = course.Department?.Name ?? "Belirtilmemiş",
                CourseType = course.CourseType,
                EnrolledStudentsCount = course.StudentCourses.Count(sc => sc.IsActive),
                TotalSessionsCount = course.AttendanceSessions.Count,
                CompletedSessionsCount = course.AttendanceSessions.Count(s => !s.IsActive)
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
                .Where(s => s.CourseId == courseId)
                .OrderByDescending(s => s.StartTime)
                .ToListAsync();

            return sessions.Select(session => new CourseSessionSummaryDto
            {
                SessionId = session.Id,
                CourseName = course.CourseName,
                SessionDate = session.StartTime.Date,
                StartTime = session.StartTime.ToString("HH:mm"),
                EndTime = session.EndTime.ToString("HH:mm"),
                AttendanceStartTime = session.StartTime,
                AttendanceEndTime = session.EndTime,
                AttendedStudentsCount = session.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid),
                EnrolledStudentsCount = enrolledCount,
                SessionType = session.SessionType ?? "Theoretical",
                ClassroomName = session.Classroom?.Name ?? "Belirtilmemiş",
                BuildingName = session.Classroom?.BuildingName ?? "",
                IsCompleted = !session.IsActive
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
    }
}