using Microsoft.AspNetCore.Http;
using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IAttendanceService
    {
        Task<AttendanceSessionDto> StartAttendanceSessionAsync(int courseId, int teacherId, int classroomId, int validityDurationMinutes);
        Task<AttendanceRecordDto> SubmitAttendanceAsync(SubmitAttendanceDto submitDto, int studentId, HttpContext? httpContext = null);
        Task<List<AttendanceSessionDto>> GetTeacherActiveSessionsAsync(int teacherId);
        Task<List<StudentAttendanceDto>> GetStudentAttendanceHistoryAsync(int studentId, int courseId);
        Task<List<AttendanceSessionDto>> GetTeacherCoursesWithStatusAsync(int teacherId, int? semesterId = null);
        Task<bool> EndAttendanceSessionAsync(int sessionId, int teacherId);
        Task<List<AttendanceRecordDto>> GetStudentUnexcusedAttendanceRecordsAsync(int studentId);
        string GenerateAttendanceCode();
        

        Task<AttendanceSessionDto> RefreshQRCodeAsync(int sessionId, int teacherId);

        Task<List<UpcomingSessionDto>> GetUpcomingSessionsAsync(int userId, string userRole, int? semesterId = null);

        Task<AttendanceSessionDto> StartAttendanceFromTemplateAsync(int sessionTemplateId, int teacherId, int durationMinutes);

        Task<AttendanceSessionDto> StartExamAttendanceSessionAsync(int examSessionId, int teacherId, int validityDurationMinutes);

        Task<RefreshQrResultDto> RefreshQrCodeSimpleAsync(int sessionId, int teacherId);

        Task SetAutoRefreshAsync(int sessionId, int teacherId, bool enabled);

        Task<LiveSessionDto> GetSessionLiveAsync(int sessionId, int teacherId);

        Task<FinalizeAttendanceResultDto> FinalizeAttendanceAsync(int sessionId, int teacherId, FinalizeAttendanceDto dto);

        Task<AdminAttendanceUpdateResultDto> AdminBulkUpdateAttendanceAsync(AdminBulkUpdateAttendanceDto dto, int adminId);

        Task<BlockAttendanceSessionDto> StartBlockAttendanceAsync(int teacherId, List<int> sessionTemplateIds, int durationMinutes);

        Task<List<BlockMemberDto>> GetBlockMembersAsync(int sessionId);

        Task AutoFinalizeBlockAsync(int ownerSessionId);
    }
}
