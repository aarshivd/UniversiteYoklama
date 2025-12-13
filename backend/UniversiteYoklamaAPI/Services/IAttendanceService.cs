using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IAttendanceService
    {
        Task<AttendanceSessionDto> StartAttendanceSessionAsync(int courseId, int teacherId, int classroomId, int validityDurationMinutes);
        Task<AttendanceRecordDto> SubmitAttendanceAsync(SubmitAttendanceDto submitDto, int studentId);
        Task<List<AttendanceSessionDto>> GetTeacherActiveSessionsAsync(int teacherId);
        Task<List<StudentAttendanceDto>> GetStudentAttendanceHistoryAsync(int studentId, int courseId);
        Task<List<AttendanceSessionDto>> GetTeacherCoursesWithStatusAsync(int teacherId);
        Task<bool> EndAttendanceSessionAsync(int sessionId, int teacherId);
        Task<List<AttendanceRecordDto>> GetStudentUnexcusedAttendanceRecordsAsync(int studentId);
        string GenerateAttendanceCode();
        decimal CalculateDistance(decimal lat1, decimal lon1, decimal lat2, decimal lon2);
    }
}
