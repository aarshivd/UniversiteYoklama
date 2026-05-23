using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;

namespace UniversiteYoklamaAPI.Services
{
    public interface IReportAuthorizationService
    {
        Task<bool> CanAccessStudentReportAsync(
            int currentUserId, string role, int? currentUserDepartmentId, int? currentUserFacultyId, int targetStudentId);

        Task<bool> CanAccessTeacherReportAsync(
            int currentUserId, string role, int? currentUserDepartmentId, int? currentUserFacultyId, int targetTeacherId);

        Task<bool> CanAccessCourseReportAsync(
            int currentUserId, string role, int? currentUserDepartmentId, int? currentUserFacultyId, int courseId);

        Task<bool> CanAccessSessionReportAsync(
            int currentUserId, string role, int? currentUserDepartmentId, int? currentUserFacultyId, int sessionId);
    }

    public class ReportAuthorizationService : IReportAuthorizationService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<ReportAuthorizationService> _logger;

        public ReportAuthorizationService(
            ApplicationDbContext context,
            ILogger<ReportAuthorizationService> logger)
        {
            _context = context;
            _logger = logger;
        }

        public async Task<bool> CanAccessStudentReportAsync(
            int currentUserId, string role, int? currentUserDepartmentId, int? currentUserFacultyId, int targetStudentId)
        {
            if (role == "AlfaAdmin") return true;

            if (role == "Student")
            {
                var allowed = currentUserId == targetStudentId;
                if (!allowed) LogDenied("Student", currentUserId, targetStudentId, "self-only");
                return allowed;
            }

            var target = await _context.Users
                .AsNoTracking()
                .Where(u => u.Id == targetStudentId && u.UserType == "Student")
                .Select(u => new { u.DepartmentId, u.FacultyId })
                .FirstOrDefaultAsync();

            if (target == null)
            {
                LogDenied(role, currentUserId, targetStudentId, "target-student-not-found");
                return false;
            }

            if (role == "Admin")
            {
                var allowed = currentUserDepartmentId.HasValue && target.DepartmentId == currentUserDepartmentId.Value;
                if (!allowed) LogDenied(role, currentUserId, targetStudentId, "department-mismatch");
                return allowed;
            }

            if (role == "SuperAdmin")
            {
                var allowed = currentUserFacultyId.HasValue && target.FacultyId == currentUserFacultyId.Value;
                if (!allowed) LogDenied(role, currentUserId, targetStudentId, "faculty-mismatch");
                return allowed;
            }

            if (role == "Teacher")
            {
                var allowed = await _context.StudentCourses
                    .AsNoTracking()
                    .AnyAsync(sc => sc.StudentId == targetStudentId
                                 && sc.IsActive
                                 && sc.Course != null
                                 && sc.Course.TeacherId == currentUserId);
                if (!allowed) LogDenied(role, currentUserId, targetStudentId, "not-enrolled-in-teacher-course");
                return allowed;
            }

            LogDenied(role, currentUserId, targetStudentId, "unknown-role");
            return false;
        }

