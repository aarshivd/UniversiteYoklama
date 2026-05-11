using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public interface IAttestationService
    {
        string IssueChallenge(int userId);

        bool TryConsumeChallenge(int userId, string challenge);

        Task<AttestationValidationResult> ValidateAndroidAsync(string pemChain, byte[] expectedChallenge);

        Task<AttestationValidationResult> ValidateIosAsync(string attestationCBORB64, string keyId, byte[] expectedChallenge);
    }

    public class AttestationValidationResult
    {
        public bool IsValid { get; init; }
        public string? Error { get; init; }
        public string? SecurityLevel { get; init; }

        public static AttestationValidationResult Success(string securityLevel) =>
            new() { IsValid = true, SecurityLevel = securityLevel };

        public static AttestationValidationResult Fail(string error) =>
            new() { IsValid = false, Error = error };
    }
}
