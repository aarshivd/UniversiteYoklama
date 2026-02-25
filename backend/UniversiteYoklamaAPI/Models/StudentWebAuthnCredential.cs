using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// WebAuthn/FIDO2 credential kaydı.
    /// Her öğrencinin bir veya daha fazla WebAuthn credential'ı olabilir.
    /// Private key cihazın TPM/Secure Enclave'inde saklanır, sunucuda SADECE public key bulunur.
    /// </summary>
    public class StudentWebAuthnCredential
    {
        [Key]
        public int Id { get; set; }

        /// <summary>
        /// Credential'ın sahibi olan öğrenci
        /// </summary>
        [Required]
        public int UserId { get; set; }

        /// <summary>
        /// WebAuthn credential ID (authenticator tarafından üretilir)
        /// Base64Url encoded olarak da saklanabilir ama byte[] daha güvenli
        /// </summary>
        [Required]
        public required byte[] CredentialId { get; set; }

        /// <summary>
        /// COSE-encoded public key
        /// Assertion doğrulama için kullanılır
        /// </summary>
        [Required]
        public required byte[] PublicKey { get; set; }

        /// <summary>
        /// Signature counter - replay/clone detection için
        /// Her başarılı authentication'da artmalı
        /// </summary>
        [Required]
        public uint SignCount { get; set; }

        /// <summary>
        /// Credential tipi (genellikle "public-key")
        /// </summary>
        [Required]
        [StringLength(32)]
        public string CredentialType { get; set; } = "public-key";

        /// <summary>
        /// Desteklenen transport'lar (JSON array)
        /// Örn: ["internal","hybrid","usb","ble","nfc"]
        /// </summary>
        [StringLength(256)]
        public string? Transports { get; set; }

        /// <summary>
        /// Authenticator Attestation GUID
        /// Authenticator modelini tanımlar
        /// </summary>
        [Required]
        public Guid AaGuid { get; set; }

        /// <summary>
        /// Kullanıcı tarafından verilen cihaz ismi
        /// Örn: "Windows Hello - Laptop", "Touch ID - MacBook"
        /// </summary>
        [StringLength(200)]
        public string? DeviceName { get; set; }

        /// <summary>
        /// Backup Eligibility flag (BE) — credential senkronize edilebilir mi?
        /// true ise synced passkey (multi-device), false ise device-bound.
        /// Synced passkey'ler reddedilir (BE=true → kayıt reddedilir).
        /// </summary>
        [Required]
        public bool BackupEligible { get; set; } = false;

        /// <summary>
        /// Backup State flag (BS) — credential şu anda senkronize mi?
        /// BE=false iken BS=true olamaz (spec ihlali).
        /// </summary>
        [Required]
        public bool BackupState { get; set; } = false;

        /// <summary>
        /// Credential aktif mi?
        /// </summary>
        [Required]
        public bool IsActive { get; set; } = true;

        /// <summary>
        /// Credential kayıt tarihi
        /// </summary>
        [Required]
        public DateTime RegisteredAt { get; set; } = DateTime.UtcNow;

        /// <summary>
        /// Son başarılı doğrulama tarihi
        /// </summary>
        [Required]
        public DateTime LastUsedAt { get; set; } = DateTime.UtcNow;

        /// <summary>
        /// Kayıt sırasındaki IP adresi (audit için)
        /// </summary>
        [StringLength(45)]
        public string? RegisteredFromIp { get; set; }

        /// <summary>
        /// Kayıt sırasındaki tarayıcı bilgisi
        /// </summary>
        [StringLength(500)]
        public string? UserAgent { get; set; }

        /// <summary>
        /// DPoP anahtar parmak izi (RFC 7638 JWK Thumbprint).
        /// Cihaz kimlik doğrulaması için kullanılır — aynı tarayıcı profilinde her zaman aynı değer.
        /// Farklı öğrencilerin aynı cihazdan kayıt olmasını server-side engeller.
        /// </summary>
        [StringLength(128)]
        public string? DPoPKeyThumbprint { get; set; }

        // Navigation Properties
        [ForeignKey("UserId")]
        public virtual User? User { get; set; }
    }
}
