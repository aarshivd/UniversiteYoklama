using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class RefreshTokenService : IRefreshTokenService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<RefreshTokenService> _logger;
        private static readonly TimeSpan TokenLifetime = TimeSpan.FromDays(7);
        private const int TokenByteLength = 64;

        public RefreshTokenService(ApplicationDbContext context, ILogger<RefreshTokenService> logger)
        {
            _context = context;
            _logger = logger;
        }

        public async Task<RefreshTokenIssueResult> IssueAsync(int userId, string dpopThumbprint, string? ip)
        {
            if (string.IsNullOrEmpty(dpopThumbprint))
                throw new ArgumentException("DPoP thumbprint zorunlu.", nameof(dpopThumbprint));

            var (raw, hash) = GenerateTokenPair();
            var familyId = Guid.NewGuid();
            var expiresAt = DateTime.UtcNow.Add(TokenLifetime);

            _context.RefreshTokens.Add(new RefreshToken
            {
                TokenHash = hash,
                FamilyId = familyId,
                UserId = userId,
                DPoPThumbprint = dpopThumbprint,
                ExpiresAt = expiresAt,
                CreatedFromIp = ip,
            });
            await _context.SaveChangesAsync();

            return new RefreshTokenIssueResult
            {
                Token = raw,
                FamilyId = familyId,
                ExpiresAt = expiresAt,
            };
        }

        public async Task<RefreshTokenValidationResult> ValidateAndRotateAsync(
            string token, string dpopThumbprint, string? ip)
        {
            if (string.IsNullOrEmpty(token))
                return new RefreshTokenValidationResult { IsValid = false, Error = "Refresh token bulunamadı." };

            var hash = HashToken(token);
            var existing = await _context.RefreshTokens
                .Include(r => r.User)
                .FirstOrDefaultAsync(r => r.TokenHash == hash);

            if (existing == null)
            {
                _logger.LogWarning("Refresh token unknown hash. Possible reuse or forged.");
                return new RefreshTokenValidationResult { IsValid = false, Error = "Geçersiz refresh token." };
            }

            if (existing.RevokedAt != null)
            {
                _logger.LogWarning("Refresh token reuse detected. Revoking family {FamilyId}.", existing.FamilyId);
                await RevokeFamilyAsync(existing.FamilyId, "reuse_detected");
                if (existing.User != null)
                {
                    existing.User.TokenVersion = (existing.User.TokenVersion + 1) % int.MaxValue;
                    await _context.SaveChangesAsync();
                }
                return new RefreshTokenValidationResult { IsValid = false, Error = "Refresh token reuse tespit edildi, tüm oturum kapatıldı." };
            }

            if (existing.UsedAt != null)
            {
                _logger.LogWarning("Refresh token already used. Revoking family {FamilyId}.", existing.FamilyId);
                await RevokeFamilyAsync(existing.FamilyId, "reuse_after_used");
                return new RefreshTokenValidationResult { IsValid = false, Error = "Refresh token zaten kullanılmış." };
            }

            if (existing.ExpiresAt < DateTime.UtcNow)
            {
                return new RefreshTokenValidationResult { IsValid = false, Error = "Refresh token süresi dolmuş." };
            }

            if (!string.Equals(existing.DPoPThumbprint, dpopThumbprint, StringComparison.Ordinal))
            {
                _logger.LogWarning(
                    "Refresh token DPoP thumbprint mismatch. Expected={Expected}, Got={Got}",
                    existing.DPoPThumbprint.AsSpan(0, Math.Min(8, existing.DPoPThumbprint.Length)).ToString(),
                    dpopThumbprint.AsSpan(0, Math.Min(8, dpopThumbprint.Length)).ToString());
                await RevokeFamilyAsync(existing.FamilyId, "dpop_thumbprint_mismatch");
                return new RefreshTokenValidationResult { IsValid = false, Error = "Cihaz anahtarı eşleşmiyor." };
            }

            if (existing.User == null || !existing.User.IsActive)
            {
                return new RefreshTokenValidationResult { IsValid = false, Error = "Kullanıcı pasif." };
            }

            var (newRaw, newHash) = GenerateTokenPair();
            var newExpiresAt = DateTime.UtcNow.Add(TokenLifetime);
            var newToken = new RefreshToken
            {
                TokenHash = newHash,
                FamilyId = existing.FamilyId,
                UserId = existing.UserId,
                DPoPThumbprint = dpopThumbprint,
                ExpiresAt = newExpiresAt,
                CreatedFromIp = ip,
            };
            _context.RefreshTokens.Add(newToken);
            await _context.SaveChangesAsync();

            existing.UsedAt = DateTime.UtcNow;
            existing.ReplacedByTokenId = newToken.Id;
            await _context.SaveChangesAsync();

            return new RefreshTokenValidationResult
            {
                IsValid = true,
                NewToken = newRaw,
                NewFamilyId = newToken.FamilyId,
                NewExpiresAt = newExpiresAt,
                User = existing.User,
            };
        }

        public async Task RevokeFamilyAsync(Guid familyId, string reason)
        {
            var now = DateTime.UtcNow;
            var tokens = await _context.RefreshTokens
                .Where(r => r.FamilyId == familyId && r.RevokedAt == null)
                .ToListAsync();
            foreach (var t in tokens)
            {
                t.RevokedAt = now;
                t.RevokedReason = reason;
                t.ReuseDetected = reason == "reuse_detected" || reason == "reuse_after_used";
            }
            await _context.SaveChangesAsync();
        }

        public async Task RevokeAllForUserAsync(int userId, string reason)
        {
            var now = DateTime.UtcNow;
            var tokens = await _context.RefreshTokens
                .Where(r => r.UserId == userId && r.RevokedAt == null)
                .ToListAsync();
            foreach (var t in tokens)
            {
                t.RevokedAt = now;
                t.RevokedReason = reason;
            }
            await _context.SaveChangesAsync();
        }

        public async Task<int> CleanupExpiredAsync()
        {
            var cutoff = DateTime.UtcNow.AddDays(-30);
            var expired = await _context.RefreshTokens
                .Where(r => r.ExpiresAt < cutoff || (r.RevokedAt != null && r.RevokedAt < cutoff))
                .ToListAsync();
            _context.RefreshTokens.RemoveRange(expired);
            await _context.SaveChangesAsync();
            return expired.Count;
        }

        private static (string raw, string hash) GenerateTokenPair()
        {
            var bytes = new byte[TokenByteLength];
            RandomNumberGenerator.Fill(bytes);
            var raw = Convert.ToBase64String(bytes)
                .Replace('+', '-')
                .Replace('/', '_')
                .TrimEnd('=');
            var hash = HashToken(raw);
            return (raw, hash);
        }

        private static string HashToken(string token)
        {
            var bytes = System.Text.Encoding.UTF8.GetBytes(token);
            var hash = SHA256.HashData(bytes);
            return Convert.ToHexString(hash);
        }
    }
}
