using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public partial class ReportService
    {
        public async Task<StudentAttendanceReportDto> GetStudentAttendanceReportAsync(
            int studentId, int courseId, ReportFilterDto? filter = null)
        {
            var student = await _context.Users
                .FirstOrDefaultAsync(u => u.Id == studentId && u.UserType == "Student");

            if (student == null)
                throw new ArgumentException("Öğrenci bulunamadı.");

            var course = await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.SessionTemplates)
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions)
                    .ThenInclude(ss => ss.Classroom)
                .FirstOrDefaultAsync(c => c.Id == courseId);

            if (course == null)
                throw new ArgumentException("Ders bulunamadı.");

            // Yoklama oturumlarını getir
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

            var sessions = await sessionsQuery.OrderBy(s => s.StartTime).ToListAsync();

            // Öğrencinin yoklama kayıtları
            var attendanceRecords = await _context.AttendanceRecords
                .Where(ar => ar.StudentId == studentId &&
                            sessions.Select(s => s.Id).Contains(ar.SessionId))
                .OrderBy(ar => ar.Timestamp)
                .ToListAsync();

            // Teorik ve pratik oturumları ayır
            var theoreticalSessions = sessions.Where(s => s.SessionType == "Theoretical").ToList();
            var practicalSessions = sessions.Where(s => s.SessionType == "Practical").ToList();

            // Katılım sayıları
            var totalSessions = sessions.Count;
            var totalTheoretical = theoreticalSessions.Count;
            var totalPractical = practicalSessions.Count;

            var attendedSessions = attendanceRecords.Count;
            var attendedTheoretical = attendanceRecords.Count(ar =>
                theoreticalSessions.Any(s => s.Id == ar.SessionId));
            var attendedPractical = attendanceRecords.Count(ar =>
                practicalSessions.Any(s => s.Id == ar.SessionId));

            // Devamsızlıklar
            var missedSessions = totalSessions - attendedSessions;
            var missedTheoretical = totalTheoretical - attendedTheoretical;
            var missedPractical = totalPractical - attendedPractical;

            // Konum bazlı
            var validLocationCount = attendanceRecords.Count(ar => ar.IsLocationValid);
            var invalidLocationCount = attendanceRecords.Count(ar => !ar.IsLocationValid);

            // Yüzdeler
            var attendancePercentage = totalSessions > 0 ?
                (double)attendedSessions / totalSessions * 100 : 0;
            var theoreticalPercentage = totalTheoretical > 0 ?
                (double)attendedTheoretical / totalTheoretical * 100 : 0;
            var practicalPercentage = totalPractical > 0 ?
                (double)attendedPractical / totalPractical * 100 : 0;

            // Detaylı yoklama bilgileri
            var attendanceDetails = new List<AttendanceDetailDto>();
            foreach (var session in sessions)
            {
                var record = attendanceRecords.FirstOrDefault(ar => ar.SessionId == session.Id);
                attendanceDetails.Add(new AttendanceDetailDto
                {
                    SessionId = session.Id,
                    SessionDate = session.StartTime,
                    SessionCode = session.SessionCode,
                    SessionType = session.SessionType ?? "Unknown",
                    SessionSource = DetermineSessionSource(session, course),
                    ClassroomName = session.Classroom?.Name ?? "Bilinmeyen",
                    BuildingName = session.Classroom?.BuildingName ?? "Bilinmeyen",
                    CheckinTime = record?.Timestamp,
                    IsPresent = record != null,
                    IsValidLocation = record?.IsLocationValid,
                    DistanceFromClassroom = record != null && record.DistanceFromClassroom.HasValue ? (double?)record.DistanceFromClassroom.Value : null,
                    Status = record != null ?
                        (record.IsLocationValid ? "Var" : "Sınıf Dışı") : "Yok"
                });
            }

            // Risk durumu belirleme
            var theoreticalStatus = GetRiskStatus(missedTheoretical, course.TheoreticalAbsenceLimit);
            var practicalStatus = GetRiskStatus(missedPractical, course.PracticalAbsenceLimit);
            var overallStatus = (theoreticalStatus == "Kritik" || practicalStatus == "Kritik") ? "Devamsız" :
                               (theoreticalStatus == "Risk" || practicalStatus == "Risk") ? "Risk" : "Başarılı";

            return new StudentAttendanceReportDto
            {
                StudentId = studentId,
                StudentName = $"{student.FirstName} {student.LastName}",
                StudentNumber = student.StudentNumber ?? "",
                CourseId = courseId,
                CourseName = course.CourseName,
                CourseCode = course.CourseCode,
                CourseType = course.CourseType,
                TeacherName = course.Teacher != null ? $"{course.Teacher.FirstName} {course.Teacher.LastName}" : "Bilinmiyor",
                TotalSessions = totalSessions,
                TotalTheoreticalSessions = totalTheoretical,
                TotalPracticalSessions = totalPractical,
                AttendedSessions = attendedSessions,
                AttendedTheoreticalSessions = attendedTheoretical,
                AttendedPracticalSessions = attendedPractical,
                MissedSessions = missedSessions,
                MissedTheoreticalSessions = missedTheoretical,
                MissedPracticalSessions = missedPractical,
                ValidLocationAttendance = validLocationCount,
                InvalidLocationAttendance = invalidLocationCount,
                AttendancePercentage = Math.Round(attendancePercentage, 2),
                TheoreticalAttendancePercentage = Math.Round(theoreticalPercentage, 2),
                PracticalAttendancePercentage = Math.Round(practicalPercentage, 2),
                TheoreticalAbsenceLimit = course.TheoreticalAbsenceLimit,
                PracticalAbsenceLimit = course.PracticalAbsenceLimit,
                RemainingTheoreticalAbsences = course.TheoreticalAbsenceLimit.HasValue ?
                    Math.Max(0, course.TheoreticalAbsenceLimit.Value - missedTheoretical) : int.MaxValue,
                RemainingPracticalAbsences = course.PracticalAbsenceLimit.HasValue ?
                    Math.Max(0, course.PracticalAbsenceLimit.Value - missedPractical) : int.MaxValue,
                Status = overallStatus,
                TheoreticalStatus = theoreticalStatus,
                PracticalStatus = practicalStatus,
                AttendanceDetails = attendanceDetails
            };
        }

        public async Task<List<StudentAttendanceReportDto>> GetStudentAllCoursesReportAsync(
            int studentId, ReportFilterDto? filter = null, int? departmentId = null)
        {
            var studentCourses = await _context.StudentCourses
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.Teacher)
                .Where(sc => sc.StudentId == studentId && sc.IsActive)
                .Select(sc => sc.Course)
                .ToListAsync();

            var reports = new List<StudentAttendanceReportDto>();
            foreach (var course in studentCourses)
            {
                try
                {
                    var report = await GetStudentAttendanceReportAsync(studentId, course.Id, filter);
                    reports.Add(report);
                }
                catch
                {
                    // Hata durumunda bu dersi atla
                    continue;
                }
            }

            return reports;
        }

        public async Task<List<StudentCourseDetailReportDto>> GetStudentCoursesDetailedReportAsync(
            int studentId, ReportFilterDto? filter = null, int? departmentId = null)
        {
            var reports = await GetStudentAllCoursesReportAsync(studentId, filter);

            return reports.Select(r => new StudentCourseDetailReportDto
            {
                CourseId = r.CourseId,
                CourseName = r.CourseName,
                CourseCode = r.CourseCode,
                CourseType = r.CourseType,
                TeacherName = r.TeacherName,
                TotalSessions = r.TotalSessions,
                TotalTheoreticalSessions = r.TotalTheoreticalSessions,
                TotalPracticalSessions = r.TotalPracticalSessions,
                AttendedSessions = r.AttendedSessions,
                AttendedTheoreticalSessions = r.AttendedTheoreticalSessions,
                AttendedPracticalSessions = r.AttendedPracticalSessions,
                MissedSessions = r.MissedSessions,
                MissedTheoreticalSessions = r.MissedTheoreticalSessions,
                MissedPracticalSessions = r.MissedPracticalSessions,
                ValidLocationAttendance = r.ValidLocationAttendance,
                InvalidLocationAttendance = r.InvalidLocationAttendance,
                AttendancePercentage = r.AttendancePercentage,
                TheoreticalAttendancePercentage = r.TheoreticalAttendancePercentage,
                PracticalAttendancePercentage = r.PracticalAttendancePercentage,
                TheoreticalAbsenceLimit = r.TheoreticalAbsenceLimit,
                PracticalAbsenceLimit = r.PracticalAbsenceLimit,
                RemainingTheoreticalAbsences = r.RemainingTheoreticalAbsences,
                RemainingPracticalAbsences = r.RemainingPracticalAbsences,
                Status = r.Status,
                TheoreticalStatus = r.TheoreticalStatus,
                PracticalStatus = r.PracticalStatus
            }).ToList();
        }

        public async Task<List<StudentSessionDetailDto>> GetCourseSessionsForStudentAsync(
            int studentId, int courseId, int? departmentId = null)
        {
            // Oturumları tarihe göre artan sırada al (en eski önce)
            var sessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Include(s => s.Classroom)
                .Include(s => s.AttendanceRecords)
                .Where(s => s.CourseId == courseId)
                .OrderBy(s => s.StartTime)
                .ToListAsync();

            var course = await _context.Courses
                .Include(c => c.SessionTemplates)
                .Include(c => c.SingleSessions)
                .FirstOrDefaultAsync(c => c.Id == courseId);

            if (course == null)
                throw new ArgumentException("Ders bulunamadı.");

            var result = new List<StudentSessionDetailDto>();
            
            // Oturum numarasını hesaplamak için indeks kullan
            for (int i = 0; i < sessions.Count; i++)
            {
                var session = sessions[i];
                var record = session.AttendanceRecords.FirstOrDefault(ar => ar.StudentId == studentId);
                
                result.Add(new StudentSessionDetailDto
                {
                    SessionId = session.Id,
                    CourseName = course.CourseName,
                    SessionNumber = i + 1,
                    SessionDate = session.StartTime,
                    StartTime = session.StartTime,
                    EndTime = session.EndTime,
                    SessionType = session.SessionType ?? "Unknown",
                    SessionSource = DetermineSessionSource(session, course),
                    ClassroomName = session.Classroom?.Name ?? "Bilinmeyen",
                    BuildingName = session.Classroom?.BuildingName ?? "Bilinmeyen",
                    AttendanceCount = session.AttendanceRecords.Count,
                    IsAttended = record != null,
                    CheckinTime = record?.Timestamp,
                    IsValidLocation = record?.IsLocationValid,
                    DistanceFromClassroom = record != null && record.DistanceFromClassroom.HasValue 
                        ? (double?)record.DistanceFromClassroom.Value 
                        : null
                });
            }

            return result.OrderByDescending(r => r.SessionDate).ToList();
        }

        public async Task<List<AttendanceDetailDto>> GetStudentAttendanceDetailsAsync(
            int studentId, int courseId, ReportFilterDto? filter = null)
        {
            var course = await _context.Courses
                .Include(c => c.SessionTemplates)
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions)
                    .ThenInclude(ss => ss.Classroom)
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

            var sessions = await sessionsQuery.OrderBy(s => s.StartTime).ToListAsync();
            var attendanceRecords = await _context.AttendanceRecords
                .Where(ar => ar.StudentId == studentId &&
                            sessions.Select(s => s.Id).Contains(ar.SessionId))
                .ToListAsync();

            var attendanceDetails = new List<AttendanceDetailDto>();
            foreach (var session in sessions)
            {
                var record = attendanceRecords.FirstOrDefault(ar => ar.SessionId == session.Id);
                attendanceDetails.Add(new AttendanceDetailDto
                {
                    SessionId = session.Id,
                    SessionDate = session.StartTime,
                    SessionCode = session.SessionCode,
                    SessionType = session.SessionType ?? "Unknown",
                    SessionSource = DetermineSessionSource(session, course),
                    ClassroomName = session.Classroom?.Name ?? "Bilinmeyen",
                    BuildingName = session.Classroom?.BuildingName ?? "Bilinmeyen",
                    CheckinTime = record?.Timestamp,
                    IsPresent = record != null,
                    IsValidLocation = record?.IsLocationValid,
                    DistanceFromClassroom = record != null && record.DistanceFromClassroom.HasValue ? (double?)record.DistanceFromClassroom.Value : null,
                    Status = record != null ?
                        (record.IsLocationValid ? "Var" : "Sınıf Dışı") : "Yok"
                });
            }

            return attendanceDetails;
        }

        public async Task<StudentAbsenceReportDto> GetStudentAbsenceReportAsync(
            int studentId, 
            int? courseId = null,
            DateTime? startDate = null,
            DateTime? endDate = null)
        {
            var query = _context.AttendanceSessions
                .Include(s => s.Course)
                .Include(s => s.AttendanceRecords.Where(ar => ar.StudentId == studentId))
                .Where(s => s.EndTime < DateTime.Now); // Sadece bitmiş oturumlar

            if (courseId.HasValue)
                query = query.Where(s => s.CourseId == courseId.Value);

            if (startDate.HasValue)
                query = query.Where(s => s.StartTime >= startDate.Value);

            if (endDate.HasValue)
                query = query.Where(s => s.EndTime <= endDate.Value);

            var sessions = await query.ToListAsync();

            var absenceDetails = new List<StudentSessionAbsenceDto>();
            int totalAbsences = 0;
            int totalExcused = 0;
            int totalPresent = 0;
            int totalOutOfClass = 0;

            foreach (var session in sessions)
            {
                var attendanceRecord = session.AttendanceRecords.FirstOrDefault();
                
                string status;
                bool isAbsent = false;

                if (attendanceRecord == null)
                {
                    status = "Katılmadı";
                    isAbsent = true;
                    totalAbsences++;
                }
                else if (attendanceRecord.IsExcused)
                {
                    status = "Mazeretli";
                    totalExcused++;
                }
                else if (!attendanceRecord.IsPresent)
                {
                    status = "Katılmadı";
                    isAbsent = true;
                    totalAbsences++;
                }
                else if (!attendanceRecord.IsLocationValid)
                {
                    status = $"Sınıf Dışında ({attendanceRecord.DistanceFromClassroom:F0}m)";
                    isAbsent = true;
                    totalOutOfClass++;
                    totalAbsences++;
                }
                else
                {
                    status = "Katıldı";
                    totalPresent++;
                }

                // Mazeret bilgisi
                Excuse? excuse = null;
                if (attendanceRecord != null)
                {
                    excuse = await _context.Excuses
                        .FirstOrDefaultAsync(e =>
                            e.AttendanceRecordId == attendanceRecord.Id);
                }

                absenceDetails.Add(new StudentSessionAbsenceDto
                {
                    SessionId = session.Id,
                    CourseName = session.Course.CourseName,
                    CourseCode = session.Course.CourseCode,
                    SessionDate = session.StartTime.Date,
                    SessionType = session.SessionType,
                    AttendanceStatus = status,
                    IsAbsent = isAbsent,
                    IsExcused = attendanceRecord?.IsExcused ?? false,
                    DistanceFromClassroom = attendanceRecord?.DistanceFromClassroom,
                    HasExcuse = excuse != null,
                    ExcuseStatus = excuse?.Status.ToString(),
                    ExcuseReason = excuse?.Reason
                });
            }

            var student = await _context.Users.FindAsync(studentId);

            return new StudentAbsenceReportDto
            {
                StudentId = studentId,
                StudentName = $"{student.FirstName} {student.LastName}",
                StudentNumber = student.StudentNumber,
                TotalSessions = sessions.Count,
                TotalPresent = totalPresent,
                TotalAbsent = totalAbsences,
                TotalExcused = totalExcused,
                TotalOutOfClass = totalOutOfClass,
                AttendanceRate = sessions.Count > 0 
                    ? (double)(totalPresent + totalExcused) / sessions.Count * 100 
                    : 0,
                AbsenceDetails = absenceDetails.OrderByDescending(ad => ad.SessionDate).ToList()
            };
        }
    }
}