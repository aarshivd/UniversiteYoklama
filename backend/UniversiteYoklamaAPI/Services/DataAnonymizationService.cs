using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;

namespace UniversiteYoklamaAPI.Services
{
    public class DataAnonymizationService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<DataAnonymizationService> _logger;

        public DataAnonymizationService(ApplicationDbContext context, ILogger<DataAnonymizationService> logger)
        {
            _context = context;
            _logger = logger;
        }

        public async Task AnonymizeUserAsync(int userId)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
            {
                _logger.LogWarning("AnonymizeUser: user {UserId} not found", userId);
                return;
            }

            if (user.Email.EndsWith("@anonymous.local"))
            {
                _logger.LogInformation("AnonymizeUser: user {UserId} already anonymized", userId);
                return;
            }

            var anonTag = $"anon-{Math.Abs(userId.GetHashCode()):X8}";

            user.FirstName = "Anonim";
            user.LastName = anonTag;
            user.Email = $"{anonTag}@anonymous.local";
            user.StudentNumber = $"ANON-{userId}";
            user.PasswordHash = "ANONYMIZED";
            user.IsActive = false;
            user.UpdatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            user.EmailVerificationCode = null;
            user.PasswordResetToken = null;
            user.DeviceChangeVerificationCode = null;
            user.DeviceChangeVerifiedToken = null;

            await _context.StudentDevices
                .Where(d => d.UserId == userId)
                .ExecuteDeleteAsync();

            await _context.DeviceChangeRequests
                .Where(r => r.UserId == userId)
                .ExecuteDeleteAsync();

            await _context.AttendanceRecords
                .Where(ar => ar.StudentId == userId)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(ar => ar.LocationLatitude, (decimal?)null)
                    .SetProperty(ar => ar.LocationLongitude, (decimal?)null)
                    .SetProperty(ar => ar.IpAddress, (string?)null)
                    .SetProperty(ar => ar.UserAgent, (string?)null)
                    .SetProperty(ar => ar.DeviceHash, (string?)null));

            await _context.SaveChangesAsync();

            _logger.LogInformation("AnonymizeUser: user {UserId} anonymized successfully", userId);
        }
    }
}
