using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IDeviceChangeRequestService
    {
        Task<DeviceChangeRequestListDto> GetRequestsAsync(
            string? status,
            string role,
            int? departmentId,
            int? facultyId,
            int page,
            int pageSize);

        Task<DeviceChangeRequestDto?> GetRequestByIdAsync(
            int requestId,
            string role,
            int? departmentId,
            int? facultyId);

        Task<(bool success, string? errorMessage, int statusCode)> ApproveRequestAsync(
            int requestId,
            int adminId,
            string role,
            int? departmentId,
            int? facultyId,
            string? adminNotes,
            string? ipAddress,
            string? userAgent);

        Task<(bool success, string? errorMessage, int statusCode)> RejectRequestAsync(
            int requestId,
            int adminId,
            string role,
            int? departmentId,
            int? facultyId,
            string reason,
            string? adminNotes,
            string? ipAddress,
            string? userAgent);
    }
}
