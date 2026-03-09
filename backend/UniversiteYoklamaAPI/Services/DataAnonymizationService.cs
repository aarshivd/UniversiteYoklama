using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// KVKK Madde 7: Islenmesini gerektiren sebeplerin ortadan kalkmasi halinde kisisel verilerin
    /// anonimlestirilmesini saglar. Yoklama istatistikleri korunur; kimlik bilgileri silinir.
    /// </summary>
    public class DataAnonymizationService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<DataAnonymizationService> _logger;

        public DataAnonymizationService(ApplicationDbContext context, ILogger<DataAnonymizationService> logger)
        {
            _context = context;
            _logger = logger;
        }

        /// <summary>
        /// Kullaniciyi anonimlestirir:
        /// - Ad/soyad ve e-posta silinir (anonim deger atanir)
        /// - Cihaz kayitlari (parmak izi) silinir
        /// - Konum verileri null yapilir (yoklama istatistigi korunur)
        /// - Hesap deaktive edilir
        /// </summary>
        public async Task AnonymizeUserAsync(int userId)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
            {
                _logger.LogWarning("AnonymizeUser: user {UserId} not found", userId);
                return;
            }

            // Zaten anonimlestirilmis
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
            user.UpdatedDate = DateTime.UtcNow;
            // Hassas OTP/token alanlari temizle
            user.EmailVerificationCode = null;
            user.PasswordResetToken = null;
            user.DeviceChangeVerificationCode = null;
            user.DeviceChangeVerifiedToken = null;

            // Cihaz parmak izlerini sil
            await _context.StudentDevices
                .Where(d => d.UserId == userId)
                .ExecuteDeleteAsync();

            // Cihaz degisiklik isteklerini sil
            await _context.DeviceChangeRequests
                .Where(r => r.UserId == userId)
                .ExecuteDeleteAsync();

            // Konum verilerini null yap — istatistik satirlari (IsPresent, Timestamp) korunur
            await _context.AttendanceRecords
                .Where(ar => ar.StudentId == userId)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(ar => ar.LocationLatitude, (decimal?)null)
                    .SetProperty(ar => ar.LocationLongitude, (decimal?)null));

            await _context.SaveChangesAsync();

            _logger.LogInformation("AnonymizeUser: user {UserId} anonymized successfully", userId);
        }
    }
}
