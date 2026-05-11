using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IExamSessionService
    {
        Task<List<ExamSessionDto>> GetExamSessionsAsync(int semesterId, string? examType, int? departmentId);

        Task<List<ExamSessionDto>> GetExamSessionsForStudentAsync(int studentId, int semesterId, string? examType);

        Task<ExamSessionDto?> GetExamSessionByIdAsync(int id);

        Task<ExamSessionDto> CreateExamSessionAsync(CreateExamSessionDto dto, int createdBy);

        Task<ExamSessionDto> UpdateExamSessionAsync(int id, UpdateExamSessionDto dto);

        Task DeleteExamSessionAsync(int id);

        Task<ConflictCheckResult> CheckExamConflictAsync(int? teacherId, int classroomId, DateTime startDateTime, DateTime endDateTime, int? excludeId);

        Task AutoCreateExamsForSemesterAsync(int semesterId, int createdBy);

        Task<List<CourseExamStatusDto>> GetCourseExamStatusesAsync(int semesterId, int? departmentId);

        Task<ExamBatchValidationResultDto> ValidateExamBatchAsync(ExamBatchValidationRequestDto request, int? departmentId);

        Task<ExamBatchApplyResultDto> ApplyExamBatchAsync(ExamBatchValidationRequestDto request, int createdBy, int? departmentId);
    }
}
