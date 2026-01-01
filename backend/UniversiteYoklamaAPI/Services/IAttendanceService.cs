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
        
        // ✅ Task 9: CalculateDistance removed - now using ILocationService

        /// <summary>
        /// ✅ Task 4: QR kodunu yeniler (session aktif ise)
        /// </summary>
        Task<AttendanceSessionDto> RefreshQRCodeAsync(int sessionId, int teacherId);
    }
}