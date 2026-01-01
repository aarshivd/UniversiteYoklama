using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Helpers
{
    /// <summary>
    /// AttendanceStatus enum helper metodları
    /// Late arrival tracking için kullanılır
    /// </summary>
    public static class AttendanceStatusHelper
    {
        /// <summary>
        /// AttendanceStatus enum'ını Türkçe açıklamaya çevirir
        /// </summary>
        public static string ToTurkishString(this AttendanceStatus status)
        {
            return status switch
            {
                AttendanceStatus.PresentOnTime => "Zamanında Katıldı",
                AttendanceStatus.PresentLate => "Geç Kaldı",
                AttendanceStatus.PresentTooLate => "Çok Geç Kaldı",
                AttendanceStatus.PresentInvalidLocation => "Konum Geçersiz",
                AttendanceStatus.Absent => "Katılmadı",
                AttendanceStatus.Excused => "Mazeretli",
                _ => "Bilinmiyor"
            };
        }

        /// <summary>
        /// Detaylı açıklama döndürür (geç kalma süresi ile birlikte)
        /// </summary>
        public static string ToDetailedString(this AttendanceStatus status, int? minutesLate = null)
        {
            return status switch
            {
                AttendanceStatus.PresentOnTime => "Zamanında Katıldı",
                AttendanceStatus.PresentLate when minutesLate.HasValue =>
                    $"Geç Kaldı ({minutesLate} dk)",
                AttendanceStatus.PresentLate => "Geç Kaldı",
                AttendanceStatus.PresentTooLate when minutesLate.HasValue =>
                    $"Çok Geç Kaldı ({minutesLate} dk)",
                AttendanceStatus.PresentTooLate => "Çok Geç Kaldı",
                AttendanceStatus.PresentInvalidLocation => "Katıldı - Konum Geçersiz",
                AttendanceStatus.Absent => "Katılmadı",
                AttendanceStatus.Excused => "Mazeretli",
                _ => "Bilinmiyor"
            };
        }

        /// <summary>
        /// Status'a göre CSS class döndürür (frontend için)
        /// </summary>
        public static string ToCssClass(this AttendanceStatus status)
        {
            return status switch
            {
                AttendanceStatus.PresentOnTime => "status-on-time",
                AttendanceStatus.PresentLate => "status-late",
                AttendanceStatus.PresentTooLate => "status-too-late",
                AttendanceStatus.PresentInvalidLocation => "status-invalid",
                AttendanceStatus.Absent => "status-absent",
                AttendanceStatus.Excused => "status-excused",
                _ => "status-unknown"
            };
        }

        /// <summary>
        /// Status'ın geçerli bir katılım sayılıp sayılmadığını döndürür
        /// </summary>
        public static bool IsValidAttendance(this AttendanceStatus status)
        {
            return status switch
            {
                AttendanceStatus.PresentOnTime => true,
                AttendanceStatus.PresentLate => true,
                AttendanceStatus.PresentTooLate => true,
                AttendanceStatus.Excused => true,  // Mazeretli de geçerli sayılır
                AttendanceStatus.PresentInvalidLocation => false,  // Konum geçersiz ise sayılmaz
                AttendanceStatus.Absent => false,
                _ => false
            };
        }
    }
}