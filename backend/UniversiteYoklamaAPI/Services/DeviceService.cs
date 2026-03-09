using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// Cihaz yönetimi servisi implementasyonu
    /// GÜVENLİK KRİTİK: Ham fingerprint asla saklanmaz veya loglanmaz!
    /// </summary>
    public class DeviceService : IDeviceService
    {
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly ILogger<DeviceService> _logger;
        private readonly IEmailService _emailService;
        private readonly string _deviceHashSalt;

        public DeviceService(
            ApplicationDbContext context,
            IConfiguration configuration,
            ILogger<DeviceService> logger,
            IEmailService emailService,
            IWebHostEnvironment environment)
        {
            _context = context;
            _configuration = configuration;
            _logger = logger;
            _emailService = emailService;

            // ✅ SECURITY FIX #10: Read device hash salt from environment variable
            _deviceHashSalt = Environment.GetEnvironmentVariable("DEVICE_HASH_SALT") ?? "";

            // Fallback to config only in development
            if (string.IsNullOrEmpty(_deviceHashSalt))
            {
                if (environment.IsDevelopment())
                {
                    _deviceHashSalt = _configuration["DeviceSettings:HashSalt"] ?? "";
                    if (!string.IsNullOrEmpty(_deviceHashSalt))
                    {
                        _logger.LogWarning("⚠️  WARNING: Using device hash salt from appsettings.json (Development only)");
                    }
                }
            }

            if (string.IsNullOrEmpty(_deviceHashSalt))
            {
                throw new InvalidOperationException(
                    "Device hash salt not configured. Set DEVICE_HASH_SALT environment variable or configure in appsettings.json (development only)");
            }

            // Validate salt length (minimum 32 characters for security)
            if (_deviceHashSalt.Length < 32)
            {
                throw new InvalidOperationException(
                    "Device hash salt must be at least 32 characters long for security");
            }
        }

        #region Device Hashing & Validation

        /// <summary>
        /// Fingerprint'i güvenli şekilde hash'ler
        /// Format: BASE64(SHA256(salt + ":" + fingerprint))
        /// </summary>
        public string HashFingerprint(string fingerprint)
        {
            if (string.IsNullOrWhiteSpace(fingerprint))
                throw new ArgumentException("Fingerprint cannot be empty", nameof(fingerprint));

            var dataToHash = $"{_deviceHashSalt}:{fingerprint}";
            using var sha256 = SHA256.Create();
            var hashBytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(dataToHash));
            return Convert.ToBase64String(hashBytes);
        }

        /// <summary>
        /// Fingerprint'in saklanan hash ile eşleşip eşleşmediğini kontrol eder
        /// Constant-time comparison kullanır (timing attack koruması)
        /// </summary>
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

        public async Task<StudentDevice?> GetActiveDeviceAsync(int userId)
        {
            return await _context.StudentDevices
                .FirstOrDefaultAsync(d => d.UserId == userId && d.IsActive);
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
            string? ipAddress)
        {
            var deviceHash = HashFingerprint(fingerprint);

            // Önce mevcut aktif cihazları pasifleştir (olmamalı ama güvenlik için)
            var existingDevices = await _context.StudentDevices
                .Where(d => d.UserId == userId && d.IsActive)
                .ToListAsync();

            foreach (var device in existingDevices)
            {
                device.IsActive = false;
                device.DeactivatedAt = DateTime.UtcNow;
                device.DeactivationReason = "Yeni cihaz kaydı yapıldı";
            }

            var newDevice = new StudentDevice
            {
                UserId = userId,
                DeviceHash = deviceHash,
                DeviceName = deviceName,
                UserAgent = userAgent,
                RegisteredFromIp = ipAddress,
                RegisteredAt = DateTime.UtcNow,
                LastUsedAt = DateTime.UtcNow,
                IsActive = true
            };

            _context.StudentDevices.Add(newDevice);
            await _context.SaveChangesAsync();

            // Audit log
            await LogAuditAsync(
                AuditActions.DeviceRegistered,
                userId,
                JsonSerializer.Serialize(new { deviceName, hasUserAgent = !string.IsNullOrEmpty(userAgent) }),
                ipAddress,
                userAgent,
                "/api/auth/login",
                true,
                null,
                deviceHash);

            _logger.LogInformation("Device registered for user {UserId}", userId);
            return newDevice;
        }

        public async Task UpdateLastUsedAsync(int deviceId)
        {
            var device = await _context.StudentDevices.FindAsync(deviceId);
            if (device != null)
            {
                device.LastUsedAt = DateTime.UtcNow;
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
            string? userAgent)
        {
            // WebAuthn mimarisinde fingerprint opsiyoneldir:
            // Yeni cihaz, onay sonrası biyometrik kayıt ile kaydedilir
            var newDeviceHash = !string.IsNullOrWhiteSpace(newFingerprint) 
                ? HashFingerprint(newFingerprint) 
                : null;
            var activeDevice = await GetActiveDeviceAsync(userId);

            if (activeDevice == null)
                throw new InvalidOperationException("Aktif cihaz bulunamadı");

            // Mevcut bekleyen talep var mı kontrol et
            var existingPending = await GetPendingChangeRequestAsync(userId);
            if (existingPending != null)
                throw new InvalidOperationException("Zaten bekleyen bir cihaz değişiklik talebiniz var");

            // Rate limit kontrolü
            var maxPerMonth = _configuration.GetValue<int>("DeviceSettings:MaxChangeRequestsPerMonth", 2);
            if (!await CanCreateChangeRequestAsync(userId, maxPerMonth))
                throw new InvalidOperationException($"Aylık cihaz değişiklik talep limitinizi ({maxPerMonth}) aştınız");

            // Approval token oluştur
            var approvalToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
            var tokenExpiryMinutes = _configuration.GetValue<int>("DeviceSettings:ApprovalTokenExpiryMinutes", 10);

            var request = new DeviceChangeRequest
            {
                UserId = userId,
                OldDeviceHash = activeDevice.DeviceHash,
                NewDeviceHash = newDeviceHash,
                NewDeviceName = newDeviceName,
                Reason = reason,
                RequestedAt = DateTime.UtcNow,
                Status = DeviceChangeStatus.Pending,
                RequestedFromIp = ipAddress,
                RequestedUserAgent = userAgent,
                ApprovalToken = approvalToken,
                ApprovalTokenExpiry = DateTime.UtcNow.AddMinutes(tokenExpiryMinutes)
            };

            _context.DeviceChangeRequests.Add(request);
            await _context.SaveChangesAsync();

            // Audit log
            await LogAuditAsync(
                AuditActions.DeviceChangeRequested,
                userId,
                JsonSerializer.Serialize(new { requestId = request.Id, reason }),
                ipAddress,
                userAgent,
                "/api/devices/requests",
                true,
                null,
                newDeviceHash);

            // Öğrenciye email gönder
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
                    Status = r.Status,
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

                // WebAuthn credential'ı deaktive et (yeni cihaz, giriş sırasında kaydedilir)
                var activeCredential = await _context.WebAuthnCredentials
                    .FirstOrDefaultAsync(c => c.UserId == request.UserId && c.IsActive);

                if (activeCredential != null)
                {
                    activeCredential.IsActive = false;
                    _logger.LogInformation(
                        "WebAuthn credential deactivated for user {UserId} via device change approval (Request #{RequestId})",
                        request.UserId, request.Id);
                }

                // Eski StudentDevice'ı da pasifleştir (varsa, geriye uyumluluk)
                var oldDevice = await _context.StudentDevices
                    .FirstOrDefaultAsync(d => d.UserId == request.UserId && d.IsActive);

                if (oldDevice != null)
                {
                    oldDevice.IsActive = false;
                    oldDevice.DeactivatedAt = DateTime.UtcNow;
                    oldDevice.DeactivatedBy = adminId;
                    oldDevice.DeactivationReason = $"Cihaz değişiklik talebi onaylandı (Talep #{request.Id})";
                }

                // Talebi güncelle
                request.Status = DeviceChangeStatus.Approved;
                request.ProcessedAt = DateTime.UtcNow;
                request.ProcessedBy = adminId;
                request.AdminNotes = adminNotes;

                // Token versiyonunu artır (tüm eski tokenları geçersiz kıl)
                await IncrementTokenVersionAsync(request.UserId);

                await _context.SaveChangesAsync();

                // Audit log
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

                // Öğrenciye email gönder
                if (request.User != null)
                {
                    await SendDeviceChangeApprovedEmailAsync(request.User.Email, request.User.FirstName);
                }

                _logger.LogInformation("Device change request approved: {RequestId} by admin {AdminId}", requestId, adminId);
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error approving device change request {RequestId}", requestId);
                throw;
            }
        }

        public async Task<bool> RejectChangeRequestAsync(int requestId, int adminId, string reason, string? adminNotes = null, string? ipAddress = null, string? userAgent = null)
        {
            var request = await _context.DeviceChangeRequests
                .Include(r => r.User)
                .FirstOrDefaultAsync(r => r.Id == requestId);

            if (request == null || request.Status != DeviceChangeStatus.Pending)
                return false;

            request.Status = DeviceChangeStatus.Rejected;
            request.ProcessedAt = DateTime.UtcNow;
            request.ProcessedBy = adminId;
            request.AdminNotes = !string.IsNullOrEmpty(adminNotes) ? $"{reason}\n\n{adminNotes}" : reason;

            await _context.SaveChangesAsync();

            // Audit log
            await LogAuditAsync(
                AuditActions.DeviceChangeRejected,
                adminId,
                JsonSerializer.Serialize(new { requestId, studentId = request.UserId, reason, adminNotes }),
                ipAddress,
                userAgent,
                $"/api/admin/devices/requests/{requestId}/reject",
                true);

            // Öğrenciye email gönder
            if (request.User != null)
            {
                await SendDeviceChangeRejectedEmailAsync(request.User.Email, request.User.FirstName, reason);
            }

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
            request.ProcessedAt = DateTime.UtcNow;
            request.AdminNotes = "Öğrenci tarafından iptal edildi";

            await _context.SaveChangesAsync();

            // Audit log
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
                           r.ApprovalTokenExpiry < DateTime.UtcNow)
                .ToListAsync();

            foreach (var request in expiredRequests)
            {
                request.Status = DeviceChangeStatus.Expired;
                request.ProcessedAt = DateTime.UtcNow;
                request.AdminNotes = "Talep süresi doldu";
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

        private async Task<DeviceChangeRequestListDto> GetRequestListAsync(IQueryable<DeviceChangeRequest> query, int page, int pageSize)
        {
            var totalCount = await query.CountAsync();
            
            var requests = await query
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
                    OldDeviceHashSuffix = r.OldDeviceHash.Length > 8 ? r.OldDeviceHash.Substring(r.OldDeviceHash.Length - 8) : r.OldDeviceHash,
                    NewDeviceHashSuffix = r.NewDeviceHash.Length > 8 ? r.NewDeviceHash.Substring(r.NewDeviceHash.Length - 8) : r.NewDeviceHash,
                    NewDeviceName = r.NewDeviceName,
                    Reason = r.Reason,
                    RequestedAt = r.RequestedAt,
                    Status = r.Status,
                    ProcessedAt = r.ProcessedAt,
                    ProcessedByName = r.Processor != null ? $"{r.Processor.FirstName} {r.Processor.LastName}" : null,
                    AdminNotes = r.AdminNotes,
                    RequestedFromIp = r.RequestedFromIp
                })
                .ToListAsync();

            return new DeviceChangeRequestListDto
            {
                Requests = requests,
                TotalCount = totalCount,
                PendingCount = totalCount // Zaten pending filtrelenmiş
            };
        }

        public async Task<DeviceChangeRequestDto?> GetChangeRequestByIdAsync(int requestId)
        {
            return await _context.DeviceChangeRequests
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
                    OldDeviceHashSuffix = r.OldDeviceHash.Length > 8 ? r.OldDeviceHash.Substring(r.OldDeviceHash.Length - 8) : r.OldDeviceHash,
                    NewDeviceHashSuffix = r.NewDeviceHash.Length > 8 ? r.NewDeviceHash.Substring(r.NewDeviceHash.Length - 8) : r.NewDeviceHash,
                    NewDeviceName = r.NewDeviceName,
                    Reason = r.Reason,
                    RequestedAt = r.RequestedAt,
                    Status = r.Status,
                    ProcessedAt = r.ProcessedAt,
                    ProcessedByName = r.Processor != null ? $"{r.Processor.FirstName} {r.Processor.LastName}" : null,
                    AdminNotes = r.AdminNotes,
                    RequestedFromIp = r.RequestedFromIp
                })
                .FirstOrDefaultAsync();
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
                    DeactivationReason = d.DeactivationReason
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
                    DeactivationReason = d.DeactivationReason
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

            // AlfaAdmin tüm öğrencilere erişebilir
            if (role == UserRoles.AlfaAdmin)
                return true;

            // SuperAdmin kendi fakültesindeki öğrencilere erişebilir
            if (role == UserRoles.SuperAdmin && facultyId.HasValue)
                return student.FacultyId == facultyId.Value;

            // Admin kendi bölümündeki öğrencilere erişebilir
            if (role == UserRoles.Admin && departmentId.HasValue)
                return student.DepartmentId == departmentId.Value;

            return false;
        }

        public async Task<bool> DeactivateDeviceByAdminAsync(int deviceId, int studentId, int adminId, string reason, string? ipAddress = null, string? userAgent = null)
        {
            var device = await _context.StudentDevices
                .FirstOrDefaultAsync(d => d.Id == deviceId && d.UserId == studentId);

            if (device == null || !device.IsActive)
                return false;

            device.IsActive = false;
            device.DeactivatedAt = DateTime.UtcNow;
            device.DeactivatedBy = adminId;
            device.DeactivationReason = reason;

            // Token versiyonunu artır
            await IncrementTokenVersionAsync(device.UserId);

            await _context.SaveChangesAsync();

            // Audit log
            await LogAuditAsync(
                AuditActions.DeviceDeactivated,
                adminId,
                JsonSerializer.Serialize(new { deviceId, studentId, reason }),
                ipAddress,
                userAgent,
                $"/api/admin/devices/students/{studentId}/devices/{deviceId}/deactivate",
                true,
                null,
                device.DeviceHash);

            _logger.LogInformation("Device {DeviceId} for student {StudentId} deactivated by admin {AdminId}",
                deviceId, studentId, adminId);
            return true;
        }

        public async Task<bool> DeactivateDeviceAsync(int deviceId, int adminId, string reason)
        {
            var device = await _context.StudentDevices.FindAsync(deviceId);
            if (device == null || !device.IsActive)
                return false;

            device.IsActive = false;
            device.DeactivatedAt = DateTime.UtcNow;
            device.DeactivatedBy = adminId;
            device.DeactivationReason = reason;

            // Token versiyonunu artır
            await IncrementTokenVersionAsync(device.UserId);

            await _context.SaveChangesAsync();

            // Audit log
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

            _logger.LogInformation("Device {DeviceId} deactivated by admin {AdminId}", deviceId, adminId);
            return true;
        }

        public async Task<int> PurgeOldInactiveDevicesAsync(int monthsOld = 6)
        {
            var cutoffDate = DateTime.UtcNow.AddMonths(-monthsOld);
            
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
                user.LastTokenVersionUpdate = DateTime.UtcNow;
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

        #region Rate Limiting

        public async Task<int> GetMonthlyChangeRequestCountAsync(int userId)
        {
            var startOfMonth = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1);
            
            return await _context.DeviceChangeRequests
                .CountAsync(r => r.UserId == userId && r.RequestedAt >= startOfMonth);
        }

        public async Task<bool> CanCreateChangeRequestAsync(int userId, int maxPerMonth = 2)
        {
            var count = await GetMonthlyChangeRequestCountAsync(userId);
            return count < maxPerMonth;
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

            var last24Hours = DateTime.UtcNow.AddHours(-24);
            var last7Days = DateTime.UtcNow.AddDays(-7);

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
            var last24Hours = DateTime.UtcNow.AddHours(-24);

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
            string? deviceHash = null)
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
                    CreatedAt = DateTime.UtcNow,
                    DeviceHash = deviceHash
                };

                _context.AuditLogs.Add(auditLog);
                await _context.SaveChangesAsync();
            }
            catch (Exception ex)
            {
                // Audit log hatası ana işlemi engellemeyecek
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

            // User ID filter
            if (filter.UserId.HasValue)
                query = query.Where(a => a.UserId == filter.UserId);

            // Department filter
            if (filter.DepartmentId.HasValue)
                query = query.Where(a => a.User != null && a.User.DepartmentId == filter.DepartmentId);

            // Faculty filter
            if (filter.FacultyId.HasValue)
                query = query.Where(a => a.User != null && a.User.FacultyId == filter.FacultyId);

            // Action filter
            if (!string.IsNullOrEmpty(filter.Action))
                query = query.Where(a => a.Action == filter.Action);

            // Date range filter
            if (filter.StartDate.HasValue)
                query = query.Where(a => a.CreatedAt >= filter.StartDate);

            if (filter.EndDate.HasValue)
                query = query.Where(a => a.CreatedAt <= filter.EndDate);

            // Success filter
            if (filter.IsSuccess.HasValue)
                query = query.Where(a => a.IsSuccess == filter.IsSuccess);

            // Search term filter (email, name, details)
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
            var subject = "MTÜ Yoklama - Cihaz Değişiklik Talebi Oluşturuldu";
            var body = $@"
                <html>
                <body style='font-family: Arial, sans-serif; padding: 20px;'>
                    <div style='max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 30px; border-radius: 10px;'>
                        <h2 style='color: #1e40af; text-align: center;'>Malatya Turgut Özal Üniversitesi</h2>
                        <h3 style='color: #374151; text-align: center;'>Cihaz Değişiklik Talebi</h3>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #374151; font-size: 16px;'>Merhaba {firstName},</p>
                        <p style='color: #374151; font-size: 16px;'>
                            Cihaz değişiklik talebiniz başarıyla oluşturuldu. Talep numaranız: <strong>#{requestId}</strong>
                        </p>
                        <div style='background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;'>
                            <p style='color: #92400e; font-size: 14px; margin: 0;'>
                                <strong>⏳ Bekleniyor:</strong> Talebiniz bölüm yöneticiniz tarafından incelenmektedir.
                                Onay veya red durumunda email ile bilgilendirileceksiniz.
                            </p>
                        </div>
                        <p style='color: #6b7280; font-size: 14px;'>
                            Talebiniz onaylanana kadar yalnızca mevcut cihazınızdan giriş yapabilirsiniz.
                        </p>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #9ca3af; font-size: 12px; text-align: center;'>
                            © 2024 Malatya Turgut Özal Üniversitesi - Bilgi İşlem Daire Başkanlığı
                        </p>
                    </div>
                </body>
                </html>";

            await _emailService.SendEmailAsync(toEmail, subject, body);
        }

        private async Task SendDeviceChangeApprovedEmailAsync(string toEmail, string firstName)
        {
            var subject = "MTÜ Yoklama - Cihaz Değişiklik Talebi Onaylandı";
            var body = $@"
                <html>
                <body style='font-family: Arial, sans-serif; padding: 20px;'>
                    <div style='max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 30px; border-radius: 10px;'>
                        <h2 style='color: #1e40af; text-align: center;'>Malatya Turgut Özal Üniversitesi</h2>
                        <h3 style='color: #374151; text-align: center;'>Cihaz Değişikliği Onaylandı</h3>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #374151; font-size: 16px;'>Merhaba {firstName},</p>
                        <div style='background-color: #d1fae5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;'>
                            <p style='color: #065f46; font-size: 14px; margin: 0;'>
                                <strong>✓ Onaylandı:</strong> Cihaz değişiklik talebiniz onaylanmıştır!
                            </p>
                        </div>
                        <p style='color: #374151; font-size: 16px;'>
                            Artık yeni cihazınızdan sisteme giriş yapabilirsiniz.
                        </p>
                        <div style='background-color: #fee2e2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0;'>
                            <p style='color: #991b1b; font-size: 14px; margin: 0;'>
                                <strong>⚠️ Önemli:</strong> Eski cihazınızdaki tüm oturumlarınız sonlandırılmıştır.
                                Eski cihazdan giriş yapamazsınız.
                            </p>
                        </div>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #9ca3af; font-size: 12px; text-align: center;'>
                            © 2024 Malatya Turgut Özal Üniversitesi - Bilgi İşlem Daire Başkanlığı
                        </p>
                    </div>
                </body>
                </html>";

            await _emailService.SendEmailAsync(toEmail, subject, body);
        }

        private async Task SendDeviceChangeRejectedEmailAsync(string toEmail, string firstName, string reason)
        {
            var subject = "MTÜ Yoklama - Cihaz Değişiklik Talebi Reddedildi";
            var body = $@"
                <html>
                <body style='font-family: Arial, sans-serif; padding: 20px;'>
                    <div style='max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 30px; border-radius: 10px;'>
                        <h2 style='color: #1e40af; text-align: center;'>Malatya Turgut Özal Üniversitesi</h2>
                        <h3 style='color: #374151; text-align: center;'>Cihaz Değişikliği Reddedildi</h3>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #374151; font-size: 16px;'>Merhaba {firstName},</p>
                        <div style='background-color: #fee2e2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0;'>
                            <p style='color: #991b1b; font-size: 14px; margin: 0;'>
                                <strong>✗ Reddedildi:</strong> Cihaz değişiklik talebiniz reddedilmiştir.
                            </p>
                        </div>
                        <p style='color: #374151; font-size: 16px;'>
                            <strong>Red sebebi:</strong> {reason}
                        </p>
                        <p style='color: #6b7280; font-size: 14px;'>
                            Mevcut kayıtlı cihazınızdan giriş yapmaya devam edebilirsiniz.
                            Sorularınız için bölüm danışmanınıza başvurabilirsiniz.
                        </p>
                        <hr style='border: 1px solid #e5e7eb; margin: 20px 0;'>
                        <p style='color: #9ca3af; font-size: 12px; text-align: center;'>
                            © 2026 Malatya Turgut Özal Üniversitesi - Bilgi İşlem Daire Başkanlığı
                        </p>
                    </div>
                </body>
                </html>";

            await _emailService.SendEmailAsync(toEmail, subject, body);
        }

        #endregion

        #region Student Device Overview

        public async Task<StudentDeviceOverviewListDto> GetStudentsWithDeviceOverviewAsync(
            string? search, bool? hasDevice, int? departmentId, int? facultyId,
            string role, int page, int pageSize)
        {
            // Öğrencileri sorgula
            var query = _context.Users
                .AsNoTracking()
                .Where(u => u.UserType == UserRoles.Student && u.IsActive);

            // Role-bazlı filtreleme
            if (role == UserRoles.Admin && departmentId.HasValue)
            {
                query = query.Where(u => u.DepartmentId == departmentId.Value);
            }
            else if (role == UserRoles.SuperAdmin && facultyId.HasValue)
            {
                query = query.Where(u => u.FacultyId == facultyId.Value);
            }
            // AlfaAdmin: filtreleme yok (tüm sistem)

            // Bölüm filtresi (ek)
            if (departmentId.HasValue && role != UserRoles.Admin) // Admin zaten bölüme kısıtlı
            {
                query = query.Where(u => u.DepartmentId == departmentId.Value);
            }

            // Arama
            if (!string.IsNullOrWhiteSpace(search))
            {
                var searchLower = search.ToLower();
                query = query.Where(u =>
                    (u.FirstName + " " + u.LastName).ToLower().Contains(searchLower) ||
                    (u.StudentNumber != null && u.StudentNumber.ToLower().Contains(searchLower)) ||
                    u.Email.ToLower().Contains(searchLower));
            }

            // LEFT JOIN ile WebAuthn credential bilgisi
            var joinedQuery = query
                .GroupJoin(
                    _context.WebAuthnCredentials.Where(c => c.IsActive),
                    u => u.Id,
                    c => c.UserId,
                    (u, credentials) => new { User = u, Credentials = credentials })
                .SelectMany(
                    x => x.Credentials.DefaultIfEmpty(),
                    (x, credential) => new { x.User, Credential = credential });

            // Cihaz durumu filtresi
            if (hasDevice == true)
            {
                joinedQuery = joinedQuery.Where(x => x.Credential != null);
            }
            else if (hasDevice == false)
            {
                joinedQuery = joinedQuery.Where(x => x.Credential == null);
            }

            // Toplam sayı
            var totalCount = await joinedQuery.CountAsync();

            // Sayfalama ve projeksiyon
            var students = await joinedQuery
                .OrderBy(x => x.User.FirstName)
                .ThenBy(x => x.User.LastName)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(x => new StudentDeviceOverviewDto
                {
                    UserId = x.User.Id,
                    FullName = x.User.FirstName + " " + x.User.LastName,
                    StudentNumber = x.User.StudentNumber,
                    Email = x.User.Email,
                    DepartmentId = x.User.DepartmentId,
                    DepartmentName = x.User.Department != null ? x.User.Department.Name : null,
                    HasActiveCredential = x.Credential != null,
                    CredentialId = x.Credential != null ? x.Credential.Id : (int?)null,
                    DeviceName = x.Credential != null ? x.Credential.DeviceName : null,
                    RegisteredAt = x.Credential != null ? x.Credential.RegisteredAt : (DateTime?)null,
                    LastUsedAt = x.Credential != null ? x.Credential.LastUsedAt : (DateTime?)null,
                    AaGuid = x.Credential != null ? x.Credential.AaGuid : (Guid?)null,
                    BackupEligible = x.Credential != null ? x.Credential.BackupEligible : (bool?)null,
                    BackupState = x.Credential != null ? x.Credential.BackupState : (bool?)null,
                    DPoPThumbprintSuffix = x.Credential != null && x.Credential.DPoPKeyThumbprint != null
                        ? (x.Credential.DPoPKeyThumbprint.Length > 8
                            ? x.Credential.DPoPKeyThumbprint.Substring(x.Credential.DPoPKeyThumbprint.Length - 8)
                            : x.Credential.DPoPKeyThumbprint)
                        : null,
                    RegisteredFromIp = x.Credential != null ? x.Credential.RegisteredFromIp : null,
                    UserAgent = x.Credential != null ? x.Credential.UserAgent : null,
                })
                .ToListAsync();

            return new StudentDeviceOverviewListDto
            {
                Students = students,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
            };
        }

        #endregion
    }
}