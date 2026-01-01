using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Helpers;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// ✅ Task 3: Devamsızlık limiti hesaplama ve risk değerlendirme servisi
    /// AttendanceStatus enum kullanarak geçerli katılımları sayar
    /// </summary>
    public class AbsenceLimitService : IAbsenceLimitService
    {
        private readonly ApplicationDbContext _context;

        public AbsenceLimitService(ApplicationDbContext context)
        {
            _context = context;
        }

        /// <summary>
        /// Belirli bir öğrencinin bir dersteki devamsızlık durumunu hesaplar
        /// </summary>
        public async Task<StudentAbsenceLimitDto> GetStudentAbsenceLimitAsync(int studentId, int courseId)
        {
            // Öğrenci bilgisi
            var student = await _context.Users.FindAsync(studentId);
            if (student == null)
                throw new Exception("Öğrenci bulunamadı");

            // Ders bilgisi
            var course = await _context.Courses
                .Include(c => c.AttendanceSessions)
                    .ThenInclude(s => s.AttendanceRecords)
                .FirstOrDefaultAsync(c => c.Id == courseId);

            if (course == null)
                throw new Exception("Ders bulunamadı");

            // Teorik ve uygulama oturumlarını ayır
            var theoreticalSessions = course.AttendanceSessions
                .Where(s => s.SessionType == "Theoretical")
                .ToList();

            var practicalSessions = course.AttendanceSessions
                .Where(s => s.SessionType == "Practical")
                .ToList();

            // Teorik devamsızlık hesaplama
            var theoreticalAttended = theoreticalSessions
                .SelectMany(s => s.AttendanceRecords)
                .Where(ar => ar.StudentId == studentId)
                .Count(ar => ar.Status.IsValidAttendance()); // ✅ AttendanceStatus kullanarak

            var theoreticalAbsences = theoreticalSessions.Count - theoreticalAttended;
            var theoreticalRemaining = course.TheoreticalAbsenceLimit.HasValue
                ? course.TheoreticalAbsenceLimit.Value - theoreticalAbsences
                : (int?)null;

            // Uygulama devamsızlık hesaplama
            var practicalAttended = practicalSessions
                .SelectMany(s => s.AttendanceRecords)
                .Where(ar => ar.StudentId == studentId)
                .Count(ar => ar.Status.IsValidAttendance()); // ✅ AttendanceStatus kullanarak

            var practicalAbsences = practicalSessions.Count - practicalAttended;
            var practicalRemaining = course.PracticalAbsenceLimit.HasValue
                ? course.PracticalAbsenceLimit.Value - practicalAbsences
                : (int?)null;

            // Risk seviyelerini hesapla
            var theoreticalRisk = CalculateRiskLevel(theoreticalAbsences, course.TheoreticalAbsenceLimit);
            var practicalRisk = CalculateRiskLevel(practicalAbsences, course.PracticalAbsenceLimit);

            // Genel risk seviyesi (en yüksek risk)
            var overallRisk = GetHighestRisk(theoreticalRisk, practicalRisk);

            return new StudentAbsenceLimitDto
            {
                StudentId = studentId,
                StudentNumber = student.StudentNumber ?? "",
                StudentName = $"{student.FirstName} {student.LastName}",

                CourseId = courseId,
                CourseCode = course.CourseCode,
                CourseName = course.CourseName,
                CourseType = course.CourseType,

                // Teorik
                TheoreticalAbsenceLimit = course.TheoreticalAbsenceLimit,
                TheoreticalTotalSessions = theoreticalSessions.Count,
                TheoreticalAttendedSessions = theoreticalAttended,
                TheoreticalAbsences = theoreticalAbsences,
                TheoreticalRemainingAbsences = theoreticalRemaining,
                TheoreticalRiskLevel = theoreticalRisk,

                // Uygulama
                PracticalAbsenceLimit = course.PracticalAbsenceLimit,
                PracticalTotalSessions = practicalSessions.Count,
                PracticalAttendedSessions = practicalAttended,
                PracticalAbsences = practicalAbsences,
                PracticalRemainingAbsences = practicalRemaining,
                PracticalRiskLevel = practicalRisk,

                // Genel
                OverallRiskLevel = overallRisk,
                IsAtRisk = overallRisk != AbsenceRiskLevel.Safe
            };
        }

        /// <summary>
        /// Bir öğrencinin tüm derslerindeki devamsızlık durumlarını hesaplar
        /// </summary>
        public async Task<List<StudentAbsenceLimitDto>> GetStudentAllAbsenceLimitsAsync(int studentId)
        {
            // Öğrencinin kayıtlı olduğu dersler
            var enrollments = await _context.StudentCourses
                .Where(sc => sc.StudentId == studentId && sc.IsActive)
                .Select(sc => sc.CourseId)
                .ToListAsync();

            var results = new List<StudentAbsenceLimitDto>();

            foreach (var courseId in enrollments)
            {
                var limit = await GetStudentAbsenceLimitAsync(studentId, courseId);
                results.Add(limit);
            }

            // Risk seviyesine göre sırala (en riskli önce)
            return results
                .OrderByDescending(r => GetRiskPriority(r.OverallRiskLevel))
                .ThenBy(r => r.CourseName)
                .ToList();
        }

        /// <summary>
        /// Bir dersteki tüm öğrencilerin devamsızlık durumlarını hesaplar
        /// </summary>
        public async Task<List<StudentAbsenceLimitDto>> GetCourseAbsenceLimitsAsync(int courseId)
        {
            // Derse kayıtlı öğrenciler
            var studentIds = await _context.StudentCourses
                .Where(sc => sc.CourseId == courseId && sc.IsActive)
                .Select(sc => sc.StudentId)
                .ToListAsync();

            var results = new List<StudentAbsenceLimitDto>();

            foreach (var studentId in studentIds)
            {
                var limit = await GetStudentAbsenceLimitAsync(studentId, courseId);
                results.Add(limit);
            }

            // Risk seviyesine göre sırala (en riskli önce)
            return results
                .OrderByDescending(r => GetRiskPriority(r.OverallRiskLevel))
                .ThenBy(r => r.StudentName)
                .ToList();
        }

        /// <summary>
        /// Risk altındaki öğrencileri bulur (Warning, Critical, Exceeded)
        /// </summary>
        public async Task<List<StudentAbsenceLimitDto>> GetAtRiskStudentsAsync(int? departmentId = null)
        {
            // Bölüme göre filtrele
            var query = _context.StudentCourses
                .Include(sc => sc.Course)
                .Include(sc => sc.Student)
                .Where(sc => sc.IsActive);

            if (departmentId.HasValue)
            {
                query = query.Where(sc => sc.Student.DepartmentId == departmentId.Value);
            }

            var enrollments = await query.ToListAsync();

            var allLimits = new List<StudentAbsenceLimitDto>();

            // Her kayıt için devamsızlık hesapla
            foreach (var enrollment in enrollments)
            {
                var limit = await GetStudentAbsenceLimitAsync(enrollment.StudentId, enrollment.CourseId);
                allLimits.Add(limit);
            }

            // Sadece risk altındaki öğrencileri döndür
            return allLimits
                .Where(l => l.IsAtRisk)
                .OrderByDescending(r => GetRiskPriority(r.OverallRiskLevel))
                .ThenBy(r => r.StudentName)
                .ThenBy(r => r.CourseName)
                .ToList();
        }

        #region Private Helper Methods

        /// <summary>
        /// Devamsızlık sayısına göre risk seviyesi hesaplar
        /// </summary>
        private string CalculateRiskLevel(int absences, int? absenceLimit)
        {
            if (!absenceLimit.HasValue)
                return AbsenceRiskLevel.Safe; // Limit yoksa risk yok

            var remaining = absenceLimit.Value - absences;

            if (absences > absenceLimit.Value)
                return AbsenceRiskLevel.Exceeded; // Limit aşıldı

            if (absences == absenceLimit.Value)
                return AbsenceRiskLevel.Critical; // Limitte

            if (remaining <= 2)
                return AbsenceRiskLevel.Warning; // 1-2 hak kaldı

            return AbsenceRiskLevel.Safe; // Güvenli
        }

        /// <summary>
        /// İki risk seviyesinden daha yükseğini döndürür
        /// </summary>
        private string GetHighestRisk(string risk1, string risk2)
        {
            var priority1 = GetRiskPriority(risk1);
            var priority2 = GetRiskPriority(risk2);

            return priority1 >= priority2 ? risk1 : risk2;
        }

        /// <summary>
        /// Risk seviyesinin öncelik değerini döndürür (yüksek değer = daha riskli)
        /// </summary>
        private int GetRiskPriority(string riskLevel)
        {
            return riskLevel switch
            {
                AbsenceRiskLevel.Exceeded => 3,
                AbsenceRiskLevel.Critical => 2,
                AbsenceRiskLevel.Warning => 1,
                AbsenceRiskLevel.Safe => 0,
                _ => 0
            };
        }

        #endregion
    }
}