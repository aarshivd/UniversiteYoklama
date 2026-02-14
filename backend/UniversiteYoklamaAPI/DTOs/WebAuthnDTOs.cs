using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    // ═══════════════════════════════════════════════════════════════════════════════
    // WEBAUTHN DTOs - FIDO2 Registration & Authentication
    // ═══════════════════════════════════════════════════════════════════════════════

    // ─────────────────────────────────────────────────────────────────────────────
    // REGISTRATION DTOs
    // ─────────────────────────────────────────────────────────────────────────────

    /// <summary>
    /// Registration options isteği (authenticated - öğrenci giriş yapmış olmalı)
    /// </summary>
    public class WebAuthnRegisterOptionsRequestDto
    {
        /// <summary>
        /// Cihaz ismi (opsiyonel)
        /// </summary>
        [StringLength(200)]
        public string? DeviceName { get; set; }
    }

    /// <summary>
    /// Registration tamamlama isteği
    /// Client tarafından navigator.credentials.create() sonucu gönderilir
    /// </summary>
    public class WebAuthnRegisterCompleteDto
    {
        /// <summary>
        /// Attestation response JSON (client'tan gelen tüm response)
        /// </summary>
        [Required]
        public required string AttestationResponseJson { get; set; }

        /// <summary>
        /// Cihaz ismi
        /// </summary>
        [StringLength(200)]
        public string? DeviceName { get; set; }
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // AUTHENTICATION (LOGIN) DTOs
    // ─────────────────────────────────────────────────────────────────────────────

    /// <summary>
    /// Login options isteği (anonymous - email ile)
    /// </summary>
    public class WebAuthnLoginOptionsRequestDto
    {
        /// <summary>
        /// Kullanıcının email'i
        /// </summary>
        [Required]
        [EmailAddress]
        public required string Email { get; set; }
    }

    /// <summary>
    /// Login tamamlama isteği
    /// Client tarafından navigator.credentials.get() sonucu gönderilir
    /// </summary>
    public class WebAuthnLoginCompleteDto
    {
        /// <summary>
        /// Kullanıcının email'i
        /// </summary>
        [Required]
        [EmailAddress]
        public required string Email { get; set; }

        /// <summary>
        /// Assertion response JSON (client'tan gelen tüm response)
        /// </summary>
        [Required]
        public required string AssertionResponseJson { get; set; }
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // CREDENTIAL MANAGEMENT DTOs
    // ─────────────────────────────────────────────────────────────────────────────

    /// <summary>
    /// WebAuthn credential bilgisi (client'a döndürülür)
    /// </summary>
    public class WebAuthnCredentialDto
    {
        public int Id { get; set; }
        public string CredentialIdBase64 { get; set; } = string.Empty;
        public string? DeviceName { get; set; }
        public string CredentialType { get; set; } = "public-key";
        public string? Transports { get; set; }
        public bool IsActive { get; set; }
        public DateTime RegisteredAt { get; set; }
        public DateTime LastUsedAt { get; set; }
        public Guid AaGuid { get; set; }
    }

    /// <summary>
    /// WebAuthn credential listesi
    /// </summary>
    public class WebAuthnCredentialListDto
    {
        public List<WebAuthnCredentialDto> Credentials { get; set; } = new();
        public int TotalCount { get; set; }
        public bool HasWebAuthn { get; set; }
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // RESPONSE DTOs
    // ─────────────────────────────────────────────────────────────────────────────

    /// <summary>
    /// WebAuthn options response (registration veya authentication)
    /// Fido2 kütüphanesinin ürettiği options JSON'ı wrap eder
    /// </summary>
    public class WebAuthnOptionsResponseDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }

        /// <summary>
        /// Fido2 options JSON (CredentialCreateOptions veya AssertionOptions)
        /// Frontend bu JSON'ı parse edip navigator.credentials.create/get'e verir
        /// </summary>
        public string? OptionsJson { get; set; }
    }

    /// <summary>
    /// WebAuthn registration/authentication tamamlama response
    /// </summary>
    public class WebAuthnResultDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }

        /// <summary>
        /// Başarılı login sonrası JWT token (sadece authentication complete'te)
        /// </summary>
        public string? Token { get; set; }

        /// <summary>
        /// Kullanıcı bilgisi (sadece authentication complete'te)
        /// </summary>
        public UserDto? User { get; set; }

        /// <summary>
        /// Kayıt edilen credential bilgisi (sadece registration complete'te)
        /// </summary>
        public WebAuthnCredentialDto? Credential { get; set; }
    }
}
