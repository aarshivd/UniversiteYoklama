using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class RefreshTokenIssueResult
    {
        public required string Token { get; init; }
        public required Guid FamilyId { get; init; }
        public required DateTime ExpiresAt { get; init; }
    }

    public class RefreshTokenValidationResult
    {
        public bool IsValid { get; init; }
        public string? Error { get; init; }
        public string? NewToken { get; init; }
        public Guid? NewFamilyId { get; init; }
        public DateTime? NewExpiresAt { get; init; }
        public User? User { get; init; }
    }

    public interface IRefreshTokenService
    {
        Task<RefreshTokenIssueResult> IssueAsync(int userId, string dpopThumbprint, string? ip);

        Task<RefreshTokenValidationResult> ValidateAndRotateAsync(string token, string dpopThumbprint, string? ip);

        Task RevokeFamilyAsync(Guid familyId, string reason);

        Task RevokeAllForUserAsync(int userId, string reason);

        Task<int> CleanupExpiredAsync();
    }
}
