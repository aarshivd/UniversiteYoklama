using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Helpers
{
    public static class AttendanceStatusHelper
    {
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

        public static bool IsValidAttendance(this AttendanceStatus status)
        {
            return status switch
            {
                AttendanceStatus.PresentOnTime => true,
                AttendanceStatus.PresentLate => true,
                AttendanceStatus.PresentTooLate => true,
                AttendanceStatus.Excused => true,
                AttendanceStatus.PresentInvalidLocation => false,
                AttendanceStatus.Absent => false,
                _ => false
            };
        }
    }
}
