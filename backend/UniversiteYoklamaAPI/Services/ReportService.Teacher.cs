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
                .Include(c => c.SessionTemplates)
                .Include(c => c.SingleSessions)
                .FirstOrDefaultAsync(c => c.Id == courseId);

            if (course == null)
                throw new ArgumentException("Ders bulunamadı.");

            var sessionsQuery = _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .Include(s => s.Classroom)
                .Where(s => s.CourseId == courseId);

            if (filter != null)
            {
                if (filter.StartDate.HasValue)
                    sessionsQuery = sessionsQuery.Where(s => s.StartTime >= filter.StartDate.Value);
                if (filter.EndDate.HasValue)
                    sessionsQuery = sessionsQuery.Where(s => s.StartTime <= filter.EndDate.Value);
                if (!string.IsNullOrEmpty(filter.SessionType))
                    sessionsQuery = sessionsQuery.Where(s => s.SessionType == filter.SessionType);
            }

            var sessions = await sessionsQuery.ToListAsync();
            var enrolledStudents = course.StudentCourses.Where(sc => sc.IsActive).ToList();
            var totalStudents = enrolledStudents.Count;

            // Oturum tiplerine göre ayır
            var theoreticalSessions = sessions.Where(s => s.SessionType == "Theoretical").ToList();
            var practicalSessions = sessions.Where(s => s.SessionType == "Practical").ToList();

            // Template ve Single oturumları say
            var templateBasedCount = 0;
            var singleBasedCount = 0;
            foreach (var session in sessions)
            {
                var source = DetermineSessionSource(session, course);
                if (source == "Template") templateBasedCount++;
                else if (source == "Single") singleBasedCount++;
            }

            // Katılım hesaplamaları
            var totalPossibleAttendance = totalStudents * sessions.Count;
            var totalActualAttendance = sessions.Sum(s => s.AttendanceRecords.Count);
            var averageAttendance = totalPossibleAttendance > 0 ?
                (double)totalActualAttendance / totalPossibleAttendance * 100 : 0;

            // Teorik ve pratik katılım oranları
            var theoreticalPossible = totalStudents * theoreticalSessions.Count;
            var theoreticalActual = theoreticalSessions.Sum(s => s.AttendanceRecords.Count);
            var theoreticalRate = theoreticalPossible > 0 ?
                (double)theoreticalActual / theoreticalPossible * 100 : 0;

            var practicalPossible = totalStudents * practicalSessions.Count;
            var practicalActual = practicalSessions.Sum(s => s.AttendanceRecords.Count);
            var practicalRate = practicalPossible > 0 ?
                (double)practicalActual / practicalPossible * 100 : 0;

            // Risk altındaki öğrencileri hesapla
            var studentsAtRisk = 0;
            var theoreticalRiskCount = 0;
            var practicalRiskCount = 0;

            var enrolledStudentIds = enrolledStudents.Select(sc => sc.StudentId).ToList();
            var allStudentRecords = await _context.AttendanceRecords
                .Where(ar => enrolledStudentIds.Contains(ar.StudentId) &&
                             sessions.Select(s => s.Id).Contains(ar.SessionId))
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

                if (theoreticalRisk == "Risk" || theoreticalRisk == "Kritik")
                    theoreticalRiskCount++;
                if (practicalRisk == "Risk" || practicalRisk == "Kritik")
                    practicalRiskCount++;
                if (theoreticalRisk != "Güvenli" || practicalRisk != "Güvenli")
                    studentsAtRisk++;
            }

            // Sınıf kullanım istatistikleri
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

            return new CourseAttendanceReportDto
            {
                CourseId = courseId,
                CourseName = course.CourseName,
                CourseCode = course.CourseCode,
                CourseType = course.CourseType,
                TeacherId = course.TeacherId,
                TeacherName = course.Teacher != null ? $"{course.Teacher.FirstName} {course.Teacher.LastName}" : "Bilinmiyor",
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
                ClassroomUsages = classroomUsages
            };
        }

        public async Task<List<CourseAttendanceReportDto>> GetTeacherCoursesReportAsync(
            int teacherId, ReportFilterDto? filter = null, int? departmentId = null)
        {
            var courses = await _context.Courses
                .Where(c => c.TeacherId == teacherId && c.IsActive)
                .ToListAsync();

            var reports = new List<CourseAttendanceReportDto>();
            foreach (var course in courses)
            {
                try
                {
                    var report = await GetCourseAttendanceReportAsync(course.Id, filter);
                    reports.Add(report);
                }
                catch
                {
                    continue;
                }
            }

            return reports;
        }

        public async Task<List<DetailedCourseReportDto>> GetDetailedTeacherCoursesReportAsync(
            int teacherId, ReportFilterDto? filter = null, int? departmentId = null)
        {
            var courses = await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.StudentCourses)
                .Include(c => c.SessionTemplates)
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions)
                    .ThenInclude(ss => ss.Classroom)
                .Where(c => c.TeacherId == teacherId && c.IsActive)
                .ToListAsync();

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

                // Teorik ve pratik oturumları ayır
                var theoreticalSessions = sessions.Where(s => s.SessionType == "Theoretical").ToList();
                var practicalSessions = sessions.Where(s => s.SessionType == "Practical").ToList();

                // Devamsızlık oranları hesapla
                var totalPossible = enrolledStudents.Count * sessions.Count;
                var totalAttended = sessions.Sum(s => s.AttendanceRecords.Count);
                var overallAbsenceRate = totalPossible > 0 ?
                    (1 - (double)totalAttended / totalPossible) * 100 : 0;

                var theoreticalPossible = enrolledStudents.Count * theoreticalSessions.Count;
                var theoreticalAttended = theoreticalSessions.Sum(s => s.AttendanceRecords.Count);
                var theoreticalAbsenceRate = theoreticalPossible > 0 ?
                    (1 - (double)theoreticalAttended / theoreticalPossible) * 100 : 0;

                var practicalPossible = enrolledStudents.Count * practicalSessions.Count;
                var practicalAttended = practicalSessions.Sum(s => s.AttendanceRecords.Count);
                var practicalAbsenceRate = practicalPossible > 0 ?
                    (1 - (double)practicalAttended / practicalPossible) * 100 : 0;

                // Risk altındaki öğrencileri hesapla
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

                // Sınıf kullanım istatistikleri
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

                // Oturum detaylarını hazırla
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
                    TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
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

        public async Task<TeacherRiskSummaryDto> GetTeacherRiskSummaryAsync(
            int teacherId, ReportFilterDto? filter = null, int? departmentId = null)
        {
            var courses = await _context.Courses
                .Include(c => c.StudentCourses)
                    .ThenInclude(sc => sc.Student)
                .Where(c => c.TeacherId == teacherId && c.IsActive)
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

            return new TeacherRiskSummaryDto
            {
                TeacherId = teacherId,
                TotalCourses = courses.Count,
                TotalStudents = courses.Sum(c => c.StudentCourses.Count(sc => sc.IsActive)),
                TotalRiskStudents = allRiskStudents.Count,
                CourseRisks = courseRisks
            };
        }

        public async Task<List<TeacherCourseOverviewDto>> GetTeacherCoursesOverviewAsync(int teacherId)
        {
            var courses = await _context.Courses
                .Include(c => c.Department)
                .Include(c => c.StudentCourses)
                    .ThenInclude(sc => sc.Student)
                .Include(c => c.AttendanceSessions)
                .Where(c => c.TeacherId == teacherId && c.IsActive)
                .ToListAsync();

            var result = courses.Select(course =>
            {
                var enrolledCount = course.StudentCourses.Count(sc => sc.IsActive);
                var completedSessions = course.AttendanceSessions.Count(s => !s.IsActive);
                var totalSessions = course.AttendanceSessions.Count;

                return new TeacherCourseOverviewDto
                {
                    CourseId = course.Id,
                    CourseCode = course.CourseCode,
                    CourseName = course.CourseName,
                    DepartmentName = course.Department?.Name ?? "Belirtilmemiş",
                    CourseType = course.CourseType,
                    EnrolledStudentsCount = enrolledCount,
                    TotalSessionsCount = totalSessions,
                    CompletedSessionsCount = completedSessions
                };
            }).ToList();

            return result;
        }

        public async Task<List<TeacherSessionSummaryDto>> GetTeacherCourseSessionsSummaryAsync(
            int teacherId, int courseId)
        {
            // Önce dersin öğretim görevlisine ait olduğunu kontrol et
            var course = await _context.Courses
                .Include(c => c.StudentCourses)
                .FirstOrDefaultAsync(c => c.Id == courseId && c.TeacherId == teacherId);

            if (course == null)
                throw new ArgumentException("Ders bulunamadı veya size ait değil.");

            var enrolledCount = course.StudentCourses.Count(sc => sc.IsActive);

            var sessions = await _context.AttendanceSessions
                .Include(s => s.Classroom)
                .Include(s => s.AttendanceRecords)
                .Where(s => s.CourseId == courseId)
                .OrderByDescending(s => s.StartTime)
                .ToListAsync();

            var result = sessions.Select(session =>
            {
                var attendedCount = session.AttendanceRecords
                    .Count(ar => ar.IsPresent && ar.IsLocationValid);

                return new TeacherSessionSummaryDto
                {
                    SessionId = session.Id,
                    CourseName = course.CourseName,
                    CourseCode = course.CourseCode,
                    SessionDate = session.StartTime.Date,
                    StartTime = session.StartTime.ToString("HH:mm"),
                    EndTime = session.EndTime.ToString("HH:mm"),
                    AttendanceStartTime = session.StartTime,
                    AttendanceEndTime = session.EndTime,
                    AttendedStudentsCount = attendedCount,
                    EnrolledStudentsCount = enrolledCount,
                    SessionType = session.SessionType,
                    ClassroomName = session.Classroom?.Name ?? "Belirtilmemiş",
                    BuildingName = session.Classroom?.BuildingName ?? "",
                    IsCompleted = !session.IsActive
                };
            }).ToList();

            return result;
        }
    }
}