using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// WebAuthn/FIDO2 servis arayüzü
    /// Hardware-backed cihaz doğrulama (TPM/Secure Enclave)
    /// </summary>
    public interface IWebAuthnService
    {
        // ==================== Registration ====================

        /// <summary>
        /// Registration options oluşturur (challenge dahil)
        /// Challenge veritabanında saklanır
        /// </summary>
        Task<WebAuthnOptionsResponseDto> GetRegistrationOptionsAsync(int userId, string? deviceName, string? ipAddress, string? userAgent);

        /// <summary>
        /// Registration tamamlar - attestation doğrular ve credential kaydeder
        /// </summary>
        Task<WebAuthnResultDto> CompleteRegistrationAsync(int userId, string attestationResponseJson, string? deviceName, string? ipAddress, string? userAgent);

        // ==================== Authentication (Login) ====================

        /// <summary>
        /// Authentication options oluşturur (challenge dahil)
        /// Kullanıcının kayıtlı credential'larını allowCredentials olarak döndürür
        /// </summary>
        Task<WebAuthnOptionsResponseDto> GetLoginOptionsAsync(string email, string? ipAddress, string? userAgent);

        /// <summary>
        /// Authentication tamamlar - assertion doğrular
        /// Başarılı ise JWT token döndürür
        /// </summary>
        Task<WebAuthnResultDto> CompleteLoginAsync(string email, string assertionResponseJson, string? ipAddress, string? userAgent);

        // ==================== Credential Management ====================

        /// <summary>
        /// Kullanıcının WebAuthn credential'larını listeler
        /// </summary>
        Task<WebAuthnCredentialListDto> GetUserCredentialsAsync(int userId);

        /// <summary>
        /// Credential siler (soft delete - IsActive=false)
        /// </summary>
        Task<bool> DeleteCredentialAsync(int credentialId, int userId);

        /// <summary>
        /// Kullanıcının aktif WebAuthn credential'ı var mı?
        /// </summary>
        Task<bool> HasActiveCredentialAsync(int userId);

        // ==================== Cleanup ====================

        /// <summary>
        /// Süresi dolmuş challenge'ları temizler
        /// </summary>
        Task<int> CleanupExpiredChallengesAsync();
    }
}
