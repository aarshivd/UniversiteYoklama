using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public partial class ReportService
    {
        /// <summary>
        /// Öğrencinin belirli bir dersteki yoklama raporunu getirir
        /// Dönem bazlı filtreleme destekler
        /// </summary>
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

            // Dönem tarihlerini çöz
            var (startDate, endDate, semesterId) = await ResolveSemesterDatesAsync(filter);

            // Yoklama oturumlarını getir (sınav oturumları hariç)
            var sessionsQuery = _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .Include(s => s.Classroom)
                .Where(s => s.CourseId == courseId && !s.ExamSessionId.HasValue);

            // Dönem/tarih filtresi uygula
            sessionsQuery = ApplySemesterFilter(sessionsQuery, startDate, endDate, semesterId);

            // SessionType filtresi
            if (!string.IsNullOrEmpty(filter?.SessionType))
                sessionsQuery = sessionsQuery.Where(s => s.SessionType == filter.SessionType);

            var sessions = await sessionsQuery.OrderBy(s => s.StartTime).ToListAsync();

            // Öğrencinin yoklama kayıtları
            var sessionIds = sessions.Select(s => s.Id).ToList();
            var attendanceRecords = await _context.AttendanceRecords
                .Where(ar => ar.StudentId == studentId && sessionIds.Contains(ar.SessionId))
                .OrderBy(ar => ar.Timestamp)
                .ToListAsync();

            // Teorik ve pratik oturumları ayır
            var theoreticalSessions = sessions.Where(s => s.SessionType == "Theoretical").ToList();
            var practicalSessions = sessions.Where(s => s.SessionType == "Practical").ToList();

            // Katılım sayıları
            var totalSessions = sessions.Count;
            var totalTheoretical = theoreticalSessions.Count;
            var totalPractical = practicalSessions.Count;

            var attendedSessions = attendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid);
            var attendedTheoretical = attendanceRecords.Count(ar =>
                ar.IsPresent && ar.IsLocationValid &&
                theoreticalSessions.Any(s => s.Id == ar.SessionId));
            var attendedPractical = attendanceRecords.Count(ar =>
                ar.IsPresent && ar.IsLocationValid &&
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
                
                string status;
                if (record == null)
                {
                    status = "Yok";
                }
                else if (record.IsExcused)
                {
                    status = "Mazeretli";
                }
                else if (!record.IsPresent)
                {
                    status = "Yok";
                }
                else if (!record.IsLocationValid)
                {
                    status = "Sınıf Dışı";
                }
                else
                {
                    status = "Var";
                }

                attendanceDetails.Add(new AttendanceDetailDto
                {
                    SessionId = session.Id,
                    SessionDate = _timeService.ToLocalTime(session.StartTime),
                    SessionCode = session.SessionCode,
                    SessionType = session.SessionType ?? "Unknown",
                    SessionSource = DetermineSessionSource(session, course),
                    ClassroomName = session.Classroom?.Name ?? "Bilinmeyen",
                    BuildingName = session.Classroom?.BuildingName ?? "Bilinmeyen",
                    CheckinTime = _timeService.ToLocalTime(record?.Timestamp),
                    IsPresent = record?.IsPresent ?? false,
                    IsValidLocation = record?.IsLocationValid,
                    DistanceFromClassroom = record?.DistanceFromClassroom.HasValue == true 
                        ? (double?)record.DistanceFromClassroom.Value 
                        : null,
                    Status = status
                });
            }

            // Efektif limit hesapla (sayısal veya yüzdelik) — AbsenceLimitService ile tutarlı
            var theoreticalEffectiveLimit = GetEffectiveLimit(
                course.TheoreticalAbsenceLimit, course.TheoreticalAbsenceLimitPercentage, totalTheoretical);
            var practicalEffectiveLimit = GetEffectiveLimit(
                course.PracticalAbsenceLimit, course.PracticalAbsenceLimitPercentage, totalPractical);

            // Risk durumu belirleme (efektif limit ile)
            var theoreticalStatus = GetRiskStatus(missedTheoretical, theoreticalEffectiveLimit);
            var practicalStatus = GetRiskStatus(missedPractical, practicalEffectiveLimit);
            var overallStatus = (theoreticalStatus == "Aştı" || practicalStatus == "Aştı" ||
                                theoreticalStatus == "Kritik" || practicalStatus == "Kritik") ? "Devamsız" :
                               (theoreticalStatus == "Risk" || practicalStatus == "Risk") ? "Risk" : "Güvenli";

            // Kalan haklar hesaplama (efektif limit ile)
            var remainingTheoretical = theoreticalEffectiveLimit.HasValue
                ? Math.Max(0, theoreticalEffectiveLimit.Value - missedTheoretical)
                : int.MaxValue;
            var remainingPractical = practicalEffectiveLimit.HasValue
                ? Math.Max(0, practicalEffectiveLimit.Value - missedPractical)
                : int.MaxValue;

            return new StudentAttendanceReportDto
            {
                StudentId = studentId,
                StudentName = $"{student.FirstName} {student.LastName}",
                StudentNumber = student.StudentNumber ?? "",
                CourseId = courseId,
                CourseName = course.CourseName,
                CourseCode = course.CourseCode,
                CourseType = course.CourseType,
                TeacherName = course.Teacher != null 
                    ? $"{course.Teacher.FirstName} {course.Teacher.LastName}" 
                    : "Bilinmiyor",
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
                TheoreticalAbsenceLimit = theoreticalEffectiveLimit,
                PracticalAbsenceLimit = practicalEffectiveLimit,
                RemainingTheoreticalAbsences = remainingTheoretical,
                RemainingPracticalAbsences = remainingPractical,
                Status = overallStatus,
                TheoreticalStatus = theoreticalStatus,
                PracticalStatus = practicalStatus,
                AttendanceDetails = attendanceDetails
            };
        }

        /// <summary>
        /// Öğrencinin tüm derslerindeki yoklama raporlarını getirir
        /// </summary>
        public async Task<List<StudentAttendanceReportDto>> GetStudentAllCoursesReportAsync(
            int studentId, ReportFilterDto? filter = null, int? departmentId = null)
        {
            // Öğrenci kontrolü
            var student = await _context.Users
                .FirstOrDefaultAsync(u => u.Id == studentId && u.UserType == "Student");

            if (student == null)
                throw new ArgumentException("Öğrenci bulunamadı.");

            var studentCoursesQuery = _context.StudentCourses
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.Teacher)
                .Where(sc => sc.StudentId == studentId && sc.IsActive);

            // DepartmentId filtrelemesi
            if (departmentId.HasValue)
            {
                studentCoursesQuery = studentCoursesQuery
                    .Where(sc => sc.Course.DepartmentId == departmentId.Value);
            }

            var studentCourses = await studentCoursesQuery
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

            return reports.OrderBy(r => r.CourseName).ToList();
        }

        /// <summary>
        /// Öğrencinin dersleri için detaylı rapor (devamsızlık limitleri dahil)
        /// </summary>
        public async Task<List<StudentCourseDetailReportDto>> GetStudentCoursesDetailedReportAsync(
            int studentId, ReportFilterDto? filter = null, int? departmentId = null)
        {
            var reports = await GetStudentAllCoursesReportAsync(studentId, filter, departmentId);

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

        /// <summary>
        /// Öğrencinin bir dersteki tüm oturumları detaylı olarak getirir
        /// </summary>
        public async Task<List<StudentSessionDetailDto>> GetCourseSessionsForStudentAsync(
            int studentId, int courseId, int? departmentId = null)
        {
            var course = await _context.Courses
                .Include(c => c.SessionTemplates)
                .Include(c => c.SingleSessions)
                .FirstOrDefaultAsync(c => c.Id == courseId);

            if (course == null)
                throw new ArgumentException("Ders bulunamadı.");

            // Departman kontrolü
            if (departmentId.HasValue && course.DepartmentId != departmentId.Value)
                throw new UnauthorizedAccessException("Bu derse erişim yetkiniz yok.");

            // Öğrenci bu derse kayıtlı mı kontrol et
            var isEnrolled = await _context.StudentCourses
                .AnyAsync(sc => sc.StudentId == studentId && sc.CourseId == courseId && sc.IsActive);

            if (!isEnrolled)
                throw new ArgumentException("Öğrenci bu derse kayıtlı değil.");

            // Oturumları tarihe göre artan sırada al (en eski önce, sınav oturumları hariç)
            var sessions = await _context.AttendanceSessions
                .Include(s => s.Classroom)
                .Include(s => s.AttendanceRecords)
                .Where(s => s.CourseId == courseId && !s.ExamSessionId.HasValue)
                .OrderBy(s => s.StartTime)
                .ToListAsync();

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
                    SessionDate = _timeService.ToLocalTime(session.StartTime).Date,
                    StartTime = _timeService.ToLocalTime(session.StartTime),
                    EndTime = _timeService.ToLocalTime(session.EndTime),
                    SessionType = session.SessionType ?? "Unknown",
                    SessionSource = DetermineSessionSource(session, course),
                    ClassroomName = session.Classroom?.Name ?? "Bilinmeyen",
                    BuildingName = session.Classroom?.BuildingName ?? "Bilinmeyen",
                    AttendanceCount = session.AttendanceRecords.Count(ar => ar.IsPresent && ar.IsLocationValid),
                    IsAttended = record != null && record.IsPresent && record.IsLocationValid,
                    CheckinTime = _timeService.ToLocalTime(record?.Timestamp),
                    IsValidLocation = record?.IsLocationValid,
                    DistanceFromClassroom = record?.DistanceFromClassroom.HasValue == true
                        ? (double?)record.DistanceFromClassroom.Value
                        : null
                });
            }

            return result.OrderByDescending(r => r.SessionDate).ToList();
        }

        /// <summary>
        /// Öğrencinin bir dersteki yoklama detaylarını getirir
        /// Dönem bazlı filtreleme destekler
        /// </summary>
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

            // Dönem tarihlerini çöz
            var (startDate, endDate, semesterId) = await ResolveSemesterDatesAsync(filter);

            var sessionsQuery = _context.AttendanceSessions
                .Include(s => s.AttendanceRecords)
                .Include(s => s.Classroom)
                .Where(s => s.CourseId == courseId && !s.ExamSessionId.HasValue);

            // Dönem/tarih filtresi uygula
            sessionsQuery = ApplySemesterFilter(sessionsQuery, startDate, endDate, semesterId);

            // SessionType filtresi
            if (!string.IsNullOrEmpty(filter?.SessionType))
                sessionsQuery = sessionsQuery.Where(s => s.SessionType == filter.SessionType);

            var sessions = await sessionsQuery.OrderBy(s => s.StartTime).ToListAsync();
            
            var sessionIds = sessions.Select(s => s.Id).ToList();
            var attendanceRecords = await _context.AttendanceRecords
                .Where(ar => ar.StudentId == studentId && sessionIds.Contains(ar.SessionId))
                .ToListAsync();

            var attendanceDetails = new List<AttendanceDetailDto>();
            
            foreach (var session in sessions)
            {
                var record = attendanceRecords.FirstOrDefault(ar => ar.SessionId == session.Id);
                
                string status;
                if (record == null)
                {
                    status = "Yok";
                }
                else if (record.IsExcused)
                {
                    status = "Mazeretli";
                }
                else if (!record.IsPresent)
                {
                    status = "Yok";
                }
                else if (!record.IsLocationValid)
                {
                    status = "Sınıf Dışı";
                }
                else
                {
                    status = "Var";
                }

                attendanceDetails.Add(new AttendanceDetailDto
                {
                    SessionId = session.Id,
                    SessionDate = _timeService.ToLocalTime(session.StartTime),
                    SessionCode = session.SessionCode,
                    SessionType = session.SessionType ?? "Unknown",
                    SessionSource = DetermineSessionSource(session, course),
                    ClassroomName = session.Classroom?.Name ?? "Bilinmeyen",
                    BuildingName = session.Classroom?.BuildingName ?? "Bilinmeyen",
                    CheckinTime = _timeService.ToLocalTime(record?.Timestamp),
                    IsPresent = record?.IsPresent ?? false,
                    IsValidLocation = record?.IsLocationValid,
                    DistanceFromClassroom = record?.DistanceFromClassroom.HasValue == true 
                        ? (double?)record.DistanceFromClassroom.Value 
                        : null,
                    Status = status
                });
            }

            return attendanceDetails;
        }

        /// <summary>
        /// Öğrencinin devamsızlık raporunu getirir
        /// </summary>
        public async Task<StudentAbsenceReportDto> GetStudentAbsenceReportAsync(
            int studentId,
            int? courseId = null,
            DateTime? startDate = null,
            DateTime? endDate = null)
        {
            // Öğrenci kontrolü
            var student = await _context.Users.FindAsync(studentId);
            if (student == null)
                throw new ArgumentException("Öğrenci bulunamadı.");

            var query = _context.AttendanceSessions
                .Include(s => s.Course)
                .Include(s => s.AttendanceRecords.Where(ar => ar.StudentId == studentId))
                .Where(s => s.EndTime < DateTime.UtcNow && !s.ExamSessionId.HasValue); // Sadece bitmiş ders oturumları (sınav hariç)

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

            // Mazeret bilgilerini toplu olarak al
            var sessionIds = sessions.Select(s => s.Id).ToList();
            var attendanceRecordIds = sessions
                .SelectMany(s => s.AttendanceRecords)
                .Select(ar => ar.Id)
                .ToList();
            
            var excuses = await _context.Excuses
                .Where(e => attendanceRecordIds.Contains(e.AttendanceRecordId))
                .ToListAsync();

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
                    excuse = excuses.FirstOrDefault(e => e.AttendanceRecordId == attendanceRecord.Id);
                }

                absenceDetails.Add(new StudentSessionAbsenceDto
                {
                    SessionId = session.Id,
                    CourseName = session.Course?.CourseName ?? "Bilinmiyor",
                    CourseCode = session.Course?.CourseCode ?? "",
                    SessionDate = _timeService.ToLocalTime(session.StartTime).Date,
                    SessionType = session.SessionType ?? "Unknown",
                    AttendanceStatus = status,
                    IsAbsent = isAbsent,
                    IsExcused = attendanceRecord?.IsExcused ?? false,
                    DistanceFromClassroom = attendanceRecord?.DistanceFromClassroom,
                    HasExcuse = excuse != null,
                    ExcuseStatus = excuse?.Status.ToString(),
                    ExcuseReason = excuse?.Reason
                });
            }

            return new StudentAbsenceReportDto
            {
                StudentId = studentId,
                StudentName = $"{student.FirstName} {student.LastName}",
                StudentNumber = student.StudentNumber ?? "",
                TotalSessions = sessions.Count,
                TotalPresent = totalPresent,
                TotalAbsent = totalAbsences,
                TotalExcused = totalExcused,
                TotalOutOfClass = totalOutOfClass,
                AttendanceRate = sessions.Count > 0
                    ? Math.Round((double)(totalPresent + totalExcused) / sessions.Count * 100, 2)
                    : 0,
                AbsenceDetails = absenceDetails.OrderByDescending(ad => ad.SessionDate).ToList()
            };
        }
    }
}