using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Hubs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class DeviceService : IDeviceService
    {
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly ILogger<DeviceService> _logger;
        private readonly IEmailService _emailService;
        private readonly IPushNotificationService? _pushService;
        private readonly IHubContext<DeviceHub>? _deviceHub;
        private readonly string _deviceHashSalt;

        public DeviceService(
            ApplicationDbContext context,
            IConfiguration configuration,
            ILogger<DeviceService> logger,
            IEmailService emailService,
            IWebHostEnvironment environment,
            IPushNotificationService? pushService = null,
            IHubContext<DeviceHub>? deviceHub = null)
        {
            _context = context;
            _configuration = configuration;
            _logger = logger;
            _emailService = emailService;
            _pushService = pushService;
            _deviceHub = deviceHub;

            _deviceHashSalt = Environment.GetEnvironmentVariable("DEVICE_HASH_SALT") ?? "";

            if (string.IsNullOrEmpty(_deviceHashSalt))
            {
                if (environment.IsDevelopment())
                {
                    _deviceHashSalt = _configuration["DeviceSettings:HashSalt"] ?? "";
                    if (!string.IsNullOrEmpty(_deviceHashSalt))
                    {
                        _logger.LogWarning("âš ï¸  WARNING: Using device hash salt from appsettings.json (Development only)");
                    }
                }
            }

            if (string.IsNullOrEmpty(_deviceHashSalt))
            {
                throw new InvalidOperationException(
                    "Device hash salt not configured. Set DEVICE_HASH_SALT environment variable or configure in appsettings.json (development only)");
            }

            if (_deviceHashSalt.Length < 32)
            {
                throw new InvalidOperationException(
                    "Device hash salt must be at least 32 characters long for security");
            }
        }

        #region Device Hashing & Validation

        public string HashFingerprint(string fingerprint)
        {
            if (string.IsNullOrWhiteSpace(fingerprint))
                throw new ArgumentException("Fingerprint cannot be empty", nameof(fingerprint));

            var dataToHash = $"{_deviceHashSalt}:{fingerprint}";
            using var sha256 = SHA256.Create();
            var hashBytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(dataToHash));
            return Convert.ToBase64String(hashBytes);
        }

        public bool VerifyDeviceHash(string fingerprint, string storedHash)
        {
            if (string.IsNullOrWhiteSpace(fingerprint) || string.IsNullOrWhiteSpace(storedHash))
                return false;

            var computedHash = HashFingerprint(fingerprint);
            return CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(computedHash),
                Encoding.UTF8.GetBytes(storedHash));
        }

        #endregion

        #region Device Registration & Lookup

        public async Task<StudentDevice?> GetActiveDeviceAsync(int userId, DevicePlatform? platform = null)
        {
            var query = _context.StudentDevices
                .Where(d => d.UserId == userId && d.IsActive);

            if (platform.HasValue)
            {
                query = query.Where(d => d.Platform == platform.Value);
            }

            return await query.FirstOrDefaultAsync();
        }

        public async Task<StudentDevice?> GetActiveDeviceByDPoPThumbprintAsync(string dpopKeyThumbprint)
        {
            if (string.IsNullOrEmpty(dpopKeyThumbprint)) return null;
            return await _context.StudentDevices
                .FirstOrDefaultAsync(d => d.IsActive && d.DPoPKeyThumbprint == dpopKeyThumbprint);
        }

        public async Task<List<StudentDevice>> GetUserDevicesAsync(int userId)
        {
            return await _context.StudentDevices
                .Where(d => d.UserId == userId)
                .OrderByDescending(d => d.IsActive)
                .ThenByDescending(d => d.LastUsedAt)
                .ToListAsync();
        }

        public async Task<StudentDevice> RegisterDeviceAsync(
            int userId,
            string fingerprint,
            string? deviceName,
            string? userAgent,
            string? ipAddress,
            string? dpopKeyThumbprint = null,
            bool? isHardwareBacked = null,
            string? securityLevel = null,
            DevicePlatform platform = DevicePlatform.Web,
            string? deviceModel = null,
            string? osVersion = null,
            string? brand = null)
        {
            if (platform == DevicePlatform.Mobile && string.IsNullOrEmpty(dpopKeyThumbprint))
            {
                throw new InvalidOperationException(
                    "DEVICE_REQUIRED: Mobile platform requires DPoP key thumbprint. " +
                    "Client must send DPoP header with bind-device request.");
            }

            var deviceHash = HashFingerprint(fingerprint);

            var existingDevices = await _context.StudentDevices
                .Where(d => d.UserId == userId && d.IsActive && d.Platform == platform)
                .ToListAsync();

            foreach (var device in existingDevices)
            {
                device.IsActive = false;
                device.DeactivatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                device.DeactivationReason = $"Yeni cihaz kaydÄ± yapÄ±ldÄ± ({PlatformDetector.GetDisplayName(platform)})";
            }

            if (!string.IsNullOrEmpty(dpopKeyThumbprint))
            {
                var conflict = await _context.StudentDevices
                    .FirstOrDefaultAsync(d => d.IsActive
                        && d.DPoPKeyThumbprint == dpopKeyThumbprint
                        && d.UserId != userId);
                if (conflict != null)
                {
                    throw new InvalidOperationException(
                        "DEVICE_CONFLICT_CROSS_USER: Bu cihaz baÅŸka bir kullanÄ±cÄ±ya kayÄ±tlÄ±. " +
                        "LÃ¼tfen kendi cihazÄ±nÄ±zdan tekrar deneyin.");
                }
            }

            var newDevice = new StudentDevice
            {
                UserId = userId,
                DeviceHash = deviceHash,
                DPoPKeyThumbprint = dpopKeyThumbprint,
                IsHardwareBacked = isHardwareBacked == true,
                SecurityLevel = securityLevel,
                DeviceName = deviceName,
                UserAgent = userAgent,
                RegisteredFromIp = ipAddress,
                RegisteredAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                LastUsedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                IsActive = true,
                Platform = platform,
                DeviceModel = deviceModel,
                OsVersion = osVersion,
                Brand = brand
            };

            _context.StudentDevices.Add(newDevice);
            await _context.SaveChangesAsync();

            await LogAuditAsync(
                AuditActions.DeviceRegistered,
                userId,
                JsonSerializer.Serialize(new { deviceName, platform = platform.ToString(), hardwareBacked = isHardwareBacked == true, hasUserAgent = !string.IsNullOrEmpty(userAgent) }),
                ipAddress,
                userAgent,
                "/api/auth/login",
                true,
                null,
                deviceHash);

            _logger.LogInformation(
                "Device registered for user {UserId} on platform {Platform} (hardware-backed: {IsHardwareBacked}, level: {SecurityLevel})",
                userId, platform, isHardwareBacked == true, securityLevel ?? "unknown");
            return newDevice;
        }

        public async Task UpdateLastUsedAsync(int deviceId)
        {
            var device = await _context.StudentDevices.FindAsync(deviceId);
            if (device != null)
            {
                device.LastUsedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                await _context.SaveChangesAsync();
            }
        }

        #endregion

        #region Device Change Requests

        public async Task<DeviceChangeRequest> CreateChangeRequestAsync(
            int userId,
            string? newFingerprint,
            string? newDeviceName,
            string reason,
            string? ipAddress,
            string? userAgent,
            List<int>? fileIds = null)
        {
            var newDeviceHash = !string.IsNullOrWhiteSpace(newFingerprint)
                ? HashFingerprint(newFingerprint)
                : null;
            var activeDevice = await GetActiveDeviceAsync(userId);

            if (activeDevice == null)
                throw new InvalidOperationException("Aktif cihaz bulunamadÄ±");

            var existingPending = await GetPendingChangeRequestAsync(userId);
            if (existingPending != null)
                throw new InvalidOperationException("Zaten bekleyen bir cihaz deÄŸiÅŸiklik talebiniz var");

            var maxSemester = _configuration.GetValue<int>("DeviceSettings:MaxChangeRequestsPerSemester", 3);
            var semesterCount = await GetSemesterChangeRequestCountAsync(userId);
            if (semesterCount >= maxSemester)
                throw new InvalidOperationException($"Bu dÃ¶nem cihaz deÄŸiÅŸiklik talep hakkÄ±nÄ±z ({maxSemester}) doldu. Bir sonraki dÃ¶nemi bekleyin.");

            var approvalToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
            var tokenExpiryMinutes = _configuration.GetValue<int>("DeviceSettings:ApprovalTokenExpiryMinutes", 10);

            var request = new DeviceChangeRequest
            {
                UserId = userId,
                OldDeviceHash = activeDevice.DeviceHash,
                NewDeviceHash = newDeviceHash,
                NewDeviceName = newDeviceName,
                Reason = reason,
                RequestedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                Status = DeviceChangeStatus.Pending,
                RequestedFromIp = ipAddress,
                RequestedUserAgent = userAgent,
                ApprovalToken = approvalToken,
                ApprovalTokenExpiry = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddMinutes(tokenExpiryMinutes)
            };

            _context.DeviceChangeRequests.Add(request);
            await _context.SaveChangesAsync();

            if (fileIds != null && fileIds.Count > 0)
            {
                var orphanFiles = await _context.DeviceChangeRequestFiles
                    .Where(f => fileIds.Contains(f.Id) && f.DeviceChangeRequestId == null)
                    .ToListAsync();

                foreach (var file in orphanFiles)
                {
                    file.DeviceChangeRequestId = request.Id;
                }

                if (orphanFiles.Count > 0)
                {
                    await _context.SaveChangesAsync();
                }
            }

            await LogAuditAsync(
                AuditActions.DeviceChangeRequested,
                userId,
                JsonSerializer.Serialize(new { requestId = request.Id, reason, fileCount = fileIds?.Count ?? 0 }),
                ipAddress,
                userAgent,
                "/api/devices/requests",
                true,
                null,
                newDeviceHash);

            var user = await _context.Users.FindAsync(userId);
            if (user != null)
            {
                await SendDeviceChangeRequestEmailAsync(user.Email, user.FirstName, request.Id);
            }

            _logger.LogInformation("Device change request created: {RequestId} for user {UserId}", request.Id, userId);
            return request;
        }

        public async Task<List<DeviceChangeRequestDto>> GetUserRequestHistoryAsync(int userId, int page = 1, int pageSize = 10)
        {
            return await _context.DeviceChangeRequests
                .Include(r => r.User)
                    .ThenInclude(u => u!.Department)
                .Include(r => r.User)
                    .ThenInclude(u => u!.Faculty)
                .Include(r => r.Processor)
                .Where(r => r.UserId == userId)
                .OrderByDescending(r => r.RequestedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(r => new DeviceChangeRequestDto
                {
                    Id = r.Id,
                    UserId = r.UserId,
                    StudentName = r.User != null ? $"{r.User.FirstName} {r.User.LastName}" : null,
                    StudentNumber = r.User != null ? r.User.StudentNumber : null,
                    StudentEmail = r.User != null ? r.User.Email : null,
                    DepartmentId = r.User != null ? r.User.DepartmentId : null,
                    DepartmentName = r.User != null && r.User.Department != null ? r.User.Department.Name : null,
                    FacultyId = r.User != null ? r.User.FacultyId : null,
                    FacultyName = r.User != null && r.User.Faculty != null ? r.User.Faculty.Name : null,
                    StudentDepartmentId = r.User != null ? r.User.DepartmentId : null,
                    StudentFacultyId = r.User != null ? r.User.FacultyId : null,
                    OldDeviceHashSuffix = r.OldDeviceHash != null && r.OldDeviceHash.Length > 8 ? r.OldDeviceHash.Substring(r.OldDeviceHash.Length - 8) : r.OldDeviceHash ?? "",
                    NewDeviceHashSuffix = r.NewDeviceHash != null && r.NewDeviceHash.Length > 8 ? r.NewDeviceHash.Substring(r.NewDeviceHash.Length - 8) : r.NewDeviceHash ?? "",
                    NewDeviceName = r.NewDeviceName,
                    Reason = r.Reason,
                    RequestedAt = r.RequestedAt,
                    Status = r.Status.ToString(),
                    ProcessedAt = r.ProcessedAt,
                    ProcessedByName = r.Processor != null ? $"{r.Processor.FirstName} {r.Processor.LastName}" : null,
                    AdminNotes = r.AdminNotes,
                    RequestedFromIp = r.RequestedFromIp
                })
                .ToListAsync();
        }

        public async Task<DeviceChangeRequest?> GetPendingChangeRequestAsync(int userId)
        {
            return await _context.DeviceChangeRequests
                .FirstOrDefaultAsync(r => r.UserId == userId && r.Status == DeviceChangeStatus.Pending);
        }

        public async Task<bool> ApproveChangeRequestAsync(int requestId, int adminId, string? adminNotes, string? ipAddress = null, string? userAgent = null)
        {
            try
            {
                var request = await _context.DeviceChangeRequests
                    .Include(r => r.User)
                    .FirstOrDefaultAsync(r => r.Id == requestId);

                if (request == null || request.Status != DeviceChangeStatus.Pending)
                    return false;

                var activeCredential = await _context.WebAuthnCredentials
                    .FirstOrDefaultAsync(c => c.UserId == request.UserId && c.IsActive);

                if (activeCredential != null)
                {
                    activeCredential.IsActive = false;
                    _logger.LogInformation(
                        "WebAuthn credential deactivated for user {UserId} via device change approval (Request #{RequestId})",
                        request.UserId, request.Id);
                }

                var oldDevice = await _context.StudentDevices
                    .FirstOrDefaultAsync(d => d.UserId == request.UserId && d.IsActive);

                if (oldDevice != null)
                {
                    oldDevice.IsActive = false;
                    oldDevice.DeactivatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                    oldDevice.DeactivatedBy = adminId;
                    oldDevice.DeactivationReason = $"Cihaz deÄŸiÅŸiklik talebi onaylandÄ± (Talep #{request.Id})";
                }

                request.Status = DeviceChangeStatus.Approved;
                request.ProcessedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                request.ProcessedBy = adminId;
                request.AdminNotes = adminNotes;

                await IncrementTokenVersionAsync(request.UserId);

                await _context.SaveChangesAsync();

                await LogAuditAsync(
                    AuditActions.DeviceChangeApproved,
                    adminId,
                    JsonSerializer.Serialize(new { requestId, studentId = request.UserId, adminNotes }),
                    ipAddress,
                    userAgent,
                    $"/api/admin/devices/requests/{requestId}/approve",
                    true,
                    null,
                    request.NewDeviceHash);

                if (request.User != null)
                {
                    await SendDeviceChangeApprovedEmailAsync(request.User.Email, request.User.FirstName);
                }

                FireAndForgetPush(request.UserId, approved: true, adminNotes);

                FireAndForgetHubBroadcast(request.UserId, DeviceHubEvents.DeviceApproved, new
                {
                    requestId,
                    approvedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    adminNotes,
                });

                _logger.LogInformation("Device change request approved: {RequestId} by admin {AdminId}", requestId, adminId);
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error approving device change request {RequestId}", requestId);
                throw;
            }
        }

        private void FireAndForgetHubBroadcast(int userId, string eventName, object payload)
        {
            if (_deviceHub == null) return;
            _ = Task.Run(async () =>
            {
                try
                {
                    await _deviceHub.Clients.Group(DeviceHub.GroupForUser(userId))
                        .SendAsync(eventName, payload);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex,
                        "DeviceHub broadcast baÅŸarÄ±sÄ±z (event={Event}, userId={UserId})",
                        eventName, userId);
                }
            });
        }

        private void FireAndForgetPush(int userId, bool approved, string? adminNotes)
        {
            if (_pushService == null) return;

            _ = Task.Run(async () =>
            {
                try
                {
                    await _pushService.SendDeviceChangeRequestStatusAsync(userId, approved, adminNotes);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex,
                        "Push notification gÃ¶nderilemedi (device-change {Status}, userId={UserId})",
                        approved ? "approved" : "rejected", userId);
                }
            });
        }

        public async Task<bool> RejectChangeRequestAsync(int requestId, int adminId, string reason, string? adminNotes = null, string? ipAddress = null, string? userAgent = null)
        {
            var request = await _context.DeviceChangeRequests
                .Include(r => r.User)
                .FirstOrDefaultAsync(r => r.Id == requestId);

            if (request == null || request.Status != DeviceChangeStatus.Pending)
                return false;

            request.Status = DeviceChangeStatus.Rejected;
            request.ProcessedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            request.ProcessedBy = adminId;
            request.AdminNotes = !string.IsNullOrEmpty(adminNotes) ? $"{reason}\n\n{adminNotes}" : reason;

            await _context.SaveChangesAsync();

            await LogAuditAsync(
                AuditActions.DeviceChangeRejected,
                adminId,
                JsonSerializer.Serialize(new { requestId, studentId = request.UserId, reason, adminNotes }),
                ipAddress,
                userAgent,
                $"/api/admin/devices/requests/{requestId}/reject",
                true);

            if (request.User != null)
            {
                await SendDeviceChangeRejectedEmailAsync(request.User.Email, request.User.FirstName, reason);
            }

            FireAndForgetPush(request.UserId, approved: false, reason);

            FireAndForgetHubBroadcast(request.UserId, DeviceHubEvents.DeviceRejected, new
            {
                requestId,
                rejectedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                reason,
                adminNotes,
            });

            _logger.LogInformation("Device change request rejected: {RequestId} by admin {AdminId}", requestId, adminId);
            return true;
        }

        public async Task<bool> CancelChangeRequestAsync(int requestId, int userId)
        {
            var request = await _context.DeviceChangeRequests
                .FirstOrDefaultAsync(r => r.Id == requestId && r.UserId == userId);

            if (request == null || request.Status != DeviceChangeStatus.Pending)
                return false;

            request.Status = DeviceChangeStatus.Cancelled;
            request.ProcessedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            request.AdminNotes = "Ã–ÄŸrenci tarafÄ±ndan iptal edildi";

            await _context.SaveChangesAsync();

            await LogAuditAsync(
                AuditActions.DeviceChangeCancelled,
                userId,
                JsonSerializer.Serialize(new { requestId }),
                null,
                null,
                "/api/devices/requests/cancel",
                true);

            _logger.LogInformation("Device change request cancelled: {RequestId} by user {UserId}", requestId, userId);
            return true;
        }

        public async Task<int> ExpireOldRequestsAsync()
        {
            var expiredRequests = await _context.DeviceChangeRequests
                .Where(r => r.Status == DeviceChangeStatus.Pending &&
                           r.ApprovalTokenExpiry != null &&
                           r.ApprovalTokenExpiry < UniversiteYoklamaAPI.Helpers.TimeHelper.Now)
                .ToListAsync();

            foreach (var request in expiredRequests)
            {
                request.Status = DeviceChangeStatus.Expired;
                request.ProcessedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                request.AdminNotes = "Talep sÃ¼resi doldu";
            }

            if (expiredRequests.Any())
            {
                await _context.SaveChangesAsync();
                _logger.LogInformation("Expired {Count} device change requests", expiredRequests.Count);
            }

            return expiredRequests.Count;
        }

        #endregion

        #region Admin Operations

        public async Task<DeviceChangeRequestListDto> GetPendingRequestsByDepartmentAsync(int departmentId, int page, int pageSize)
        {
            var query = _context.DeviceChangeRequests
                .Include(r => r.User)
                    .ThenInclude(u => u!.Department)
                .Include(r => r.User)
                    .ThenInclude(u => u!.Faculty)
                .Include(r => r.Processor)
                .Where(r => r.Status == DeviceChangeStatus.Pending &&
                           r.User != null &&
                           r.User.DepartmentId == departmentId);

            return await GetRequestListAsync(query, page, pageSize);
        }

        public async Task<DeviceChangeRequestListDto> GetPendingRequestsByFacultyAsync(int facultyId, int page, int pageSize)
        {
            var query = _context.DeviceChangeRequests
                .Include(r => r.User)
                    .ThenInclude(u => u!.Department)
                .Include(r => r.User)
                    .ThenInclude(u => u!.Faculty)
                .Include(r => r.Processor)
                .Where(r => r.Status == DeviceChangeStatus.Pending &&
                           r.User != null &&
                           r.User.FacultyId == facultyId);

            return await GetRequestListAsync(query, page, pageSize);
        }

        public async Task<DeviceChangeRequestListDto> GetAllPendingRequestsAsync(int page, int pageSize)
        {
            var query = _context.DeviceChangeRequests
                .Include(r => r.User)
                    .ThenInclude(u => u!.Department)
                .Include(r => r.User)
                    .ThenInclude(u => u!.Faculty)
                .Include(r => r.Processor)
                .Where(r => r.Status == DeviceChangeStatus.Pending);

            return await GetRequestListAsync(query, page, pageSize);
        }

        public async Task<DeviceChangeRequestListDto> GetRequestsAsync(
            string? status,
            int? departmentId,
            int? facultyId,
            int page,
            int pageSize)
        {
            var baseQuery = _context.DeviceChangeRequests
                .Include(r => r.User)
                    .ThenInclude(u => u!.Department)
                .Include(r => r.User)
                    .ThenInclude(u => u!.Faculty)
                .Include(r => r.Processor)
                .AsQueryable();

            if (departmentId.HasValue)
                baseQuery = baseQuery.Where(r => r.User != null && r.User.DepartmentId == departmentId.Value);

            if (facultyId.HasValue)
                baseQuery = baseQuery.Where(r => r.User != null && r.User.FacultyId == facultyId.Value);

            var query = baseQuery;
            if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<DeviceChangeStatus>(status, ignoreCase: true, out var statusEnum))
                query = query.Where(r => r.Status == statusEnum);

            return await GetRequestListAsync(query, page, pageSize, baseQuery);
        }

        private async Task<DeviceChangeRequestListDto> GetRequestListAsync(IQueryable<DeviceChangeRequest> query, int page, int pageSize, IQueryable<DeviceChangeRequest>? baseQuery = null)
        {
            var totalCount = await query.CountAsync();
            var pendingCount = baseQuery != null 
                ? await baseQuery.CountAsync(r => r.Status == DeviceChangeStatus.Pending) 
                : await query.CountAsync(r => r.Status == DeviceChangeStatus.Pending);

            var entities = await query
                .OrderByDescending(r => r.RequestedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            var requests = entities.Select(r => new DeviceChangeRequestDto
            {
                Id = r.Id,
                UserId = r.UserId,
                StudentName = r.User != null ? $"{r.User.FirstName} {r.User.LastName}" : null,
                StudentNumber = r.User != null ? r.User.StudentNumber : null,
                StudentEmail = r.User != null ? r.User.Email : null,
                DepartmentId = r.User != null ? r.User.DepartmentId : null,
                DepartmentName = r.User != null ? r.User.Department?.Name : null,
                FacultyId = r.User != null ? r.User.FacultyId : null,
                FacultyName = r.User != null ? r.User.Faculty?.Name : null,
                StudentDepartmentId = r.User != null ? r.User.DepartmentId : null,
                StudentFacultyId = r.User != null ? r.User.FacultyId : null,
                OldDeviceHashSuffix = r.OldDeviceHash != null && r.OldDeviceHash.Length > 8
                    ? r.OldDeviceHash[^8..]
                    : r.OldDeviceHash,
                NewDeviceHashSuffix = r.NewDeviceHash != null && r.NewDeviceHash.Length > 8
                    ? r.NewDeviceHash[^8..]
                    : r.NewDeviceHash,
                NewDeviceName = r.NewDeviceName,
                Reason = r.Reason,
                RequestedAt = r.RequestedAt,
                Status = r.Status.ToString(),
                ProcessedAt = r.ProcessedAt,
                ProcessedByName = r.Processor != null ? $"{r.Processor.FirstName} {r.Processor.LastName}" : null,
                AdminNotes = r.AdminNotes,
                RequestedFromIp = r.RequestedFromIp,
                OldDevicePlatform = r.OldDevicePlatform?.ToString(),
                NewDevicePlatform = r.NewDevicePlatform?.ToString(),
            }).ToList();

            var userIds = requests.Select(r => r.UserId).Distinct().ToList();
            if (userIds.Any())
            {
                var studentDevices = await _context.StudentDevices
                    .Where(d => userIds.Contains(d.UserId) && d.IsActive)
                    .Select(d => new { d.UserId, d.DeviceName, d.LastUsedAt, d.UserAgent })
                    .ToListAsync();

                var webAuthnDevices = await _context.WebAuthnCredentials
                    .Where(c => userIds.Contains(c.UserId) && c.IsActive)
                    .Select(c => new { c.UserId, c.DeviceName, c.LastUsedAt, c.UserAgent })
                    .ToListAsync();

                var combinedDevices = studentDevices.Concat(webAuthnDevices)
                    .GroupBy(d => d.UserId)
                    .ToDictionary(
                        g => g.Key,
                        g => g.OrderByDescending(d => d.LastUsedAt).First()
                    );

                foreach (var req in requests)
                {
                    if (combinedDevices.TryGetValue(req.UserId, out var device))
                    {
                        req.OldDeviceName = FormatDeviceLabel(device.DeviceName, device.UserAgent);
                        req.OldDeviceLastSeenAt = device.LastUsedAt;
                    }
                }
            }

            return new DeviceChangeRequestListDto
            {
                Requests = requests,
                TotalCount = totalCount,
                PendingCount = pendingCount
            };
        }

        public async Task<DeviceChangeRequestDto?> GetChangeRequestByIdAsync(int requestId)
        {
            var dto = await _context.DeviceChangeRequests
                .Include(r => r.User)
                    .ThenInclude(u => u!.Department)
                .Include(r => r.User)
                    .ThenInclude(u => u!.Faculty)
                .Include(r => r.Processor)
                .Where(r => r.Id == requestId)
                .Select(r => new DeviceChangeRequestDto
                {
                    Id = r.Id,
                    UserId = r.UserId,
                    StudentName = r.User != null ? $"{r.User.FirstName} {r.User.LastName}" : null,
                    StudentNumber = r.User != null ? r.User.StudentNumber : null,
                    StudentEmail = r.User != null ? r.User.Email : null,
                    DepartmentId = r.User != null ? r.User.DepartmentId : null,
                    DepartmentName = r.User != null && r.User.Department != null ? r.User.Department.Name : null,
                    FacultyId = r.User != null ? r.User.FacultyId : null,
                    FacultyName = r.User != null && r.User.Faculty != null ? r.User.Faculty.Name : null,
                    StudentDepartmentId = r.User != null ? r.User.DepartmentId : null,
                    StudentFacultyId = r.User != null ? r.User.FacultyId : null,
                    OldDeviceHashSuffix = r.OldDeviceHash != null && r.OldDeviceHash.Length > 8
                        ? r.OldDeviceHash.Substring(r.OldDeviceHash.Length - 8)
                        : r.OldDeviceHash,
                    NewDeviceHashSuffix = r.NewDeviceHash != null && r.NewDeviceHash.Length > 8
                        ? r.NewDeviceHash.Substring(r.NewDeviceHash.Length - 8)
                        : r.NewDeviceHash,
                    NewDeviceName = r.NewDeviceName,
                    Reason = r.Reason,
                    RequestedAt = r.RequestedAt,
                    Status = r.Status.ToString(),
                    ProcessedAt = r.ProcessedAt,
                    ProcessedByName = r.Processor != null ? $"{r.Processor.FirstName} {r.Processor.LastName}" : null,
                    AdminNotes = r.AdminNotes,
                    RequestedFromIp = r.RequestedFromIp,
                    OldDevicePlatform = r.OldDevicePlatform.HasValue ? r.OldDevicePlatform.Value.ToString() : null,
                    NewDevicePlatform = r.NewDevicePlatform.HasValue ? r.NewDevicePlatform.Value.ToString() : null,
                })
                .FirstOrDefaultAsync();

            if (dto == null) return null;

            var studentDevice = await _context.StudentDevices
                .Where(d => d.UserId == dto.UserId && d.IsActive)
                .OrderByDescending(d => d.LastUsedAt)
                .Select(d => new { d.DeviceName, d.LastUsedAt, d.UserAgent })
                .FirstOrDefaultAsync();

            var webAuthnDevice = await _context.WebAuthnCredentials
                .Where(c => c.UserId == dto.UserId && c.IsActive)
                .OrderByDescending(c => c.LastUsedAt)
                .Select(c => new { c.DeviceName, c.LastUsedAt, c.UserAgent })
                .FirstOrDefaultAsync();

            var pickStudentDevice = studentDevice != null && (webAuthnDevice == null || studentDevice.LastUsedAt >= webAuthnDevice.LastUsedAt);
            var device = pickStudentDevice ? studentDevice : webAuthnDevice;

            if (device != null)
            {
                dto.OldDeviceName = FormatDeviceLabel(device.DeviceName, device.UserAgent);
                dto.OldDeviceLastSeenAt = device.LastUsedAt;
            }
            else
            {
                var inactiveStudent = await _context.StudentDevices
                    .Where(d => d.UserId == dto.UserId)
                    .OrderByDescending(d => d.LastUsedAt)
                    .Select(d => new { d.DeviceName, d.LastUsedAt, d.UserAgent })
                    .FirstOrDefaultAsync();

                var inactiveWebAuthn = await _context.WebAuthnCredentials
                    .Where(c => c.UserId == dto.UserId)
                    .OrderByDescending(c => c.LastUsedAt)
                    .Select(c => new { c.DeviceName, c.LastUsedAt, c.UserAgent })
                    .FirstOrDefaultAsync();

                var pickInactiveStudent = inactiveStudent != null && (inactiveWebAuthn == null || inactiveStudent.LastUsedAt >= inactiveWebAuthn.LastUsedAt);
                var anyDevice = pickInactiveStudent ? inactiveStudent : inactiveWebAuthn;

                if (anyDevice != null)
                {
                    dto.OldDeviceName = FormatDeviceLabel(anyDevice.DeviceName, anyDevice.UserAgent);
                    dto.OldDeviceLastSeenAt = anyDevice.LastUsedAt;
                }
            }

            dto.Files = await _context.DeviceChangeRequestFiles
                .Where(f => f.DeviceChangeRequestId == requestId)
                .OrderBy(f => f.UploadedAt)
                .Select(f => new DeviceChangeRequestFileDto
                {
                    Id = f.Id,
                    OriginalFileName = f.OriginalFileName,
                    ContentType = f.ContentType,
                    FileSize = f.FileSize,
                    UploadedAt = f.UploadedAt,
                })
                .ToListAsync();

            return dto;
        }

        public async Task<StudentDeviceListDto?> GetStudentDevicesForAdminAsync(int studentId, int adminId)
        {
            var student = await _context.Users
                .Include(u => u.Department)
                .FirstOrDefaultAsync(u => u.Id == studentId && u.UserType == UserRoles.Student);

            if (student == null)
                return null;

            var devices = await _context.StudentDevices
                .Include(d => d.Deactivator)
                .Where(d => d.UserId == studentId)
                .OrderByDescending(d => d.IsActive)
                .ThenByDescending(d => d.LastUsedAt)
                .Select(d => new StudentDeviceDto
                {
                    Id = d.Id,
                    UserId = d.UserId,
                    DeviceHashSuffix = d.DeviceHash.Length > 8 ? d.DeviceHash.Substring(d.DeviceHash.Length - 8) : d.DeviceHash,
                    DeviceName = d.DeviceName,
                    RegisteredAt = d.RegisteredAt,
                    LastUsedAt = d.LastUsedAt,
                    IsActive = d.IsActive,
                    DeactivatedAt = d.DeactivatedAt,
                    DeactivatedByName = d.Deactivator != null ? $"{d.Deactivator.FirstName} {d.Deactivator.LastName}" : null,
                    DeactivationReason = d.DeactivationReason,
                    Platform = d.Platform.ToString(),
                    IsHardwareBacked = d.IsHardwareBacked,
                    SecurityLevel = d.SecurityLevel,
                    DeviceModel = d.DeviceModel,
                    OsVersion = d.OsVersion,
                    Brand = d.Brand
                })
                .ToListAsync();

            return new StudentDeviceListDto
            {
                StudentId = studentId,
                StudentName = $"{student.FirstName} {student.LastName}",
                StudentNumber = student.StudentNumber,
                Devices = devices,
                ActiveDevice = devices.FirstOrDefault(d => d.IsActive),
                TotalCount = devices.Count
            };
        }

        public async Task<StudentDeviceListDto> GetStudentDevicesAsync(int studentId)
        {
            var student = await _context.Users
                .FirstOrDefaultAsync(u => u.Id == studentId && u.UserType == UserRoles.Student);

            var devices = await _context.StudentDevices
                .Include(d => d.Deactivator)
                .Where(d => d.UserId == studentId)
                .OrderByDescending(d => d.IsActive)
                .ThenByDescending(d => d.LastUsedAt)
                .Select(d => new StudentDeviceDto
                {
                    Id = d.Id,
                    UserId = d.UserId,
                    DeviceHashSuffix = d.DeviceHash.Length > 8 ? d.DeviceHash.Substring(d.DeviceHash.Length - 8) : d.DeviceHash,
                    DeviceName = d.DeviceName,
                    RegisteredAt = d.RegisteredAt,
                    LastUsedAt = d.LastUsedAt,
                    IsActive = d.IsActive,
                    DeactivatedAt = d.DeactivatedAt,
                    DeactivatedByName = d.Deactivator != null ? $"{d.Deactivator.FirstName} {d.Deactivator.LastName}" : null,
                    DeactivationReason = d.DeactivationReason,
                    Platform = d.Platform.ToString(),
                    IsHardwareBacked = d.IsHardwareBacked,
                    SecurityLevel = d.SecurityLevel,
                    DeviceModel = d.DeviceModel,
                    OsVersion = d.OsVersion,
                    Brand = d.Brand
                })
                .ToListAsync();

            return new StudentDeviceListDto
            {
                StudentId = studentId,
                StudentName = student != null ? $"{student.FirstName} {student.LastName}" : null,
                StudentNumber = student?.StudentNumber,
                Devices = devices,
                ActiveDevice = devices.FirstOrDefault(d => d.IsActive),
                TotalCount = devices.Count
            };
        }

        public async Task<bool> CanAdminAccessStudentAsync(int studentId, string role, int? departmentId, int? facultyId)
        {
            var student = await _context.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == studentId && u.UserType == UserRoles.Student);

            if (student == null)
                return false;

            if (role == UserRoles.AlfaAdmin)
                return true;

            if (role == UserRoles.SuperAdmin && facultyId.HasValue)
                return student.FacultyId == facultyId.Value;

            if (role == UserRoles.Admin && departmentId.HasValue)
                return student.DepartmentId == departmentId.Value;

            return false;
        }

        public async Task<bool> DeactivateDeviceByAdminAsync(int deviceId, int studentId, int adminId, string reason, string? ipAddress = null, string? userAgent = null, string source = "student_device")
        {
            var normalizedSource = string.IsNullOrWhiteSpace(source) ? "student_device" : source.Trim().ToLowerInvariant();
            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            string? deviceHashForAudit = null;

            if (normalizedSource == "webauthn")
            {
                var credential = await _context.WebAuthnCredentials
                    .FirstOrDefaultAsync(c => c.Id == deviceId && c.UserId == studentId);

                if (credential == null || !credential.IsActive)
                    return false;

                credential.IsActive = false;
            }
            else
            {
                var device = await _context.StudentDevices
                    .FirstOrDefaultAsync(d => d.Id == deviceId && d.UserId == studentId);

                if (device == null || !device.IsActive)
                    return false;

                device.IsActive = false;
                device.DeactivatedAt = now;
                device.DeactivatedBy = adminId;
                device.DeactivationReason = reason;
                deviceHashForAudit = device.DeviceHash;
            }

            await IncrementTokenVersionAsync(studentId);

            await _context.SaveChangesAsync();

            await LogAuditAsync(
                AuditActions.DeviceDeactivated,
                adminId,
                JsonSerializer.Serialize(new { deviceId, studentId, reason, source = normalizedSource }),
                ipAddress,
                userAgent,
                $"/api/admin/devices/students/{studentId}/devices/{deviceId}/deactivate",
                true,
                null,
                deviceHashForAudit);

            FireAndForgetHubBroadcast(studentId, DeviceHubEvents.DeviceDeactivated, new
            {
                deviceId,
                source = normalizedSource,
                reason,
                deactivatedAt = now,
            });

            _logger.LogInformation(
                "Device {DeviceId} (source={Source}) for student {StudentId} deactivated by admin {AdminId}",
                deviceId, normalizedSource, studentId, adminId);
            return true;
        }

        public async Task<int> ResetAllDevicesAsync(int studentId, int adminId, string? reason, string? ipAddress = null, string? userAgent = null)
        {
            var trimmedReason = string.IsNullOrWhiteSpace(reason) ? "Admin tarafÄ±ndan tÃ¼m cihazlar sÄ±fÄ±rlandÄ±" : reason.Trim();

            var activeDevices = await _context.StudentDevices
                .Where(d => d.UserId == studentId && d.IsActive)
                .ToListAsync();

            var activeCredentials = await _context.WebAuthnCredentials
                .Where(c => c.UserId == studentId && c.IsActive)
                .ToListAsync();

            if (activeDevices.Count == 0 && activeCredentials.Count == 0)
            {
                _logger.LogInformation(
                    "ResetAllDevices: student {StudentId} iÃ§in deaktive edilecek aktif cihaz/credential yok (admin {AdminId})",
                    studentId, adminId);
                return 0;
            }

            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

            foreach (var d in activeDevices)
            {
                d.IsActive = false;
                d.DeactivatedAt = now;
                d.DeactivatedBy = adminId;
                d.DeactivationReason = trimmedReason;
            }

            foreach (var c in activeCredentials)
            {
                c.IsActive = false;
            }

            await IncrementTokenVersionAsync(studentId);

            await _context.SaveChangesAsync();

            await LogAuditAsync(
                AuditActions.DeviceDeactivated,
                adminId,
                JsonSerializer.Serialize(new
                {
                    studentId,
                    reason = trimmedReason,
                    deactivatedDevices = activeDevices.Count,
                    deactivatedCredentials = activeCredentials.Count,
                    scope = "reset_all"
                }),
                ipAddress,
                userAgent,
                $"/api/admin/devices/students/{studentId}/reset",
                true,
                null,
                null);

            _logger.LogInformation(
                "ResetAllDevices: student {StudentId} iÃ§in {DeviceCount} cihaz + {CredCount} credential admin {AdminId} tarafÄ±ndan sÄ±fÄ±rlandÄ±",
                studentId, activeDevices.Count, activeCredentials.Count, adminId);

            return activeDevices.Count + activeCredentials.Count;
        }

        public async Task<bool> DeactivateDeviceAsync(int deviceId, int adminId, string reason)
        {
            var device = await _context.StudentDevices.FindAsync(deviceId);
            if (device == null || !device.IsActive)
                return false;

            device.IsActive = false;
            device.DeactivatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            device.DeactivatedBy = adminId;
            device.DeactivationReason = reason;

            await IncrementTokenVersionAsync(device.UserId);

            await _context.SaveChangesAsync();

            await LogAuditAsync(
                AuditActions.DeviceDeactivated,
                adminId,
                JsonSerializer.Serialize(new { deviceId, studentId = device.UserId, reason }),
                null,
                null,
                $"/api/admin/devices/{deviceId}/deactivate",
                true,
                null,
                device.DeviceHash);

            FireAndForgetHubBroadcast(device.UserId, DeviceHubEvents.DeviceDeactivated, new
            {
                deviceId,
                reason,
                deactivatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
            });

            _logger.LogInformation("Device {DeviceId} deactivated by admin {AdminId}", deviceId, adminId);
            return true;
        }

        public async Task<int> DeactivateByDPoPThumbprintAsync(int userId, string dpopThumbprint, string reason)
        {
            if (string.IsNullOrWhiteSpace(dpopThumbprint)) return 0;

            var now = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            int deactivated = 0;

            var devices = await _context.StudentDevices
                .Where(d => d.UserId == userId && d.IsActive && d.DPoPKeyThumbprint == dpopThumbprint)
                .ToListAsync();

            foreach (var d in devices)
            {
                d.IsActive = false;
                d.DeactivatedAt = now;
                d.DeactivatedBy = userId;
                d.DeactivationReason = reason;
                deactivated++;
            }

            var creds = await _context.WebAuthnCredentials
                .Where(c => c.UserId == userId && c.IsActive && c.DPoPKeyThumbprint == dpopThumbprint)
                .ToListAsync();

            foreach (var c in creds)
            {
                c.IsActive = false;
                deactivated++;
            }

            if (deactivated > 0)
            {
                await _context.SaveChangesAsync();

                await LogAuditAsync(
                    AuditActions.DeviceDeactivated,
                    userId,
                    JsonSerializer.Serialize(new { reason, dpopThumbprintSuffix = dpopThumbprint[^Math.Min(8, dpopThumbprint.Length)..], devicesCount = devices.Count, credentialsCount = creds.Count }),
                    null,
                    null,
                    "/api/auth/logout?mode=forget",
                    true);

                _logger.LogInformation("Deactivated {Count} devices/credentials for user {UserId} via DPoP thumbprint (reason: {Reason})", deactivated, userId, reason);
            }

            return deactivated;
        }

        public async Task<int> PurgeOldInactiveDevicesAsync(int monthsOld = 6)
        {
            var cutoffDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddMonths(-monthsOld);
            
            var oldDevices = await _context.StudentDevices
                .Where(d => !d.IsActive && d.DeactivatedAt < cutoffDate)
                .ToListAsync();

            if (oldDevices.Any())
            {
                _context.StudentDevices.RemoveRange(oldDevices);
                await _context.SaveChangesAsync();
                
                _logger.LogInformation("Purged {Count} old inactive devices older than {Months} months",
                    oldDevices.Count, monthsOld);
            }

            return oldDevices.Count;
        }

        #endregion

        #region Token Version Management

        public async Task IncrementTokenVersionAsync(int userId)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user != null)
            {
                user.TokenVersion++;
                user.LastTokenVersionUpdate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                await _context.SaveChangesAsync();

                await LogAuditAsync(
                    AuditActions.TokenVersionIncremented,
                    userId,
                    JsonSerializer.Serialize(new { newVersion = user.TokenVersion }),
                    null,
                    null,
                    null,
                    true);

                _logger.LogInformation("Token version incremented for user {UserId} to {Version}",
                    userId, user.TokenVersion);
            }
        }

        public async Task<bool> ValidateTokenVersionAsync(int userId, int tokenVersion)
        {
            var user = await _context.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == userId);

            return user != null && user.TokenVersion == tokenVersion;
        }

        #endregion

        #region Rate Limiting (Per-Semester)


        public async Task<Semester?> GetCurrentSemesterAsync()
            => await _context.Semesters.FirstOrDefaultAsync(s => s.IsCurrent && s.IsActive);

        public async Task<int> GetSemesterSelfServiceCountAsync(int userId)
        {
            var sem = await GetCurrentSemesterAsync();
            if (sem == null) return 0;

            const string marker = "self-service";
            return await _context.StudentDevices.CountAsync(d =>
                d.UserId == userId &&
                d.DeactivatedAt != null &&
                d.DeactivatedAt >= sem.StartDate &&
                d.DeactivatedAt <= sem.EndDate &&
                d.DeactivationReason != null &&
                d.DeactivationReason.Contains(marker));
        }

        public async Task<int> GetSemesterChangeRequestCountAsync(int userId)
        {
            var sem = await GetCurrentSemesterAsync();
            if (sem == null) return 0;

            return await _context.DeviceChangeRequests.CountAsync(r =>
                r.UserId == userId &&
                r.RequestedAt >= sem.StartDate &&
                r.RequestedAt <= sem.EndDate &&
                r.Status != DeviceChangeStatus.Cancelled);
        }

        #endregion

        #region Statistics

        public async Task<DeviceStatsDto> GetDeviceStatsAsync(int? departmentId = null, int? facultyId = null)
        {
            var deviceQuery = _context.WebAuthnCredentials.AsQueryable();
            var requestQuery = _context.DeviceChangeRequests.AsQueryable();
            var auditQuery = _context.AuditLogs.AsQueryable();

            if (departmentId.HasValue)
            {
                var studentIds = await _context.Users
                    .Where(u => u.DepartmentId == departmentId && u.UserType == UserRoles.Student)
                    .Select(u => u.Id)
                    .ToListAsync();

                deviceQuery = deviceQuery.Where(d => studentIds.Contains(d.UserId));
                requestQuery = requestQuery.Where(r => studentIds.Contains(r.UserId));
                auditQuery = auditQuery.Where(a => a.UserId.HasValue && studentIds.Contains(a.UserId.Value));
            }
            else if (facultyId.HasValue)
            {
                var studentIds = await _context.Users
                    .Where(u => u.FacultyId == facultyId && u.UserType == UserRoles.Student)
                    .Select(u => u.Id)
                    .ToListAsync();

                deviceQuery = deviceQuery.Where(d => studentIds.Contains(d.UserId));
                requestQuery = requestQuery.Where(r => studentIds.Contains(r.UserId));
                auditQuery = auditQuery.Where(a => a.UserId.HasValue && studentIds.Contains(a.UserId.Value));
            }

            var last24Hours = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddHours(-24);
            var last7Days = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddDays(-7);

            return new DeviceStatsDto
            {
                TotalDevices = await deviceQuery.CountAsync(),
                ActiveDevices = await deviceQuery.CountAsync(d => d.IsActive),
                PendingRequests = await requestQuery.CountAsync(r => r.Status == DeviceChangeStatus.Pending),
                RequestsLast24Hours = await requestQuery.CountAsync(r => r.RequestedAt >= last24Hours),
                MismatchesLast24Hours = await auditQuery.CountAsync(a => a.Action == AuditActions.DeviceMismatch && a.CreatedAt >= last24Hours),
                ApprovedLast7Days = await requestQuery.CountAsync(r => r.Status == DeviceChangeStatus.Approved && r.ProcessedAt >= last7Days),
                RejectedLast7Days = await requestQuery.CountAsync(r => r.Status == DeviceChangeStatus.Rejected && r.ProcessedAt >= last7Days)
            };
        }

        public async Task<DeviceStatsDto> GetSystemWideDeviceStatsAsync()
        {
            return await GetDeviceStatsAsync(null, null);
        }

        public async Task<DeviceStatsDto> GetFacultyDeviceStatsAsync(int facultyId)
        {
            return await GetDeviceStatsAsync(null, facultyId);
        }

        public async Task<DeviceStatsDto> GetDepartmentDeviceStatsAsync(int departmentId)
        {
            return await GetDeviceStatsAsync(departmentId, null);
        }

        public async Task<List<DepartmentDeviceStatsDto>> GetDepartmentStatsAsync(int? facultyId = null)
        {
            var departmentQuery = _context.Departments.AsQueryable();
            if (facultyId.HasValue)
            {
                departmentQuery = departmentQuery.Where(d => d.FacultyId == facultyId);
            }

            var departments = await departmentQuery.ToListAsync();
            var stats = new List<DepartmentDeviceStatsDto>();
            var last24Hours = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddHours(-24);

            foreach (var dept in departments)
            {
                var studentIds = await _context.Users
                    .Where(u => u.DepartmentId == dept.Id && u.UserType == UserRoles.Student)
                    .Select(u => u.Id)
                    .ToListAsync();

                stats.Add(new DepartmentDeviceStatsDto
                {
                    DepartmentId = dept.Id,
                    DepartmentName = dept.Name,
                    TotalStudents = studentIds.Count,
                    StudentsWithDevice = await _context.StudentDevices
                        .Where(d => studentIds.Contains(d.UserId) && d.IsActive)
                        .Select(d => d.UserId)
                        .Distinct()
                        .CountAsync(),
                    PendingRequests = await _context.DeviceChangeRequests
                        .CountAsync(r => studentIds.Contains(r.UserId) && r.Status == DeviceChangeStatus.Pending),
                    MismatchesLast24Hours = await _context.AuditLogs
                        .CountAsync(a => a.UserId.HasValue && studentIds.Contains(a.UserId.Value) &&
                                        a.Action == AuditActions.DeviceMismatch && a.CreatedAt >= last24Hours)
                });
            }

            return stats;
        }

        public async Task<List<DepartmentDeviceStatsDto>> GetAllDepartmentDeviceStatsAsync()
        {
            return await GetDepartmentStatsAsync(null);
        }

        public async Task<List<DepartmentDeviceStatsDto>> GetFacultyDepartmentDeviceStatsAsync(int facultyId)
        {
            return await GetDepartmentStatsAsync(facultyId);
        }

        #endregion

        #region Audit Logging

        public async Task LogAuditAsync(
            string action,
            int? userId,
            string? details,
            string? ipAddress,
            string? userAgent,
            string? endpoint,
            bool isSuccess,
            string? errorMessage = null,
            string? deviceHash = null,
            string? errorCode = null)
        {
            try
            {
                var auditLog = new AuditLog
                {
                    UserId = userId,
                    Action = action,
                    Details = details,
                    IpAddress = ipAddress,
                    UserAgent = userAgent?.Length > 500 ? userAgent.Substring(0, 500) : userAgent,
                    Endpoint = endpoint,
                    IsSuccess = isSuccess,
                    ErrorMessage = errorMessage,
                    ErrorCode = errorCode,
                    CreatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    DeviceHash = deviceHash
                };

                _context.AuditLogs.Add(auditLog);
                await _context.SaveChangesAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to create audit log for action {Action}", action);
            }
        }

        public async Task<List<DeviceAuditLogDto>> GetAuditLogsAsync(AuditLogFilterParams filterParams)
        {
            var query = _context.AuditLogs
                .Include(a => a.User)
                .AsQueryable();

            if (filterParams.UserId.HasValue)
                query = query.Where(a => a.UserId == filterParams.UserId);

            if (!string.IsNullOrEmpty(filterParams.Action))
                query = query.Where(a => a.Action == filterParams.Action);

            if (filterParams.StartDate.HasValue)
                query = query.Where(a => a.CreatedAt >= filterParams.StartDate);

            if (filterParams.EndDate.HasValue)
                query = query.Where(a => a.CreatedAt <= filterParams.EndDate);

            if (filterParams.IsSuccess.HasValue)
                query = query.Where(a => a.IsSuccess == filterParams.IsSuccess);

            return await query
                .OrderByDescending(a => a.CreatedAt)
                .Skip(filterParams.Skip)
                .Take(filterParams.PageSize)
                .Select(a => new DeviceAuditLogDto
                {
                    Id = a.Id,
                    UserId = a.UserId,
                    UserName = a.User != null ? $"{a.User.FirstName} {a.User.LastName}" : null,
                    UserEmail = a.User != null ? a.User.Email : null,
                    Action = a.Action,
                    Details = a.Details,
                    IpAddress = a.IpAddress,
                    Endpoint = a.Endpoint,
                    IsSuccess = a.IsSuccess,
                    ErrorMessage = a.ErrorMessage,
                    CreatedAt = a.CreatedAt,
                    DeviceHashSuffix = a.DeviceHash != null && a.DeviceHash.Length > 8
                        ? a.DeviceHash.Substring(a.DeviceHash.Length - 8)
                        : a.DeviceHash
                })
                .ToListAsync();
        }

        public async Task<List<DeviceAuditLogDto>> GetDeviceAuditLogsAsync(AuditLogFilterDto filter)
        {
            var query = _context.AuditLogs
                .Include(a => a.User)
                    .ThenInclude(u => u.Department)
                .Include(a => a.User)
                    .ThenInclude(u => u.Faculty)
                .AsQueryable();

            if (filter.UserId.HasValue)
                query = query.Where(a => a.UserId == filter.UserId);

            if (filter.DepartmentId.HasValue)
                query = query.Where(a => a.User != null && a.User.DepartmentId == filter.DepartmentId);

            if (filter.FacultyId.HasValue)
                query = query.Where(a => a.User != null && a.User.FacultyId == filter.FacultyId);

            if (!string.IsNullOrEmpty(filter.Action))
                query = query.Where(a => a.Action == filter.Action);

            if (filter.StartDate.HasValue)
                query = query.Where(a => a.CreatedAt >= filter.StartDate);

            if (filter.EndDate.HasValue)
                query = query.Where(a => a.CreatedAt <= filter.EndDate);

            if (filter.IsSuccess.HasValue)
                query = query.Where(a => a.IsSuccess == filter.IsSuccess);

            if (!string.IsNullOrEmpty(filter.SearchTerm))
            {
                var searchLower = filter.SearchTerm.ToLower();
                query = query.Where(a =>
                    (a.User != null && (
                        a.User.Email.ToLower().Contains(searchLower) ||
                        a.User.FirstName.ToLower().Contains(searchLower) ||
                        a.User.LastName.ToLower().Contains(searchLower)
                    )) ||
                    (a.Details != null && a.Details.ToLower().Contains(searchLower))
                );
            }

            return await query
                .OrderByDescending(a => a.CreatedAt)
                .Skip(filter.Skip)
                .Take(filter.PageSize)
                .Select(a => new DeviceAuditLogDto
                {
                    Id = a.Id,
                    UserId = a.UserId,
                    UserName = a.User != null ? $"{a.User.FirstName} {a.User.LastName}" : null,
                    UserEmail = a.User != null ? a.User.Email : null,
                    Action = a.Action,
                    Details = a.Details,
                    IpAddress = a.IpAddress,
                    Endpoint = a.Endpoint,
                    IsSuccess = a.IsSuccess,
                    ErrorMessage = a.ErrorMessage,
                    CreatedAt = a.CreatedAt,
                    DeviceHashSuffix = a.DeviceHash != null && a.DeviceHash.Length > 8
                        ? a.DeviceHash.Substring(a.DeviceHash.Length - 8)
                        : a.DeviceHash
                })
                .ToListAsync();
        }

        #endregion

        #region Email Notifications

        private async Task SendDeviceChangeRequestEmailAsync(string toEmail, string firstName, int requestId)
        {
            var subject = "MTÃœ Yoklama - Cihaz DeÄŸiÅŸiklik Talebi OluÅŸturuldu";
            var body = $@"
                <html>
                <body style='font-family: Arial, sans-serif; padding: 20px;'>
                    <div style='max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 30px; border-radius: 10px;'>
                        <h2 style='color: #1e40af; text-align: center;'>Malatya Turgut Ã–zal Ãœniversitesi</h2>
                        <h3 style='color: #374151; text-align: center;'>Cihaz DeÄŸiÅŸiklik Talebi</h3>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #374151; font-size: 16px;'>Merhaba {firstName},</p>
                        <p style='color: #374151; font-size: 16px;'>
                            Cihaz deÄŸiÅŸiklik talebiniz baÅŸarÄ±yla oluÅŸturuldu. Talep numaranÄ±z: <strong>#{requestId}</strong>
                        </p>
                        <div style='background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;'>
                            <p style='color: #92400e; font-size: 14px; margin: 0;'>
                                <strong>â³ Bekleniyor:</strong> Talebiniz bÃ¶lÃ¼m yÃ¶neticiniz tarafÄ±ndan incelenmektedir.
                                Onay veya red durumunda email ile bilgilendirileceksiniz.
                            </p>
                        </div>
                        <p style='color: #6b7280; font-size: 14px;'>
                            Talebiniz onaylanana kadar yalnÄ±zca mevcut cihazÄ±nÄ±zdan giriÅŸ yapabilirsiniz.
                        </p>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #9ca3af; font-size: 12px; text-align: center;'>
                            Â© 2024 Malatya Turgut Ã–zal Ãœniversitesi - Bilgi Ä°ÅŸlem Daire BaÅŸkanlÄ±ÄŸÄ±
                        </p>
                    </div>
                </body>
                </html>";

            await _emailService.SendEmailAsync(toEmail, subject, body);
        }

        private async Task SendDeviceChangeApprovedEmailAsync(string toEmail, string firstName)
        {
            var subject = "MTÃœ Yoklama - Cihaz DeÄŸiÅŸiklik Talebi OnaylandÄ±";
            var body = $@"
                <html>
                <body style='font-family: Arial, sans-serif; padding: 20px;'>
                    <div style='max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 30px; border-radius: 10px;'>
                        <h2 style='color: #1e40af; text-align: center;'>Malatya Turgut Ã–zal Ãœniversitesi</h2>
                        <h3 style='color: #374151; text-align: center;'>Cihaz DeÄŸiÅŸikliÄŸi OnaylandÄ±</h3>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #374151; font-size: 16px;'>Merhaba {firstName},</p>
                        <div style='background-color: #d1fae5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;'>
                            <p style='color: #065f46; font-size: 14px; margin: 0;'>
                                <strong>âœ“ OnaylandÄ±:</strong> Cihaz deÄŸiÅŸiklik talebiniz onaylanmÄ±ÅŸtÄ±r!
                            </p>
                        </div>
                        <p style='color: #374151; font-size: 16px;'>
                            ArtÄ±k yeni cihazÄ±nÄ±zdan sisteme giriÅŸ yapabilirsiniz.
                        </p>
                        <div style='background-color: #fee2e2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0;'>
                            <p style='color: #991b1b; font-size: 14px; margin: 0;'>
                                <strong>âš ï¸ Ã–nemli:</strong> Eski cihazÄ±nÄ±zdaki tÃ¼m oturumlarÄ±nÄ±z sonlandÄ±rÄ±lmÄ±ÅŸtÄ±r.
                                Eski cihazdan giriÅŸ yapamazsÄ±nÄ±z.
                            </p>
                        </div>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #9ca3af; font-size: 12px; text-align: center;'>
                            Â© 2024 Malatya Turgut Ã–zal Ãœniversitesi - Bilgi Ä°ÅŸlem Daire BaÅŸkanlÄ±ÄŸÄ±
                        </p>
                    </div>
                </body>
                </html>";

            await _emailService.SendEmailAsync(toEmail, subject, body);
        }

        private async Task SendDeviceChangeRejectedEmailAsync(string toEmail, string firstName, string reason)
        {
            var subject = "MTÃœ Yoklama - Cihaz DeÄŸiÅŸiklik Talebi Reddedildi";
            var body = $@"
                <html>
                <body style='font-family: Arial, sans-serif; padding: 20px;'>
                    <div style='max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 30px; border-radius: 10px;'>
                        <h2 style='color: #1e40af; text-align: center;'>Malatya Turgut Ã–zal Ãœniversitesi</h2>
                        <h3 style='color: #374151; text-align: center;'>Cihaz DeÄŸiÅŸikliÄŸi Reddedildi</h3>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #374151; font-size: 16px;'>Merhaba {firstName},</p>
                        <div style='background-color: #fee2e2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0;'>
                            <p style='color: #991b1b; font-size: 14px; margin: 0;'>
                                <strong>âœ— Reddedildi:</strong> Cihaz deÄŸiÅŸiklik talebiniz reddedilmiÅŸtir.
                            </p>
                        </div>
                        <p style='color: #374151; font-size: 16px;'>
                            <strong>Red sebebi:</strong> {reason}
                        </p>
                        <p style='color: #6b7280; font-size: 14px;'>
                            Mevcut kayÄ±tlÄ± cihazÄ±nÄ±zdan giriÅŸ yapmaya devam edebilirsiniz.
                            SorularÄ±nÄ±z iÃ§in bÃ¶lÃ¼m danÄ±ÅŸmanÄ±nÄ±za baÅŸvurabilirsiniz.
                        </p>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #9ca3af; font-size: 12px; text-align: center;'>
                            Â© 2026 Malatya Turgut Ã–zal Ãœniversitesi - Bilgi Ä°ÅŸlem Daire BaÅŸkanlÄ±ÄŸÄ±
                        </p>
                    </div>
                </body>
                </html>";

            await _emailService.SendEmailAsync(toEmail, subject, body);
        }

        #endregion

        #region Student Device Overview

        public async Task<StudentDeviceGroupListDto> GetStudentsWithDeviceGroupsAsync(
            string? search, bool? hasDevice, int? departmentId, int? facultyId,
            string role, int page, int pageSize)
        {
            var query = _context.Users
                .AsNoTracking()
                .Where(u => u.UserType == UserRoles.Student && u.IsActive);

            if (role == UserRoles.Admin && departmentId.HasValue)
            {
                query = query.Where(u => u.DepartmentId == departmentId.Value);
            }
            else if (role == UserRoles.SuperAdmin && facultyId.HasValue)
            {
                query = query.Where(u => u.FacultyId == facultyId.Value);
            }

            if (departmentId.HasValue && role != UserRoles.Admin)
            {
                query = query.Where(u => u.DepartmentId == departmentId.Value);
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var searchLower = search.ToLower();
                query = query.Where(u =>
                    (u.FirstName + " " + u.LastName).ToLower().Contains(searchLower) ||
                    (u.StudentNumber != null && u.StudentNumber.ToLower().Contains(searchLower)) ||
                    u.Email.ToLower().Contains(searchLower));
            }

            if (hasDevice == true)
            {
                query = query.Where(u =>
                    _context.WebAuthnCredentials.Any(c => c.IsActive && c.UserId == u.Id) ||
                    _context.StudentDevices.Any(d => d.IsActive && d.Platform == DevicePlatform.Mobile && d.UserId == u.Id));
            }
            else if (hasDevice == false)
            {
                query = query.Where(u =>
                    !_context.WebAuthnCredentials.Any(c => c.IsActive && c.UserId == u.Id) &&
                    !_context.StudentDevices.Any(d => d.IsActive && d.Platform == DevicePlatform.Mobile && d.UserId == u.Id));
            }

            var totalCount = await query.CountAsync();

            var pagedStudents = await query
                .OrderBy(u => u.FirstName).ThenBy(u => u.LastName)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(u => new
                {
                    u.Id,
                    u.FirstName,
                    u.LastName,
                    u.StudentNumber,
                    u.Email,
                    u.DepartmentId,
                    DepartmentName = u.Department != null ? u.Department.Name : null
                })
                .ToListAsync();

            var pagedIds = pagedStudents.Select(s => s.Id).ToList();

            var webAuthnCreds = await _context.WebAuthnCredentials
                .AsNoTracking()
                .Where(c => c.IsActive && pagedIds.Contains(c.UserId))
                .Select(c => new
                {
                    c.UserId, c.Id, c.DeviceName, c.RegisteredAt, c.LastUsedAt,
                    c.AaGuid, c.BackupEligible, c.BackupState, c.Transports, c.SignCount,
                    c.DPoPKeyThumbprint, c.RegisteredFromIp, c.UserAgent, c.Platform,
                    c.DeviceModel, c.OsVersion, c.Brand,
                    c.IsHardwareBacked, c.SecurityLevel, c.AttestationFormat
                })
                .ToListAsync();

            var nativeDevices = await _context.StudentDevices
                .AsNoTracking()
                .Where(d => d.IsActive && d.Platform == DevicePlatform.Mobile && pagedIds.Contains(d.UserId))
                .Select(d => new
                {
                    d.UserId, d.Id, d.DeviceName, d.RegisteredAt, d.LastUsedAt,
                    d.DPoPKeyThumbprint, d.RegisteredFromIp, d.UserAgent, d.Platform,
                    d.IsHardwareBacked, d.SecurityLevel, d.DeviceHash,
                    d.DeviceModel, d.OsVersion, d.Brand
                })
                .ToListAsync();

            string? Suffix(string? s) => string.IsNullOrEmpty(s)
                ? null
                : (s.Length > 8 ? s.Substring(s.Length - 8) : s);

            var groups = new List<StudentDeviceGroupDto>();

            foreach (var s in pagedStudents)
            {
                var creds = webAuthnCreds.Where(c => c.UserId == s.Id).ToList();
                var devs = nativeDevices.Where(d => d.UserId == s.Id).ToList();

                var devices = new List<StudentDeviceItemDto>();

                foreach (var c in creds)
                {
                    devices.Add(new StudentDeviceItemDto
                    {
                        CredentialId = c.Id,
                        Source = "webauthn",
                        DeviceName = c.DeviceName,
                        Platform = c.Platform.ToString(),
                        RegisteredAt = c.RegisteredAt,
                        LastUsedAt = c.LastUsedAt,
                        RegisteredFromIp = c.RegisteredFromIp,
                        UserAgent = c.UserAgent,
                        DpopThumbprintSuffix = Suffix(c.DPoPKeyThumbprint),
                        AaGuid = c.AaGuid,
                        BackupEligible = c.BackupEligible,
                        BackupState = c.BackupState,
                        Transports = c.Transports,
                        SignCount = c.SignCount,
                        AttestationFormat = c.AttestationFormat,
                        DeviceModel = c.DeviceModel,
                        OsVersion = c.OsVersion,
                        Brand = c.Brand,
                        IsHardwareBacked = c.IsHardwareBacked,
                        SecurityLevel = c.SecurityLevel,
                    });
                }

                foreach (var d in devs)
                {
                    devices.Add(new StudentDeviceItemDto
                    {
                        CredentialId = d.Id,
                        Source = "student_device",
                        DeviceName = d.DeviceName,
                        Platform = d.Platform.ToString(),
                        RegisteredAt = d.RegisteredAt,
                        LastUsedAt = d.LastUsedAt,
                        RegisteredFromIp = d.RegisteredFromIp,
                        UserAgent = d.UserAgent,
                        DpopThumbprintSuffix = Suffix(d.DPoPKeyThumbprint),
                        DeviceHashSuffix = Suffix(d.DeviceHash),
                        IsHardwareBacked = d.IsHardwareBacked,
                        SecurityLevel = d.SecurityLevel,
                        DeviceModel = d.DeviceModel,
                        OsVersion = d.OsVersion,
                        Brand = d.Brand,
                    });
                }

                devices = devices
                    .OrderByDescending(x => x.LastUsedAt ?? DateTime.MinValue)
                    .ToList();

                groups.Add(new StudentDeviceGroupDto
                {
                    UserId = s.Id,
                    FullName = s.FirstName + " " + s.LastName,
                    StudentNumber = s.StudentNumber,
                    Email = s.Email,
                    DepartmentId = s.DepartmentId,
                    DepartmentName = s.DepartmentName,
                    HasActiveCredential = devices.Count > 0,
                    Devices = devices,
                });
            }

            return new StudentDeviceGroupListDto
            {
                Students = groups,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
            };
        }

        public async Task<StudentDeviceOverviewListDto> GetStudentsWithDeviceOverviewAsync(
            string? search, bool? hasDevice, int? departmentId, int? facultyId,
            string role, int page, int pageSize)
        {
            var query = _context.Users
                .AsNoTracking()
                .Where(u => u.UserType == UserRoles.Student && u.IsActive);

            if (role == UserRoles.Admin && departmentId.HasValue)
            {
                query = query.Where(u => u.DepartmentId == departmentId.Value);
            }
            else if (role == UserRoles.SuperAdmin && facultyId.HasValue)
            {
                query = query.Where(u => u.FacultyId == facultyId.Value);
            }

            if (departmentId.HasValue && role != UserRoles.Admin)
            {
                query = query.Where(u => u.DepartmentId == departmentId.Value);
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var searchLower = search.ToLower();
                query = query.Where(u =>
                    (u.FirstName + " " + u.LastName).ToLower().Contains(searchLower) ||
                    (u.StudentNumber != null && u.StudentNumber.ToLower().Contains(searchLower)) ||
                    u.Email.ToLower().Contains(searchLower));
            }

            var filteredStudents = await query
                .Select(u => new
                {
                    u.Id,
                    u.FirstName,
                    u.LastName,
                    u.StudentNumber,
                    u.Email,
                    u.DepartmentId,
                    DepartmentName = u.Department != null ? u.Department.Name : null
                })
                .ToListAsync();

            var studentIds = filteredStudents.Select(s => s.Id).ToList();

            var webAuthnCredentials = await _context.WebAuthnCredentials
                .AsNoTracking()
                .Where(c => c.IsActive && studentIds.Contains(c.UserId))
                .Select(c => new
                {
                    c.UserId,
                    c.Id,
                    c.DeviceName,
                    c.RegisteredAt,
                    c.LastUsedAt,
                    c.AaGuid,
                    c.BackupEligible,
                    c.BackupState,
                    c.DPoPKeyThumbprint,
                    c.RegisteredFromIp,
                    c.UserAgent,
                    c.Platform,
                    c.DeviceModel,
                    c.OsVersion,
                    c.Brand,
                    c.IsHardwareBacked,
                    c.SecurityLevel,
                })
                .ToListAsync();

            var mobileDevices = await _context.StudentDevices
                .AsNoTracking()
                .Where(d => d.IsActive && d.Platform == DevicePlatform.Mobile && studentIds.Contains(d.UserId))
                .Select(d => new
                {
                    d.UserId,
                    d.Id,
                    d.DeviceName,
                    d.RegisteredAt,
                    d.LastUsedAt,
                    d.DPoPKeyThumbprint,
                    d.RegisteredFromIp,
                    d.UserAgent,
                    d.Platform,
                    d.IsHardwareBacked,
                    d.SecurityLevel,
                    d.DeviceModel,
                    d.OsVersion,
                    d.Brand,
                })
                .ToListAsync();

            var rows = new List<StudentDeviceOverviewDto>();

            foreach (var s in filteredStudents)
            {
                var creds = webAuthnCredentials.Where(c => c.UserId == s.Id).ToList();
                var devs = mobileDevices.Where(d => d.UserId == s.Id).ToList();

                foreach (var c in creds)
                {
                    rows.Add(new StudentDeviceOverviewDto
                    {
                        UserId = s.Id,
                        FullName = s.FirstName + " " + s.LastName,
                        StudentNumber = s.StudentNumber,
                        Email = s.Email,
                        DepartmentId = s.DepartmentId,
                        DepartmentName = s.DepartmentName,
                        HasActiveCredential = true,
                        CredentialId = c.Id,
                        DeviceName = c.DeviceName,
                        RegisteredAt = c.RegisteredAt,
                        LastUsedAt = c.LastUsedAt,
                        AaGuid = c.AaGuid,
                        BackupEligible = c.BackupEligible,
                        BackupState = c.BackupState,
                        DPoPThumbprintSuffix = c.DPoPKeyThumbprint != null
                            ? (c.DPoPKeyThumbprint.Length > 8
                                ? c.DPoPKeyThumbprint.Substring(c.DPoPKeyThumbprint.Length - 8)
                                : c.DPoPKeyThumbprint)
                            : null,
                        RegisteredFromIp = c.RegisteredFromIp,
                        UserAgent = c.UserAgent,
                        Platform = c.Platform.ToString(),
                        IsHardwareBacked = c.IsHardwareBacked,
                        SecurityLevel = c.SecurityLevel,
                        DeviceModel = c.DeviceModel,
                        OsVersion = c.OsVersion,
                        Brand = c.Brand,
                    });
                }

                foreach (var d in devs)
                {
                    rows.Add(new StudentDeviceOverviewDto
                    {
                        UserId = s.Id,
                        FullName = s.FirstName + " " + s.LastName,
                        StudentNumber = s.StudentNumber,
                        Email = s.Email,
                        DepartmentId = s.DepartmentId,
                        DepartmentName = s.DepartmentName,
                        HasActiveCredential = true,
                        CredentialId = d.Id,
                        DeviceName = d.DeviceName,
                        RegisteredAt = d.RegisteredAt,
                        LastUsedAt = d.LastUsedAt,
                        AaGuid = null,
                        BackupEligible = null,
                        BackupState = null,
                        DPoPThumbprintSuffix = d.DPoPKeyThumbprint != null
                            ? (d.DPoPKeyThumbprint.Length > 8
                                ? d.DPoPKeyThumbprint.Substring(d.DPoPKeyThumbprint.Length - 8)
                                : d.DPoPKeyThumbprint)
                            : null,
                        RegisteredFromIp = d.RegisteredFromIp,
                        UserAgent = d.UserAgent,
                        Platform = d.Platform.ToString(),
                        IsHardwareBacked = d.IsHardwareBacked,
                        SecurityLevel = d.SecurityLevel,
                        DeviceModel = d.DeviceModel,
                        OsVersion = d.OsVersion,
                        Brand = d.Brand,
                    });
                }

                if (creds.Count == 0 && devs.Count == 0)
                {
                    rows.Add(new StudentDeviceOverviewDto
                    {
                        UserId = s.Id,
                        FullName = s.FirstName + " " + s.LastName,
                        StudentNumber = s.StudentNumber,
                        Email = s.Email,
                        DepartmentId = s.DepartmentId,
                        DepartmentName = s.DepartmentName,
                        HasActiveCredential = false,
                    });
                }
            }

            if (hasDevice == true)
            {
                rows = rows.Where(r => r.HasActiveCredential).ToList();
            }
            else if (hasDevice == false)
            {
                rows = rows.Where(r => !r.HasActiveCredential).ToList();
            }

            rows = rows
                .OrderBy(r => r.FullName)
                .ThenByDescending(r => r.LastUsedAt ?? DateTime.MinValue)
                .ToList();

            var totalCount = rows.Count;

            var pagedRows = rows
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToList();

            return new StudentDeviceOverviewListDto
            {
                Students = pagedRows,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
            };
        }

        #endregion

        #region Device Label Helper

        private static string? FormatDeviceLabel(string? deviceName, string? userAgent)
        {
            if (!string.IsNullOrWhiteSpace(deviceName))
                return deviceName;

            if (string.IsNullOrWhiteSpace(userAgent))
                return null;

            string browser;
            if (userAgent.Contains("Edg/") || userAgent.Contains("Edge/")) browser = "Edge";
            else if (userAgent.Contains("OPR/") || userAgent.Contains("Opera/")) browser = "Opera";
            else if (userAgent.Contains("Firefox/")) browser = "Firefox";
            else if (userAgent.Contains("Chrome/")) browser = "Chrome";
            else if (userAgent.Contains("Safari/")) browser = "Safari";
            else browser = "TarayÄ±cÄ±";

            string os;
            if (userAgent.Contains("Windows")) os = "Windows";
            else if (userAgent.Contains("Mac OS") || userAgent.Contains("Macintosh")) os = "macOS";
            else if (userAgent.Contains("Android")) os = "Android";
            else if (userAgent.Contains("iPhone") || userAgent.Contains("iPad") || userAgent.Contains("iOS")) os = "iOS";
            else if (userAgent.Contains("Linux")) os = "Linux";
            else os = "Bilinmeyen";

            return $"{browser} - {os}";
        }

        #endregion
    }
}
