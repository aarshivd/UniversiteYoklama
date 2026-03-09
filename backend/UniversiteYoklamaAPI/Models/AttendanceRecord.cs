using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models
{
    /// <summary>
    /// Yoklama durumu enum
    /// Öğrencinin yoklama durumunu detaylı şekilde tanımlar
    /// </summary>
    public enum AttendanceStatus
    {
        /// <summary>Zamanında katıldı - Konum geçerli</summary>
        PresentOnTime = 0,

        /// <summary>Geç kaldı - Tolerans süresi içinde</summary>
        PresentLate = 1,

        /// <summary>Çok geç kaldı - Tolerans süresi dışında</summary>
        PresentTooLate = 2,

        /// <summary>Katıldı ama konum geçersiz</summary>
        PresentInvalidLocation = 3,

        /// <summary>Hiç katılmadı</summary>
        Absent = 4,

        /// <summary>Mazeretli - Admin onayı ile</summary>
        Excused = 5,

        /// <summary>Bekleniyor — öğrenci QR okumuş, öğretmen henüz sonuçlandırmamış</summary>
        Pending = 6
    }

    /// <summary>
    /// Yoklama kaydı modeli
    /// Her öğrenci için her oturumda bir yoklama kaydı oluşturulur.
    /// </summary>
    public class AttendanceRecord
    {
        [Key]
        public int Id { get; set; }

        /// <summary>
        /// Yoklama oturumu
        /// </summary>
        [Required]
        public int SessionId { get; set; }

        [ForeignKey("SessionId")]
        public virtual AttendanceSession? Session { get; set; }

        /// <summary>
        /// Yoklama yapılan öğrenci
        /// </summary>
        [Required]
        public int StudentId { get; set; }

        [ForeignKey("StudentId")]
        public virtual User? Student { get; set; }

        /// <summary>
        /// Yoklama zamanı
        /// </summary>
        [Required]
        public DateTime Timestamp { get; set; }

        /// <summary>
        /// Öğrenci yoklamaya katıldı mı?
        /// true: Katıldı, false: Katılmadı
        /// </summary>
        [Required]
        public bool IsPresent { get; set; }

        /// <summary>
        /// Öğrencinin enlem koordinatı (opsiyonel)
        /// </summary>
        public decimal? LocationLatitude { get; set; }

        /// <summary>
        /// Öğrencinin boylam koordinatı (opsiyonel)
        /// </summary>
        public decimal? LocationLongitude { get; set; }

        /// <summary>
        /// Sınıftan uzaklık (metre cinsinden)
        /// </summary>
        public decimal? DistanceFromClassroom { get; set; }

        /// <summary>
        /// Konum geçerli mi? (İzin verilen mesafe içinde mi?)
        /// </summary>
        public bool IsLocationValid { get; set; }

        /// <summary>
        /// Mazeret durumu
        /// true: Onaylanmış mazeretli var (devamsızlık sayılmaz)
        /// false: Mazereti yok veya reddedildi
        /// </summary>
        public bool IsExcused { get; set; } = false;

        /// <summary>
        /// Detaylı yoklama durumu (Late Arrival Tracking için)
        /// Varsayılan: Absent (hiç katılmadı)
        /// </summary>
        [Required]
        public AttendanceStatus Status { get; set; } = AttendanceStatus.Absent;

        /// <summary>
        /// Bu yoklama kaydına ait mazeret (varsa)
        /// Navigation property - sorguları kolaylaştırır
        /// </summary>
        public virtual Excuse? Excuse { get; set; }

        /// <summary>
        /// Optimistic concurrency token — eş zamanlı QR tarama race condition'ını önler
        /// </summary>
        [Timestamp]
        public byte[] RowVersion { get; set; } = Array.Empty<byte>();
    }
}