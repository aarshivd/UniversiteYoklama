using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Helpers;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class AbsenceLimitService : IAbsenceLimitService
    {
        private readonly ApplicationDbContext _context;

        public AbsenceLimitService(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<StudentAbsenceLimitDto> GetStudentAbsenceLimitAsync(
            int studentId, int courseId, int? semesterId = null)
        {
            var student = await _context.Users.FindAsync(studentId);
            if (student == null)
                throw new Exception("Ã–ÄŸrenci bulunamadÄ±");

            var course = await _context.Courses
                .Include(c => c.AttendanceSessions)
                    .ThenInclude(s => s.AttendanceRecords)
                .FirstOrDefaultAsync(c => c.Id == courseId);

            if (course == null)
                throw new Exception("Ders bulunamadÄ±");

            var allSessions = course.AttendanceSessions.ToList();

            if (semesterId.HasValue)
            {
                allSessions = allSessions.Where(s => s.SemesterId == semesterId.Value).ToList();
            }
            else
            {
                var currentSemester = await _context.Semesters
                    .FirstOrDefaultAsync(s => s.IsCurrent && s.IsActive);
                if (currentSemester != null)
                {
                    allSessions = allSessions.Where(s => s.SemesterId == currentSemester.Id).ToList();
                }
            }

            var nonExamSessions = allSessions.Where(s => !s.ExamSessionId.HasValue).ToList();

            var theoreticalSessions = nonExamSessions
                .Where(s => s.SessionType == "Theoretical")
                .ToList();

            var practicalSessions = nonExamSessions
                .Where(s => s.SessionType == "Practical")
                .ToList();

            var theoreticalAttended = theoreticalSessions
                .SelectMany(s => s.AttendanceRecords)
                .Where(ar => ar.StudentId == studentId)
                .Count(ar => ar.IsExcused || (ar.IsLocationValid && ar.Status.IsValidAttendance()));

            var theoreticalAbsences = theoreticalSessions.Count - theoreticalAttended;

            var theoreticalEffectiveLimit = GetEffectiveLimit(
                course.TheoreticalAbsenceLimit,
                course.TheoreticalAbsenceLimitPercentage,
                theoreticalSessions.Count);

            var theoreticalRemaining = theoreticalEffectiveLimit.HasValue
                ? theoreticalEffectiveLimit.Value - theoreticalAbsences
                : (int?)null;

            var practicalAttended = practicalSessions
                .SelectMany(s => s.AttendanceRecords)
                .Where(ar => ar.StudentId == studentId)
                .Count(ar => ar.IsExcused || (ar.IsLocationValid && ar.Status.IsValidAttendance()));

            var practicalAbsences = practicalSessions.Count - practicalAttended;

            var practicalEffectiveLimit = GetEffectiveLimit(
                course.PracticalAbsenceLimit,
                course.PracticalAbsenceLimitPercentage,
                practicalSessions.Count);

            var practicalRemaining = practicalEffectiveLimit.HasValue
                ? practicalEffectiveLimit.Value - practicalAbsences
                : (int?)null;

            var theoreticalRisk = CalculateRiskLevel(theoreticalAbsences, theoreticalEffectiveLimit);
            var practicalRisk = CalculateRiskLevel(practicalAbsences, practicalEffectiveLimit);

            var overallRisk = GetHighestRisk(theoreticalRisk, practicalRisk);

            var enrollment = await _context.StudentCourses
                .FirstOrDefaultAsync(sc => sc.StudentId == studentId
                                            && sc.CourseId == courseId
                                            && sc.IsActive);

            if (enrollment != null
                && overallRisk == AbsenceRiskLevel.Exceeded
                && !enrollment.IsFailedByAbsence)
            {
                enrollment.IsFailedByAbsence = true;
                enrollment.FailedByAbsenceAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                enrollment.FailedTheoreticalAbsences = theoreticalAbsences;
                enrollment.FailedPracticalAbsences = practicalAbsences;
                await _context.SaveChangesAsync();
            }

            return new StudentAbsenceLimitDto
            {
                StudentId = studentId,
                StudentNumber = student.StudentNumber ?? "",
                StudentName = $"{student.FirstName} {student.LastName}",

                CourseId = courseId,
                CourseCode = course.CourseCode,
                CourseName = course.CourseName,
                CourseType = course.CourseType,

                TheoreticalAbsenceLimit = course.TheoreticalAbsenceLimit,
                TheoreticalTotalSessions = theoreticalSessions.Count,
                TheoreticalAttendedSessions = theoreticalAttended,
                TheoreticalAbsences = theoreticalAbsences,
                TheoreticalRemainingAbsences = theoreticalRemaining,
                TheoreticalRiskLevel = theoreticalRisk,

                PracticalAbsenceLimit = course.PracticalAbsenceLimit,
                PracticalTotalSessions = practicalSessions.Count,
                PracticalAttendedSessions = practicalAttended,
                PracticalAbsences = practicalAbsences,
                PracticalRemainingAbsences = practicalRemaining,
                PracticalRiskLevel = practicalRisk,

                OverallRiskLevel = overallRisk,
                IsAtRisk = overallRisk != AbsenceRiskLevel.Safe,

                IsFailedByAbsence = enrollment?.IsFailedByAbsence ?? false,
                FailedByAbsenceAt = enrollment?.FailedByAbsenceAt
            };
        }

        public async Task<List<StudentAbsenceLimitDto>> GetStudentAllAbsenceLimitsAsync(
            int studentId, int? semesterId = null)
        {
            var enrollments = await _context.StudentCourses
                .Where(sc => sc.StudentId == studentId && sc.IsActive && sc.Course != null && sc.Course.IsActive &&
                            (semesterId.HasValue ? sc.Course.SemesterId == semesterId.Value : sc.Course.Semester!.IsCurrent))
                .Select(sc => sc.CourseId)
                .ToListAsync();

            var results = new List<StudentAbsenceLimitDto>();

            foreach (var courseId in enrollments)
            {
                var limit = await GetStudentAbsenceLimitAsync(studentId, courseId, semesterId);
                results.Add(limit);
            }

            return results
                .OrderByDescending(r => GetRiskPriority(r.OverallRiskLevel))
                .ThenBy(r => r.CourseName)
                .ToList();
        }

        public async Task<List<StudentAbsenceLimitDto>> GetCourseAbsenceLimitsAsync(
            int courseId, int? semesterId = null)
        {
            var studentIds = await _context.StudentCourses
                .Where(sc => sc.CourseId == courseId && sc.IsActive)
                .Select(sc => sc.StudentId)
                .ToListAsync();

            var results = new List<StudentAbsenceLimitDto>();

            foreach (var studentId in studentIds)
            {
                var limit = await GetStudentAbsenceLimitAsync(studentId, courseId, semesterId);
                results.Add(limit);
            }

            return results
                .OrderByDescending(r => GetRiskPriority(r.OverallRiskLevel))
                .ThenBy(r => r.StudentName)
                .ToList();
        }

        public async Task<List<StudentAbsenceLimitDto>> GetAtRiskStudentsAsync(
            int? departmentId = null, int? semesterId = null)
        {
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

            foreach (var enrollment in enrollments)
            {
                var limit = await GetStudentAbsenceLimitAsync(
                    enrollment.StudentId, enrollment.CourseId, semesterId);
                allLimits.Add(limit);
            }

            return allLimits
                .Where(l => l.IsAtRisk)
                .OrderByDescending(r => GetRiskPriority(r.OverallRiskLevel))
                .ThenBy(r => r.StudentName)
                .ThenBy(r => r.CourseName)
                .ToList();
        }

        public async Task<bool> ResetFailedByAbsenceAsync(int studentId, int courseId)
        {
            var enrollment = await _context.StudentCourses
                .FirstOrDefaultAsync(sc => sc.StudentId == studentId
                                            && sc.CourseId == courseId
                                            && sc.IsActive);

            if (enrollment == null || !enrollment.IsFailedByAbsence)
                return false;

            enrollment.IsFailedByAbsence = false;
            enrollment.FailedByAbsenceAt = null;
            enrollment.FailedTheoreticalAbsences = null;
            enrollment.FailedPracticalAbsences = null;
            await _context.SaveChangesAsync();
            return true;
        }

        #region Private Helper Methods

        private static int? GetEffectiveLimit(int? countLimit, int? percentageLimit, int totalSessions)
        {
            if (countLimit.HasValue)
                return countLimit.Value;

            if (percentageLimit.HasValue && totalSessions > 0)
                return (int)Math.Ceiling(totalSessions * percentageLimit.Value / 100.0);

            return null;
        }

        private string CalculateRiskLevel(int absences, int? absenceLimit)
        {
            if (!absenceLimit.HasValue)
                return AbsenceRiskLevel.Safe;

            var remaining = absenceLimit.Value - absences;

            if (absences > absenceLimit.Value)
                return AbsenceRiskLevel.Exceeded;

            if (absences == absenceLimit.Value)
                return AbsenceRiskLevel.Critical;

            if (remaining <= 1)
                return AbsenceRiskLevel.Warning;

            return AbsenceRiskLevel.Safe;
        }

        private string GetHighestRisk(string risk1, string risk2)
        {
            var priority1 = GetRiskPriority(risk1);
            var priority2 = GetRiskPriority(risk2);

            return priority1 >= priority2 ? risk1 : risk2;
        }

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
