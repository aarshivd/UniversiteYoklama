using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public interface IWebAuthnService
    {

        Task<WebAuthnOptionsResponseDto> GetRegistrationOptionsAsync(int userId, string? deviceName, string? ipAddress, string? userAgent, DevicePlatform platform = DevicePlatform.Web);

        Task<WebAuthnResultDto> CompleteRegistrationAsync(int userId, string attestationResponseJson, string? deviceName, string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null, DevicePlatform platform = DevicePlatform.Web, WebAuthnDeviceMetadata? metadata = null);


        Task<WebAuthnOptionsResponseDto> GetRegistrationOptionsForLoginAsync(int userId, string email, string? ipAddress, string? userAgent, DevicePlatform platform = DevicePlatform.Web);

        Task<WebAuthnResultDto> CompleteRegistrationFromLoginAsync(string email, string attestationResponseJson, string? deviceName, string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null, DevicePlatform platform = DevicePlatform.Web, WebAuthnDeviceMetadata? metadata = null);


        Task<WebAuthnOptionsResponseDto> GetLoginOptionsAsync(string email, string? ipAddress, string? userAgent);

        Task<WebAuthnResultDto> CompleteLoginAsync(string email, string assertionResponseJson, string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null);


        Task<WebAuthnCredentialListDto> GetUserCredentialsAsync(int userId);

        Task<bool> DeleteCredentialAsync(int credentialId, int userId);

        Task<bool> HasActiveCredentialAsync(int userId);

        Task<bool> ResetCredentialAsync(int userId, int adminUserId, string? reason);


        Task<int> CleanupExpiredChallengesAsync();
    }
}
