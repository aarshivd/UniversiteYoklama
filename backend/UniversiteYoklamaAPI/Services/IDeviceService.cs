using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public interface IDeviceService
    {
        
        string HashFingerprint(string fingerprint);
        
        bool VerifyDeviceHash(string fingerprint, string storedHash);

        
        Task<StudentDevice?> GetActiveDeviceAsync(int userId, DevicePlatform? platform = null);

        Task<StudentDevice?> GetActiveDeviceByDPoPThumbprintAsync(string dpopKeyThumbprint);

        Task<List<StudentDevice>> GetUserDevicesAsync(int userId);

        Task<StudentDevice> RegisterDeviceAsync(
            int userId, string fingerprint, string? deviceName,
            string? userAgent, string? ipAddress, string? dpopKeyThumbprint = null,
            bool? isHardwareBacked = null, string? securityLevel = null,
            DevicePlatform platform = DevicePlatform.Web,
            string? deviceModel = null, string? osVersion = null, string? brand = null);
        
        Task UpdateLastUsedAsync(int deviceId);

        
        Task<DeviceChangeRequest> CreateChangeRequestAsync(int userId, string? newFingerprint, string? newDeviceName, string reason, string? ipAddress, string? userAgent, List<int>? fileIds = null);
        
        Task<DeviceChangeRequest?> GetPendingChangeRequestAsync(int userId);

        Task<List<DeviceChangeRequestDto>> GetUserRequestHistoryAsync(int userId, int page = 1, int pageSize = 10);
        
        Task<bool> ApproveChangeRequestAsync(int requestId, int adminId, string? adminNotes, string? ipAddress = null, string? userAgent = null);

        Task<bool> RejectChangeRequestAsync(int requestId, int adminId, string reason, string? adminNotes = null, string? ipAddress = null, string? userAgent = null);
        
        Task<bool> CancelChangeRequestAsync(int requestId, int userId);
        
        Task<int> ExpireOldRequestsAsync();

        
        Task<DeviceChangeRequestListDto> GetPendingRequestsByDepartmentAsync(int departmentId, int page, int pageSize);
        
        Task<DeviceChangeRequestListDto> GetPendingRequestsByFacultyAsync(int facultyId, int page, int pageSize);
        
        Task<DeviceChangeRequestListDto> GetAllPendingRequestsAsync(int page, int pageSize);

        Task<DeviceChangeRequestListDto> GetRequestsAsync(
            string? status,
            int? departmentId,
            int? facultyId,
            int page,
            int pageSize);
        
        Task<DeviceChangeRequestDto?> GetChangeRequestByIdAsync(int requestId);

        Task<StudentDeviceListDto?> GetStudentDevicesForAdminAsync(int studentId, int adminId);

        Task<StudentDeviceListDto> GetStudentDevicesAsync(int studentId);

        Task<bool> CanAdminAccessStudentAsync(int studentId, string role, int? departmentId, int? facultyId);

        Task<bool> DeactivateDeviceAsync(int deviceId, int adminId, string reason);

        Task<bool> DeactivateDeviceByAdminAsync(int deviceId, int studentId, int adminId, string reason, string? ipAddress = null, string? userAgent = null, string source = "student_device");

        Task<int> DeactivateByDPoPThumbprintAsync(int userId, string dpopThumbprint, string reason);

        Task<int> ResetAllDevicesAsync(int studentId, int adminId, string? reason, string? ipAddress = null, string? userAgent = null);

        Task<int> PurgeOldInactiveDevicesAsync(int monthsOld = 6);

        
        Task IncrementTokenVersionAsync(int userId);
        
        Task<bool> ValidateTokenVersionAsync(int userId, int tokenVersion);


        Task<Semester?> GetCurrentSemesterAsync();

        Task<int> GetSemesterSelfServiceCountAsync(int userId);

        Task<int> GetSemesterChangeRequestCountAsync(int userId);


        Task<DeviceStatsDto> GetDeviceStatsAsync(int? departmentId = null, int? facultyId = null);

        Task<DeviceStatsDto> GetSystemWideDeviceStatsAsync();

        Task<DeviceStatsDto> GetFacultyDeviceStatsAsync(int facultyId);

        Task<DeviceStatsDto> GetDepartmentDeviceStatsAsync(int departmentId);

        Task<List<DepartmentDeviceStatsDto>> GetDepartmentStatsAsync(int? facultyId = null);

        Task<List<DepartmentDeviceStatsDto>> GetAllDepartmentDeviceStatsAsync();

        Task<List<DepartmentDeviceStatsDto>> GetFacultyDepartmentDeviceStatsAsync(int facultyId);

        
        Task LogAuditAsync(string action, int? userId, string? details, string? ipAddress, string? userAgent, string? endpoint, bool isSuccess, string? errorMessage = null, string? deviceHash = null, string? errorCode = null);
        
        Task<List<DeviceAuditLogDto>> GetAuditLogsAsync(AuditLogFilterParams filterParams);

        Task<List<DeviceAuditLogDto>> GetDeviceAuditLogsAsync(AuditLogFilterDto filter);


        Task<StudentDeviceOverviewListDto> GetStudentsWithDeviceOverviewAsync(
            string? search, bool? hasDevice, int? departmentId, int? facultyId,
            string role, int page, int pageSize);

        Task<StudentDeviceGroupListDto> GetStudentsWithDeviceGroupsAsync(
            string? search, bool? hasDevice, int? departmentId, int? facultyId,
            string role, int page, int pageSize);
    }
}
