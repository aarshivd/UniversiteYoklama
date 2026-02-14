using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// WebAuthn challenge geçici saklama.
    /// Registration ve authentication süreçlerinde oluşturulan challenge'lar
    /// veritabanında saklanır (in-memory DEĞİL).
    /// Kullanıldıktan sonra IsUsed=true yapılır, süresi dolanlar periyodik temizlenir.
    /// </summary>
    public class WebAuthnChallenge
    {
        [Key]
        public int Id { get; set; }

        /// <summary>
        /// Challenge'ın ait olduğu kullanıcı
        /// </summary>
        [Required]
        public int UserId { get; set; }

        /// <summary>
        /// Challenge tipi: "registration" veya "authentication"
        /// </summary>
        [Required]
        [StringLength(32)]
        public required string ChallengeType { get; set; }

        /// <summary>
        /// Fido2 options JSON (CredentialCreateOptions veya AssertionOptions)
        /// Tüm challenge verisi burada saklanır
        /// </summary>
        [Required]
        public required string ChallengeJson { get; set; }

        /// <summary>
        /// Challenge oluşturulma zamanı
        /// </summary>
        [Required]
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        /// <summary>
        /// Challenge son kullanma zamanı (varsayılan 5 dakika)
        /// </summary>
        [Required]
        public DateTime ExpiresAt { get; set; }

        /// <summary>
        /// Challenge kullanıldı mı? (replay attack koruması)
        /// </summary>
        [Required]
        public bool IsUsed { get; set; } = false;

        // Navigation Properties
        [ForeignKey("UserId")]
        public virtual User? User { get; set; }
    }
}