        public async Task<bool> CanAccessTeacherReportAsync(
            int currentUserId, string role, int? currentUserDepartmentId, int? currentUserFacultyId, int targetTeacherId)
        {
            if (role == "AlfaAdmin") return true;

            if (role == "Teacher")
            {
                var allowed = currentUserId == targetTeacherId;
                if (!allowed) LogDenied(role, currentUserId, targetTeacherId, "teacher-self-only");
                return allowed;
            }

            var target = await _context.Users
                .AsNoTracking()
                .Where(u => u.Id == targetTeacherId && u.UserType == "Teacher")
                .Select(u => new { u.DepartmentId, u.FacultyId })
                .FirstOrDefaultAsync();

            if (target == null)
            {
                LogDenied(role, currentUserId, targetTeacherId, "target-teacher-not-found");
                return false;
            }

            if (role == "Admin")
            {
                var allowed = currentUserDepartmentId.HasValue && target.DepartmentId == currentUserDepartmentId.Value;
                if (!allowed) LogDenied(role, currentUserId, targetTeacherId, "department-mismatch");
                return allowed;
            }

            if (role == "SuperAdmin")
            {
                var allowed = currentUserFacultyId.HasValue && target.FacultyId == currentUserFacultyId.Value;
                if (!allowed) LogDenied(role, currentUserId, targetTeacherId, "faculty-mismatch");
                return allowed;
            }

            if (role == "Student")
            {
                var allowed = await _context.StudentCourses
                    .AsNoTracking()
                    .AnyAsync(sc => sc.StudentId == currentUserId
                                 && sc.IsActive
                                 && sc.Course != null
                                 && sc.Course.TeacherId == targetTeacherId);
                if (!allowed) LogDenied(role, currentUserId, targetTeacherId, "student-not-in-teacher-course");
                return allowed;
            }

            LogDenied(role, currentUserId, targetTeacherId, "unknown-role");
            return false;
        }

        public async Task<bool> CanAccessCourseReportAsync(
            int currentUserId, string role, int? currentUserDepartmentId, int? currentUserFacultyId, int courseId)
        {
            if (role == "AlfaAdmin") return true;

            var course = await _context.Courses
                .AsNoTracking()
                .Where(c => c.Id == courseId)
                .Select(c => new
                {
                    c.TeacherId,
                    c.DepartmentId,
                    DepartmentFacultyId = c.Department != null ? c.Department.FacultyId : (int?)null
                })
                .FirstOrDefaultAsync();

            if (course == null)
            {
                LogDenied(role, currentUserId, courseId, "course-not-found");
                return false;
            }

            if (role == "Teacher")
            {
                var allowed = course.TeacherId == currentUserId;
                if (!allowed) LogDenied(role, currentUserId, courseId, "not-course-teacher");
                return allowed;
            }

            if (role == "Admin")
            {
                var allowed = currentUserDepartmentId.HasValue && course.DepartmentId == currentUserDepartmentId.Value;
                if (!allowed) LogDenied(role, currentUserId, courseId, "department-mismatch");
                return allowed;
            }

            if (role == "SuperAdmin")
            {
                var allowed = currentUserFacultyId.HasValue && course.DepartmentFacultyId == currentUserFacultyId.Value;
                if (!allowed) LogDenied(role, currentUserId, courseId, "faculty-mismatch");
                return allowed;
            }

            if (role == "Student")
            {
                var allowed = await _context.StudentCourses
                    .AsNoTracking()
                    .AnyAsync(sc => sc.StudentId == currentUserId && sc.CourseId == courseId && sc.IsActive);
                if (!allowed) LogDenied(role, currentUserId, courseId, "student-not-enrolled");
                return allowed;
            }

            LogDenied(role, currentUserId, courseId, "unknown-role");
            return false;
        }

        public async Task<bool> CanAccessSessionReportAsync(
            int currentUserId, string role, int? currentUserDepartmentId, int? currentUserFacultyId, int sessionId)
        {
            if (role == "AlfaAdmin") return true;

            var session = await _context.AttendanceSessions
                .AsNoTracking()
                .Where(s => s.Id == sessionId)
                .Select(s => new { s.CourseId })
                .FirstOrDefaultAsync();

            if (session == null)
            {
                LogDenied(role, currentUserId, sessionId, "session-not-found");
                return false;
            }

            return await CanAccessCourseReportAsync(
                currentUserId, role, currentUserDepartmentId, currentUserFacultyId, session.CourseId);
        }

        private void LogDenied(string role, int currentUserId, int targetId, string reason)
        {
            _logger.LogWarning(
                "Report access DENIED: Role={Role} UserId={UserId} TargetId={TargetId} Reason={Reason}",
                role, currentUserId, targetId, reason);
        }
    }
}
