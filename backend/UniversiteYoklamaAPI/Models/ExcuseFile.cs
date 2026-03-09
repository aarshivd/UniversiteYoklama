using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// Mazeret başvurusuna eklenen belge
    /// Bir mazeret birden fazla belgeye sahip olabilir (max 5)
    /// Dosya içeriği veritabanında binary olarak saklanır (veri kaybı önleme)
    /// </summary>
    public class ExcuseFile
    {
        [Key]
        public int Id { get; set; }

        /// <summary>
        /// Nullable — upload sırasında henüz excuse oluşturulmamış olabilir
        /// Excuse submit edildiğinde bağlanır
        /// </summary>
        public int? ExcuseId { get; set; }

        [ForeignKey("ExcuseId")]
        public virtual Excuse? Excuse { get; set; }

        /// <summary>
        /// Dosya binary içeriği (VARBINARY(MAX))
        /// </summary>
        [Required]
        public byte[] FileContent { get; set; } = Array.Empty<byte>();

        /// <summary>
        /// MIME type: "application/pdf", "image/jpeg", etc.
        /// </summary>
        [Required]
        [StringLength(100)]
        public string ContentType { get; set; } = string.Empty;

        /// <summary>
        /// Orijinal dosya adı (kullanıcının yüklediği ad)
        /// </summary>
        [Required]
        [StringLength(255)]
        public string OriginalFileName { get; set; } = string.Empty;

        /// <summary>
        /// Dosya boyutu (byte)
        /// </summary>
        public long FileSize { get; set; }

        public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
    }
}
