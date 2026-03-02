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

        /// <summary>
        /// Yaklaşan oturumları getirir (öğretmen için)
        /// Sadece 30 dakika içinde başlayacak veya şu an devam eden oturumları döndürür
        /// </summary>
        Task<List<UpcomingSessionDto>> GetUpcomingSessionsAsync(int teacherId);

        /// <summary>
        /// SessionTemplate ID ile yoklama başlatır (sadeleştirilmiş)
        /// </summary>
        Task<AttendanceSessionDto> StartAttendanceFromTemplateAsync(int sessionTemplateId, int teacherId, int durationMinutes);

        /// <summary>
        /// QR kodunu yeniler ve sadece yeni QR verilerini döndürür (basitleştirilmiş)
        /// </summary>
        Task<RefreshQrResultDto> RefreshQrCodeSimpleAsync(int sessionId, int teacherId);

        /// <summary>
        /// Aktif oturumun canlı verilerini getirir (polling için)
        /// </summary>
        Task<LiveSessionDto> GetSessionLiveAsync(int sessionId, int teacherId);

        /// <summary>
        /// Öğretmen yoklamayı doğrular: onaylanan öğrencileri korur, diğerlerini siler
        /// </summary>
        Task<FinalizeAttendanceResultDto> FinalizeAttendanceAsync(int sessionId, int teacherId, FinalizeAttendanceDto dto);

        /// <summary>
        /// Admin yoklama durumlarını toplu günceller.
        /// Sadece aktif dönemdeki oturumlarda değişiklik yapılabilir.
        /// İlişkili Excuse kayıtları otomatik güncellenir.
        /// </summary>
        Task<AdminAttendanceUpdateResultDto> AdminBulkUpdateAttendanceAsync(AdminBulkUpdateAttendanceDto dto, int adminId);
    }
}