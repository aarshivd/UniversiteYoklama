using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// WebAuthn/FIDO2 servis arayüzü
    /// Hardware-backed cihaz doğrulama (TPM/Secure Enclave)
    /// Zero Trust: WebAuthn tek ve zorunlu cihaz bağlama mekanizması
    /// </summary>
    public interface IWebAuthnService
    {
        // ==================== Registration (Authenticated) ====================

        /// <summary>
        /// Registration options oluşturur (challenge dahil)
        /// Challenge veritabanında saklanır
        /// </summary>
        Task<WebAuthnOptionsResponseDto> GetRegistrationOptionsAsync(int userId, string? deviceName, string? ipAddress, string? userAgent);

        /// <summary>
        /// Registration tamamlar - attestation doğrular ve credential kaydeder
        /// </summary>
        Task<WebAuthnResultDto> CompleteRegistrationAsync(int userId, string attestationResponseJson, string? deviceName, string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null);

        // ==================== Registration (Login Akışı — Unauthenticated) ====================

        /// <summary>
        /// Login akışı sırasında (henüz JWT yok) registration options oluşturur.
        /// Password doğrulandıktan sonra çağrılır.
        /// Challenge DB'ye kaydedilir (5dk expiry), UserId challenge'a gömülür.
        /// </summary>
        Task<WebAuthnOptionsResponseDto> GetRegistrationOptionsForLoginAsync(int userId, string email, string? ipAddress, string? userAgent);

        /// <summary>
        /// Login akışı sırasında registration tamamlar.
        /// Challenge'daki UserId'yi kullanır (şifre doğrulaması kanıtı).
        /// Tek credential kısıtlamasını enforce eder.
        /// JWT döndürür.
        /// </summary>
        Task<WebAuthnResultDto> CompleteRegistrationFromLoginAsync(string email, string attestationResponseJson, string? deviceName, string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null);

        // ==================== Authentication (Login) ====================

        /// <summary>
        /// Authentication options oluşturur (challenge dahil)
        /// Kullanıcının kayıtlı credential'larını allowCredentials olarak döndürür
        /// </summary>
        Task<WebAuthnOptionsResponseDto> GetLoginOptionsAsync(string email, string? ipAddress, string? userAgent);

        /// <summary>
        /// Authentication tamamlar - assertion doğrular
        /// Başarılı ise JWT token döndürür
        /// dpopKeyThumbprint: DPoP key thumbprint (sender-constrained token için, opsiyonel)
        /// </summary>
        Task<WebAuthnResultDto> CompleteLoginAsync(string email, string assertionResponseJson, string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null);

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

        /// <summary>
        /// Admin tarafından credential reset — aktif credential'ı deaktive eder.
        /// TokenVersion artırılır, eski JWT'ler geçersiz olur.
        /// Öğrenci bir sonraki girişte yeni cihaz kaydeder.
        /// </summary>
        Task<bool> ResetCredentialAsync(int userId, int adminUserId, string? reason);

        // ==================== Cleanup ====================

        /// <summary>
        /// Süresi dolmuş challenge'ları temizler
        /// </summary>
        Task<int> CleanupExpiredChallengesAsync();
    }
}
