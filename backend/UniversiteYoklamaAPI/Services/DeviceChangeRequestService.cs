using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class DeviceChangeRequestService : IDeviceChangeRequestService
    {
        private readonly IDeviceService _deviceService;
        private readonly ILogger<DeviceChangeRequestService> _logger;

        public DeviceChangeRequestService(IDeviceService deviceService, ILogger<DeviceChangeRequestService> logger)
        {
            _deviceService = deviceService;
            _logger = logger;
        }

        public async Task<DeviceChangeRequestListDto> GetRequestsAsync(
            string? status,
            string role,
            int? departmentId,
            int? facultyId,
            int page,
            int pageSize)
        {
            string? statusFilter = null;
            if (!string.IsNullOrWhiteSpace(status))
            {
                var normalized = char.ToUpperInvariant(status.Trim()[0]) +
                                 status.Trim()[1..].ToLowerInvariant();
                statusFilter = normalized;
            }

            int? scopeDepartmentId = null;
            int? scopeFacultyId = null;

            if (role == UserRoles.AlfaAdmin)
            {
            }
            else if (role == UserRoles.SuperAdmin && facultyId.HasValue)
            {
                scopeFacultyId = facultyId.Value;
            }
            else if ((role == UserRoles.Admin || role == UserRoles.SuperAdmin) && departmentId.HasValue)
            {
                scopeDepartmentId = departmentId.Value;
            }
            else
            {
                return new DeviceChangeRequestListDto();
            }

            return await _deviceService.GetRequestsAsync(statusFilter, scopeDepartmentId, scopeFacultyId, page, pageSize);
        }

        public async Task<DeviceChangeRequestDto?> GetRequestByIdAsync(
            int requestId,
            string role,
            int? departmentId,
            int? facultyId)
        {
            var request = await _deviceService.GetChangeRequestByIdAsync(requestId);
            if (request == null) return null;
            if (!CanAccessRequest(request, role, departmentId, facultyId)) return null;
            return request;
        }

        public async Task<(bool success, string? errorMessage, int statusCode)> ApproveRequestAsync(
            int requestId,
            int adminId,
            string role,
            int? departmentId,
            int? facultyId,
            string? adminNotes,
            string? ipAddress,
            string? userAgent)
        {
            var request = await _deviceService.GetChangeRequestByIdAsync(requestId);

            if (request == null)
                return (false, "Talep bulunamadı.", 404);

            if (!CanAccessRequest(request, role, departmentId, facultyId))
                return (false, "Bu talebi onaylama yetkiniz yok.", 403);

            if (request.Status != "Pending")
                return (false, $"Bu talep zaten işlenmiş. Mevcut durum: {request.Status}", 400);

            var result = await _deviceService.ApproveChangeRequestAsync(requestId, adminId, adminNotes, ipAddress, userAgent);

            if (result)
            {
                _logger.LogInformation("Device change request {RequestId} approved by admin {AdminId}", requestId, adminId);
                return (true, null, 200);
            }

            return (false, "Talep onaylanırken bir hata oluştu.", 400);
        }

        public async Task<(bool success, string? errorMessage, int statusCode)> RejectRequestAsync(
            int requestId,
            int adminId,
            string role,
            int? departmentId,
            int? facultyId,
            string reason,
            string? adminNotes,
            string? ipAddress,
            string? userAgent)
        {
            var request = await _deviceService.GetChangeRequestByIdAsync(requestId);

            if (request == null)
                return (false, "Talep bulunamadı.", 404);

            if (!CanAccessRequest(request, role, departmentId, facultyId))
                return (false, "Bu talebi reddetme yetkiniz yok.", 403);

            if (request.Status != "Pending")
                return (false, $"Bu talep zaten işlenmiş. Mevcut durum: {request.Status}", 400);

            var result = await _deviceService.RejectChangeRequestAsync(requestId, adminId, reason, adminNotes, ipAddress, userAgent);

            if (result)
            {
                _logger.LogInformation(
                    "Device change request {RequestId} rejected by admin {AdminId}. Reason: {Reason}",
                    requestId, adminId, reason);
                return (true, null, 200);
            }

            return (false, "Talep reddedilirken bir hata oluştu.", 400);
        }

        private static bool CanAccessRequest(DeviceChangeRequestDto request, string role, int? departmentId, int? facultyId)
        {
            if (role == UserRoles.AlfaAdmin) return true;
            if (role == UserRoles.SuperAdmin && facultyId.HasValue)
                return request.StudentFacultyId == facultyId.Value;
            if (role == UserRoles.Admin && departmentId.HasValue)
                return request.StudentDepartmentId == departmentId.Value;
            return false;
        }
    }
}
