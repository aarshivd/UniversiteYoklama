using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IExamSessionService
    {
        /// <summary>
        /// Dönem ve filtrelere göre sınav oturumlarını listeler
        /// </summary>
        Task<List<ExamSessionDto>> GetExamSessionsAsync(int semesterId, string? examType, int? departmentId);

        /// <summary>
        /// Tek bir sınav oturumunu detaylı getirir
        /// </summary>
        Task<ExamSessionDto?> GetExamSessionByIdAsync(int id);

        /// <summary>
        /// Yeni sınav oturumu oluşturur
        /// </summary>
        Task<ExamSessionDto> CreateExamSessionAsync(CreateExamSessionDto dto, int createdBy);

        /// <summary>
        /// Mevcut sınav oturumunu günceller
        /// </summary>
        Task<ExamSessionDto> UpdateExamSessionAsync(int id, UpdateExamSessionDto dto);

        /// <summary>
        /// Sınav oturumunu siler (soft delete)
        /// </summary>
        Task DeleteExamSessionAsync(int id);

        /// <summary>
        /// Öğretmen ve derslik çakışma kontrolü
        /// </summary>
        Task<ConflictCheckResult> CheckExamConflictAsync(int? teacherId, int classroomId, DateTime startDateTime, DateTime endDateTime, int? excludeId);

        /// <summary>
        /// Dönemdeki tüm dersler için otomatik sınav oturumu placeholder'ları oluşturur
        /// </summary>
        Task AutoCreateExamsForSemesterAsync(int semesterId, int createdBy);

        /// <summary>
        /// Dönemdeki derslerin sınav durumlarını getirir (vize/final/bütünleme planlanmış mı)
        /// </summary>
        Task<List<CourseExamStatusDto>> GetCourseExamStatusesAsync(int semesterId, int? departmentId);

        /// <summary>
        /// Toplu sınav taslağı doğrulama (çakışma kontrolü)
        /// </summary>
        Task<ExamBatchValidationResultDto> ValidateExamBatchAsync(ExamBatchValidationRequestDto request, int? departmentId);

        /// <summary>
        /// Doğrulanmış sınav taslaklarını veritabanına uygular
        /// </summary>
        Task<ExamBatchApplyResultDto> ApplyExamBatchAsync(ExamBatchValidationRequestDto request, int createdBy, int? departmentId);
    }
}
