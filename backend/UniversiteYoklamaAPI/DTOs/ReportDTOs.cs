using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.DTOs
{
    // ============================================
    // ÖĞRENCİ RAPORLARI - GÜNCELLENMİŞ
    // ============================================

    // Öğrenci için yoklama raporu - GÜNCELLENMİŞ
    public class StudentAttendanceReportDto
    {
        public int StudentId { get; set; }
        public required string StudentName { get; set; }
        public required string StudentNumber { get; set; }
        public int CourseId { get; set; }
        public required string CourseName { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseType { get; set; } // "Theoretical", "Practical", "Both"
        public required string TeacherName { get; set; } // Öğretim görevlisi adı

        // Toplam oturum sayıları
        public int TotalSessions { get; set; }
        public int TotalTheoreticalSessions { get; set; } // YENİ
        public int TotalPracticalSessions { get; set; } // YENİ

        // Katılım sayıları
        public int AttendedSessions { get; set; }
        public int AttendedTheoreticalSessions { get; set; } // YENİ
        public int AttendedPracticalSessions { get; set; } // YENİ

        // Devamsızlıklar
        public int MissedSessions { get; set; } // YENİ
        public int MissedTheoreticalSessions { get; set; } // YENİ
        public int MissedPracticalSessions { get; set; } // YENİ

        // Konum bazlı
        public int ValidLocationAttendance { get; set; }
        public int InvalidLocationAttendance { get; set; }

        // Yüzdeler
        public double AttendancePercentage { get; set; }
        public double TheoreticalAttendancePercentage { get; set; } // YENİ
        public double PracticalAttendancePercentage { get; set; } // YENİ

        // Limit bilgileri
        public int? TheoreticalAbsenceLimit { get; set; } // YENİ
        public int? PracticalAbsenceLimit { get; set; } // YENİ
        public int RemainingTheoreticalAbsences { get; set; } // YENİ
        public int RemainingPracticalAbsences { get; set; } // YENİ

        // Durum
        public required string Status { get; set; } // "Başarılı", "Devamsız", "Risk"
        public required string TheoreticalStatus { get; set; } // YENİ - "Güvenli", "Risk", "Kritik"
        public required string PracticalStatus { get; set; } // YENİ - "Güvenli", "Risk", "Kritik"

        // Detaylar
        public List<AttendanceDetailDto> AttendanceDetails { get; set; } = new List<AttendanceDetailDto>();
    }

    // Detaylı yoklama bilgisi - GÜNCELLENMİŞ
    public class AttendanceDetailDto
    {
        public int SessionId { get; set; }
        public DateTime SessionDate { get; set; }
        public required string SessionCode { get; set; }
        public required string SessionType { get; set; } // YENİ - "Theoretical" veya "Practical"
        public required string SessionSource { get; set; } // YENİ - "Template" veya "Single"

        // Sınıf bilgileri - YENİ
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }

        // Katılım bilgileri
        public DateTime? CheckinTime { get; set; }
        public bool IsPresent { get; set; }
        public bool? IsValidLocation { get; set; }
        public double? DistanceFromClassroom { get; set; }
        public required string Status { get; set; } // "Var", "Yok", "Geç", "Sınıf Dışı"
    }

    // ============================================
    // ÖĞRETMEN RAPORLARI - GÜNCELLENMİŞ
    // ============================================

    // Öğretmen için ders yoklama raporu - GÜNCELLENMİŞ
    public class CourseAttendanceReportDto
    {
        public int CourseId { get; set; }
        public required string CourseName { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseType { get; set; } // YENİ - "Theoretical", "Practical", "Both"
        public int? TeacherId { get; set; }
        public required string TeacherName { get; set; }

        // Oturum sayıları
        public int TotalSessions { get; set; }
        public int TotalTheoreticalSessions { get; set; } // YENİ
        public int TotalPracticalSessions { get; set; } // YENİ
        public int TemplateBasedSessions { get; set; } // YENİ
        public int SingleBasedSessions { get; set; } // YENİ

        // Öğrenci sayısı
        public int TotalStudents { get; set; }

        // Katılım oranları
        public double AverageAttendanceRate { get; set; }
        public double TheoreticalAttendanceRate { get; set; } // YENİ
        public double PracticalAttendanceRate { get; set; } // YENİ

        // Risk bilgileri
        public int StudentsAtRisk { get; set; }
        public int TheoreticalRiskCount { get; set; }
        public int PracticalRiskCount { get; set; }
        public int? TheoreticalAbsenceLimit { get; set; }
        public int? PracticalAbsenceLimit { get; set; }

        // Detaylar
        public List<SessionReportDto> Sessions { get; set; } = [];
        public List<StudentSummaryDto> StudentSummaries { get; set; } = [];
        public List<ClassroomUsageDto> ClassroomUsages { get; set; } = []; // YENİ
    }

    // Oturum raporu - GÜNCELLENMİŞ
    public class SessionReportDto
    {
        public int SessionId { get; set; }
        public required string SessionCode { get; set; }
        public required string SessionType { get; set; } // YENİ - "Theoretical" veya "Practical"
        public DateTime SessionDate { get; set; }

        // Sınıf bilgileri - YENİ
        public int ClassroomId { get; set; }
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }

        // Zaman bilgileri
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }

        // Ders bilgileri
        public int CourseId { get; set; }
        public required string CourseName { get; set; }
        public required string CourseCode { get; set; }
        public required string TeacherName { get; set; }

        // Katılım bilgileri
        public int TotalEnrolled { get; set; }
        public int TotalPresent { get; set; }
        public int TotalAbsent { get; set; }
        public int ValidLocationCount { get; set; }
        public int InvalidLocationCount { get; set; }
        public double AttendanceRate { get; set; }
    }

    // Sınıf kullanım raporu - YENİ
    public class ClassroomUsageDto
    {
        public int ClassroomId { get; set; }
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }
        public int SessionCount { get; set; }
        public int TheoreticalCount { get; set; }
        public int PracticalCount { get; set; }
        public double AverageAttendanceRate { get; set; }
    }

    // Öğrenci özeti - GÜNCELLENMİŞ
    public class StudentSummaryDto
    {
        public int StudentId { get; set; }
        public required string StudentName { get; set; }
        public required string StudentNumber { get; set; }

        // Toplam katılım
        public int AttendedSessions { get; set; }
        public int TotalSessions { get; set; }
        public double AttendancePercentage { get; set; }

        // Teorik/Pratik ayrımı - YENİ
        public int AttendedTheoreticalSessions { get; set; }
        public int TotalTheoreticalSessions { get; set; }
        public double TheoreticalAttendancePercentage { get; set; }

        public int AttendedPracticalSessions { get; set; }
        public int TotalPracticalSessions { get; set; }
        public double PracticalAttendancePercentage { get; set; }

        // Durum
        public required string Status { get; set; }
        public DateTime? LastAttendance { get; set; }

        // Risk durumu - YENİ
        public bool IsAtRisk { get; set; }
        public string? RiskType { get; set; } // "Theoretical", "Practical", "Both"

        // Devamsızlık limitleri ve kalan haklar
        public int TheoreticalAbsenceLimit { get; set; }
        public int PracticalAbsenceLimit { get; set; }
        public int TheoreticalRemainingAbsences { get; set; }
        public int PracticalRemainingAbsences { get; set; }
    }

    // ============================================
    // DETAYLI RAPORLAR - GÜNCELLENMİŞ
    // ============================================

    // Detaylı oturum raporu - GÜNCELLENMİŞ
    public class DetailedSessionReportDto
    {
        public int SessionId { get; set; }
        public required string SessionCode { get; set; }
        public required string SessionType { get; set; } // YENİ
        public DateTime SessionDate { get; set; }

        // Sınıf bilgileri - YENİ
        public int ClassroomId { get; set; }
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }

        // Zaman bilgileri
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }

        // Ders bilgileri
        public int CourseId { get; set; }
        public required string CourseName { get; set; }
        public required string CourseCode { get; set; }
        public required string TeacherName { get; set; }

        // Katılım istatistikleri
        public int TotalEnrolled { get; set; }
        public int TotalPresent { get; set; }
        public int TotalAbsent { get; set; }
        public int ValidLocationCount { get; set; }
        public int InvalidLocationCount { get; set; }
        public double AttendanceRate { get; set; }

        // Öğrenci detayları
        public List<SessionStudentAttendanceDto> StudentsAttendance { get; set; } = [];
    }

    // Oturumdaki öğrenci yoklama bilgisi
    public class SessionStudentAttendanceDto
    {
        public int StudentId { get; set; }
        public required string StudentName { get; set; }
        public required string StudentNumber { get; set; }
        public DateTime? CheckinTime { get; set; }
        public bool IsPresent { get; set; }
        public bool? IsValidLocation { get; set; }
        public double? DistanceFromClassroom { get; set; }
        public required string AttendanceStatus { get; set; }
        public string? NotAttendedReason { get; set; }
        public bool IsAtRiskInCourse { get; set; }
        public int TotalAbsencesInCourse { get; set; }
    }

    // Oturumdaki öğrenci detayı - GÜNCELLENMİŞ
    public class SessionStudentDetailDto
    {
        public int StudentId { get; set; }
        public required string StudentNumber { get; set; }
        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public DateTime? CheckinTime { get; set; }
        public bool IsPresent { get; set; }
        public bool? IsValidLocation { get; set; }
        public double? DistanceFromClassroom { get; set; }
        public required string AttendanceStatus { get; set; }
        public string? NotAttendedReason { get; set; }

        // Risk bilgisi - YENİ
        public bool IsAtRiskInCourse { get; set; }
        public int TotalAbsencesInCourse { get; set; }
    }

    // Detaylı ders raporu - GÜNCELLENMİŞ
    public class DetailedCourseReportDto
    {
        public int CourseId { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseName { get; set; }
        public required string CourseType { get; set; } // YENİ
        public int? TeacherId { get; set; }
        public required string TeacherName { get; set; }

        // Limit bilgileri - YENİ
        public int? TheoreticalAbsenceLimit { get; set; }
        public int? PracticalAbsenceLimit { get; set; }

        // Öğrenci ve oturum sayıları
        public int TotalEnrolledStudents { get; set; }
        public int TotalSessions { get; set; }
        public int TotalTheoreticalSessions { get; set; } // YENİ
        public int TotalPracticalSessions { get; set; } // YENİ

        // Devamsızlık oranları
        public double OverallAbsenceRate { get; set; }
        public double TheoreticalAbsenceRate { get; set; } // YENİ
        public double PracticalAbsenceRate { get; set; } // YENİ

        // Risk istatistikleri - YENİ
        public int StudentsAtRiskCount { get; set; }
        public int TheoreticalRiskCount { get; set; }
        public int PracticalRiskCount { get; set; }

        // Sınıf kullanımları - YENİ
        public List<ClassroomUsageDto> ClassroomUsages { get; set; } = new List<ClassroomUsageDto>();

        // Oturum detayları
        public List<DetailedSessionReportDto> Sessions { get; set; } = new List<DetailedSessionReportDto>();
    }

    // ============================================
    // YÖNETİCİ RAPORLARI - GÜNCELLENMİŞ
    // ============================================

    // Yönetici raporu - GÜNCELLENMİŞ
    public class AdminAttendanceReportDto
    {
        public DateTime ReportDate { get; set; }

        // Genel istatistikler
        public int TotalCourses { get; set; }
        public int TotalTheoreticalCourses { get; set; } // YENİ
        public int TotalPracticalCourses { get; set; } // YENİ
        public int TotalBothTypeCourses { get; set; } // YENİ

        public int TotalSessions { get; set; }
        public int TotalTheoreticalSessions { get; set; } // YENİ
        public int TotalPracticalSessions { get; set; } // YENİ
        public int TemplateBasedSessions { get; set; } // YENİ
        public int SingleBasedSessions { get; set; } // YENİ

        public int TotalStudents { get; set; }
        public int TotalTeachers { get; set; }

        // Katılım oranları
        public double OverallAttendanceRate { get; set; }
        public double TheoreticalAttendanceRate { get; set; } // YENİ
        public double PracticalAttendanceRate { get; set; } // YENİ

        // Detaylar
        public List<CourseStatDto> CourseStats { get; set; } = new List<CourseStatDto>();
        public List<DepartmentStatDto> DepartmentStats { get; set; } = new List<DepartmentStatDto>();
        public List<DailyAttendanceDto> DailyAttendance { get; set; } = new List<DailyAttendanceDto>();
        public List<ClassroomStatDto> ClassroomStats { get; set; } = new List<ClassroomStatDto>(); // YENİ
        public List<ClassroomStatisticDto> ClassroomStatistics { get; set; } = new List<ClassroomStatisticDto>(); // Alias
        public List<DepartmentStatisticDto> DepartmentStatistics { get; set; } = new List<DepartmentStatisticDto>(); // Alias
    }

    // Ders istatistiği - GÜNCELLENMİŞ
    public class CourseStatDto
    {
        public int CourseId { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseName { get; set; }
        public required string CourseType { get; set; } // YENİ
        public required string TeacherName { get; set; }

        public int TotalSessions { get; set; }
        public int TheoreticalSessions { get; set; } // YENİ
        public int PracticalSessions { get; set; } // YENİ

        public double AttendanceRate { get; set; }
        public double TheoreticalAttendanceRate { get; set; } // YENİ
        public double PracticalAttendanceRate { get; set; } // YENİ

        public int StudentCount { get; set; }
        public int StudentsAtRisk { get; set; } // YENİ
    }

    // Sınıf istatistiği - YENİ
    public class ClassroomStatDto
    {
        public int ClassroomId { get; set; }
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }
        public int TotalSessions { get; set; }
        public int TheoreticalSessions { get; set; }
        public int PracticalSessions { get; set; }
        public int DifferentCoursesCount { get; set; }
        public double AverageAttendance { get; set; }
        public double UtilizationRate { get; set; } // Sınıf kullanım oranı
    }

    // Sınıf istatistiği alias (geriye uyumluluk için)
    public class ClassroomStatisticDto
    {
        public int ClassroomId { get; set; }
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }
        public int TotalSessions { get; set; }
        public int TheoreticalSessions { get; set; }
        public int PracticalSessions { get; set; }
        public double AverageAttendance { get; set; }
        public double UtilizationRate { get; set; }
    }

    // Günlük yoklama - GÜNCELLENMİŞ
    public class DailyAttendanceDto
    {
        public DateTime Date { get; set; }
        public int TotalSessions { get; set; }
        public int TheoreticalSessions { get; set; } // YENİ
        public int PracticalSessions { get; set; } // YENİ
        public int TotalAttendance { get; set; }
        public double AttendanceRate { get; set; }
    }

    // ============================================
    // RİSK ANALİZİ - GÜNCELLENMİŞ
    // ============================================

    // Ders risk analizi - GÜNCELLENMİŞ
    public class CourseRiskAnalysisDto
    {
        public int CourseId { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseName { get; set; }
        public int TotalEnrolledStudents { get; set; }
        public int StudentsAtRisk { get; set; }
        public int StudentsAtCriticalRisk { get; set; }
        public double RiskPercentage { get; set; }

        // Öğrenci detayları
        public List<RiskStudentDto> RiskStudents { get; set; } = [];
    }

    // Risk altındaki öğrenci detayı — ders/oturum tipi bazlı satırlar
    public class StudentAtRiskDetailDto
    {
        public int StudentId { get; set; }
        public required string StudentName { get; set; }
        public required string StudentNumber { get; set; }
        public required string DepartmentName { get; set; }

        // Ders bilgisi
        public int CourseId { get; set; }
        public required string CourseName { get; set; }
        public required string CourseCode { get; set; }
        public required string SessionType { get; set; } // "Theoretical" veya "Practical"

        // Katılım bilgileri
        public int TotalSessions { get; set; }
        public int AttendedSessions { get; set; }
        public int AbsenceLimit { get; set; }
        public int RemainingAbsences { get; set; }
        public double AttendanceRate { get; set; }

        // Risk seviyesi: "Critical", "High", "Medium", "Low"
        public required string RiskLevel { get; set; }
    }

    // Öğretmen risk özeti
    public class TeacherRiskSummaryDto
    {
        public int TeacherId { get; set; }
        public int TotalCourses { get; set; }
        public int TotalStudents { get; set; }
        public int TotalRiskStudents { get; set; }
        public int CriticalRiskCount { get; set; }
        public int HighRiskCount { get; set; }

        public List<CourseRiskAnalysisDto> CourseRisks { get; set; } = [];
    }

    // ============================================
    // ÖĞRENCİ DETAYLI RAPORLAR - GÜNCELLENMİŞ
    // ============================================

    // Öğrenci ders detay raporu - GÜNCELLENMİŞ
    public class StudentCourseDetailReportDto
    {
        public int CourseId { get; set; }
        public required string CourseCode { get; set; }
        public required string CourseName { get; set; }
        public required string CourseType { get; set; }

        // YENİ EKLENEN: Öğretim görevlisi adı
        public required string TeacherName { get; set; }

        // Limit bilgileri
        public int? TheoreticalAbsenceLimit { get; set; }
        public int? PracticalAbsenceLimit { get; set; }

        // Oturum sayıları
        public int TotalSessions { get; set; }
        public int TotalTheoreticalSessions { get; set; }
        public int TotalPracticalSessions { get; set; }

        // Katılım sayıları
        public int AttendedSessions { get; set; }
        // YENİ - Teorik/Pratik bazlı katılım sayıları
        public int AttendedTheoreticalSessions { get; set; }
        public int AttendedPracticalSessions { get; set; }

        // Devamsızlıklar
        public int MissedSessions { get; set; }
        // YENİ - Teorik/Pratik bazlı devamsızlık sayıları
        public int MissedTheoreticalSessions { get; set; }
        public int MissedPracticalSessions { get; set; }

        // Yüzdeler
        public double AttendancePercentage { get; set; }
        public double? TheoreticalAttendancePercentage { get; set; }
        public double? PracticalAttendancePercentage { get; set; }

        // Konum bazlı
        public int ValidLocationAttendance { get; set; }
        public int InvalidLocationAttendance { get; set; }

        // Kalan haklar
        public int? RemainingTheoreticalAbsences { get; set; }
        public int? RemainingPracticalAbsences { get; set; }

        // Risk durumu
        public required string Status { get; set; }
        public string? TheoreticalStatus { get; set; }
        public string? PracticalStatus { get; set; }
    }

    // Oturum detay raporu öğrenci için - GÜNCELLENMİŞ
    public class StudentSessionDetailDto
    {
        public int SessionId { get; set; }
        
        // YENİ: Ders adı ve oturum numarası
        public required string CourseName { get; set; }
        public int SessionNumber { get; set; }  // Kaçıncı oturum olduğu
        
        // Oturum tarihi ve saatleri
        public DateTime SessionDate { get; set; }
        public DateTime StartTime { get; set; }  // YENİ: Başlangıç saati
        public DateTime EndTime { get; set; }    // YENİ: Bitiş saati
        
        // Oturum tipi ve kaynağı
        public required string SessionType { get; set; }
        public required string SessionSource { get; set; }

        // Sınıf bilgileri
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }

        // Duration kaldırıldı - yerine StartTime ve EndTime kullanılıyor
        public int AttendanceCount { get; set; }

        // Katılım bilgileri
        public bool IsAttended { get; set; }
        public DateTime? CheckinTime { get; set; }
        public bool? IsValidLocation { get; set; }
        public double? DistanceFromClassroom { get; set; }
    }

    // ============================================
    // GENEL YARDIMCI DTO'LAR
    // ============================================

    // Bölüm istatistiği
    public class DepartmentStatDto
    {
        public required string DepartmentName { get; set; }
        public int CourseCount { get; set; }
        public int StudentCount { get; set; }
        public double AverageAttendance { get; set; }
    }

    // Bölüm istatistiği detaylı
    public class DepartmentStatisticDto
    {
        public int DepartmentId { get; set; }
        public required string DepartmentName { get; set; }
        public int TotalCourses { get; set; }
        public int TotalStudents { get; set; }
        public int TotalSessions { get; set; }
        public double AverageAttendanceRate { get; set; }
    }

    // Bölüm raporu
    public class DepartmentReportDto
    {
        public int DepartmentId { get; set; }
        public required string DepartmentName { get; set; }
        public int TotalCourses { get; set; }
        public int TotalStudents { get; set; }
        public int TotalSessions { get; set; }
        public int TotalAttendanceRecords { get; set; }
        public double AverageAttendanceRate { get; set; }
    }

    // Risk öğrenci DTO
    public class RiskStudentDto
    {
        public int StudentId { get; set; }
        public required string StudentName { get; set; }
        public required string StudentNumber { get; set; }
        public int CourseId { get; set; }
        public required string CourseName { get; set; }
        public int TheoreticalAbsences { get; set; }
        public int PracticalAbsences { get; set; }
        public int? TheoreticalLimit { get; set; }
        public int? PracticalLimit { get; set; }
        public required string TheoreticalRiskLevel { get; set; }
        public required string PracticalRiskLevel { get; set; }
        public required string OverallRiskLevel { get; set; }
        public DateTime? LastAttendanceDate { get; set; }
    }

    // Rapor filtreleme parametreleri
    public class ReportFilterDto
    {
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public int? CourseId { get; set; }
        public int? StudentId { get; set; }
        public int? TeacherId { get; set; }
        public int? DepartmentId { get; set; }
        public int? ClassroomId { get; set; }
        public int? SemesterId { get; set; } // Dönem filtresi
        public string? SessionType { get; set; } // "Theoretical", "Practical", null (all)
        public string? ReportType { get; set; } // "daily", "weekly", "monthly", "semester"
    }

    // ============================================
    // YENİ EKLENEN DTO'LAR
    // ============================================

    /// <summary>
    /// Yönetici rapor sayfası için ders özet bilgisi
    /// </summary>
    public class AdminCourseOverviewDto
    {
        public int CourseId { get; set; }
        public string CourseCode { get; set; } = string.Empty;
        public string CourseName { get; set; } = string.Empty;
        public string TeacherName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public string CourseType { get; set; } = string.Empty; // "Theoretical", "Practical", "Mixed"
        public int EnrolledStudentsCount { get; set; }
        public int TotalSessionsCount { get; set; }
        public int CompletedSessionsCount { get; set; }
        public int PlannedTotalSessionsCount { get; set; }
        public double AttendanceRate { get; set; }
        public int StudentsAtRisk { get; set; }
        public DateTime? LastSessionDate { get; set; }
    }

    /// <summary>
    /// Ders oturumları liste DTO
    /// </summary>
    public class CourseSessionSummaryDto
    {
        public int SessionId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public DateTime SessionDate { get; set; }
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public DateTime? AttendanceStartTime { get; set; }
        public DateTime? AttendanceEndTime { get; set; }
        public int AttendedStudentsCount { get; set; }
        public int EnrolledStudentsCount { get; set; }
        public string SessionType { get; set; } = string.Empty; // "Theoretical", "Practical"
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        public bool IsCompleted { get; set; }
        public int? ExamSessionId { get; set; }
        public string? ExamType { get; set; }
        public string? ExamTypeName { get; set; }
    }

    /// <summary>
    /// Oturum öğrenci yoklama detay DTO
    /// </summary>
    public class SessionStudentAttendanceDetailDto
    {
        public int RecordId { get; set; }
        public int StudentId { get; set; }
        public string StudentNumber { get; set; } = string.Empty;
        public string StudentName { get; set; } = string.Empty;
        public bool IsPresent { get; set; }
        public DateTime? AttendanceTime { get; set; }
        public bool IsLocationValid { get; set; }
        public decimal? DistanceFromClassroom { get; set; }
        public string AttendanceStatus { get; set; } = string.Empty; // "Katıldı", "Katılamadı", "Sınıf Dışında"
        public bool IsExcused { get; set; }
        public string? ExcuseReason { get; set; }
        public string? ExcuseStatus { get; set; }
        
        // Yoklama deneme bilgileri için
        public int AttemptCount { get; set; }
        public DateTime? LastAttemptTime { get; set; }
        public string? LastFailureReason { get; set; }
    }

    /// <summary>
    /// Öğretim görevlisi rapor sayfası için ders özet listesi
    /// </summary>
    public class TeacherCourseOverviewDto
    {
        public int CourseId { get; set; }
        public string CourseCode { get; set; } = string.Empty;
        public string CourseName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public string CourseType { get; set; } = string.Empty; // "Theoretical", "Practical", "Both"
        public int EnrolledStudentsCount { get; set; }
        public int TotalSessionsCount { get; set; }
        public int CompletedSessionsCount { get; set; }
    }

    /// <summary>
    /// Dersin oturumlarının özet listesi
    /// </summary>
    public class TeacherSessionSummaryDto
    {
        public int SessionId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public DateTime SessionDate { get; set; }
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public DateTime? AttendanceStartTime { get; set; }
        public DateTime? AttendanceEndTime { get; set; }
        public int AttendedStudentsCount { get; set; }
        public int EnrolledStudentsCount { get; set; }
        public string SessionType { get; set; } = string.Empty; // "Theoretical", "Practical"
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        public bool IsCompleted { get; set; }
    }

    // ============================================
    // EKSİK RAPOR DTO'LARI - YENİ EKLENDİ
    // ============================================

    /// <summary>
    /// Oturum detaylı rapor (PDF export için)
    /// </summary>
    public class SessionAttendanceReportDto
    {
        public int SessionId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public DateTime SessionDate { get; set; }
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public DateTime AttendanceStartTime { get; set; }
        public DateTime AttendanceEndTime { get; set; }
        public string SessionType { get; set; } = string.Empty;
        public string ClassroomName { get; set; } = string.Empty;
        public string BuildingName { get; set; } = string.Empty;
        public string TeacherName { get; set; } = string.Empty;
        public int EnrolledStudentsCount { get; set; }
        public int AttendedStudentsCount { get; set; }
        public int AbsentStudentsCount { get; set; }
        public int OutOfClassStudentsCount { get; set; }
        public int ExcusedStudentsCount { get; set; }
        public double AttendanceRate { get; set; }
        public List<SessionStudentAttendanceDetailDto> StudentAttendances { get; set; } = new List<SessionStudentAttendanceDetailDto>();
    }

    /// <summary>
    /// Öğrenci devamsızlık raporu
    /// </summary>
    public class StudentAbsenceReportDto
    {
        public int StudentId { get; set; }
        public string StudentName { get; set; } = string.Empty;
        public string StudentNumber { get; set; } = string.Empty;
        public int TotalSessions { get; set; }
        public int TotalPresent { get; set; }
        public int TotalAbsent { get; set; }
        public int TotalExcused { get; set; }
        public int TotalOutOfClass { get; set; }
        public double AttendanceRate { get; set; }
        public List<StudentSessionAbsenceDto> AbsenceDetails { get; set; } = new List<StudentSessionAbsenceDto>();
    }

    /// <summary>
    /// Öğrenci oturum devamsızlık detayı
    /// </summary>
    public class StudentSessionAbsenceDto
    {
        public int SessionId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public DateTime SessionDate { get; set; }
        public string SessionType { get; set; } = string.Empty;
        public string AttendanceStatus { get; set; } = string.Empty;
        public bool IsAbsent { get; set; }
        public bool IsExcused { get; set; }
        public decimal? DistanceFromClassroom { get; set; }
        public bool HasExcuse { get; set; }
        public string? ExcuseStatus { get; set; }
        public string? ExcuseReason { get; set; }
    }

    /// <summary>
    /// Admin rapor DTO - Bölüm bazlı
    /// </summary>
    public class AdminReportDto
    {
        public int DepartmentId { get; set; }
        public string DepartmentName { get; set; } = string.Empty;
        public DateTime ReportDate { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }

        // Genel istatistikler
        public int TotalCourses { get; set; }
        public int TotalTheoreticalCourses { get; set; }
        public int TotalPracticalCourses { get; set; }
        public int TotalSessions { get; set; }
        public int TotalTheoreticalSessions { get; set; }
        public int TotalPracticalSessions { get; set; }
        public int TotalStudents { get; set; }
        public int TotalTeachers { get; set; }

        // Katılım oranları
        public double OverallAttendanceRate { get; set; }
        public double TheoreticalAttendanceRate { get; set; }
        public double PracticalAttendanceRate { get; set; }

        // Bekleyen mazeretler
        public int PendingExcuses { get; set; }

        // Risk durumu
        public int StudentsAtRisk { get; set; }
        public int CriticalRiskStudents { get; set; }

        // Detaylar
        public List<CourseStatDto> CourseStats { get; set; } = new List<CourseStatDto>();
        public List<DailyAttendanceDto> DailyAttendance { get; set; } = new List<DailyAttendanceDto>();
        public List<DepartmentStatisticDto> ClassroomStatistics { get; set; } = new List<DepartmentStatisticDto>();
    }

    // ============================================
    // FAKÜLTE TAM KAPSAMLI RAPOR (SuperAdmin PDF/Excel Export)
    // ============================================

    /// <summary>
    /// Oturum özet bilgisi (PDF/Excel rapor için)
    /// </summary>
    public class CourseSessionSummaryForReportDto
    {
        public int SessionId { get; set; }
        public DateTime SessionDate { get; set; }
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public string SessionType { get; set; } = string.Empty;
        public string ClassroomName { get; set; } = string.Empty;
        public int EnrolledStudents { get; set; }
        public int AttendedStudents { get; set; }
        public double AttendanceRate { get; set; }
    }

    /// <summary>
    /// Fakülte tam kapsamlı rapor DTO'su
    /// Hiyerarşi: Fakülte → Bölümler → Dersler → Oturumlar
    /// </summary>
    public class FacultyCompleteReportDto
    {
        public string FacultyName { get; set; } = string.Empty;
        public int TotalDepartments { get; set; }
        public int TotalCourses { get; set; }
        public int TotalStudents { get; set; }
        public int TotalTeachers { get; set; }
        public int TotalSessions { get; set; }
        public double OverallAttendanceRate { get; set; }
        public int TotalStudentsAtRisk { get; set; }
        public List<DepartmentCompleteReportDto> Departments { get; set; } = new();
    }

    /// <summary>
    /// Bölüm tam kapsamlı rapor DTO'su
    /// </summary>
    public class DepartmentCompleteReportDto
    {
        public int DepartmentId { get; set; }
        public string DepartmentName { get; set; } = string.Empty;
        public string DepartmentCode { get; set; } = string.Empty;
        public int CourseCount { get; set; }
        public int StudentCount { get; set; }
        public int TeacherCount { get; set; }
        public int TotalSessions { get; set; }
        public double AttendanceRate { get; set; }
        public int StudentsAtRisk { get; set; }
        public List<CourseCompleteReportDto> Courses { get; set; } = new();
    }

    /// <summary>
    /// Ders tam kapsamlı rapor DTO'su
    /// </summary>
    public class CourseCompleteReportDto
    {
        public int CourseId { get; set; }
        public string CourseCode { get; set; } = string.Empty;
        public string CourseName { get; set; } = string.Empty;
        public string CourseType { get; set; } = string.Empty;
        public string TeacherName { get; set; } = string.Empty;
        public int StudentCount { get; set; }
        public int TotalSessions { get; set; }
        public double AttendanceRate { get; set; }
        public int StudentsAtRisk { get; set; }
        public DateTime? LastSessionDate { get; set; }
        public List<CourseSessionSummaryForReportDto> Sessions { get; set; } = new();
    }

    // ============================================
    // SINAV YOKLAMA RAPORU DTO'LARI
    // ============================================

    /// <summary>
    /// Sınav yoklama raporu — her ExamSession için bir kayıt
    /// </summary>
    public class ExamAttendanceReportDto
    {
        public int ExamSessionId { get; set; }
        public int CourseId { get; set; }
        public int? AttendanceSessionId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public string CourseCode { get; set; } = string.Empty;
        public string ExamType { get; set; } = string.Empty;
        public string ExamTypeName { get; set; } = string.Empty;
        public string ExamDate { get; set; } = string.Empty;
        public string TimeRange { get; set; } = string.Empty;
        public string ClassroomName { get; set; } = string.Empty;
        public string? TeacherName { get; set; }
        public int EnrolledCount { get; set; }
        public int AttendedCount { get; set; }
        public double AttendanceRate { get; set; }
        public bool IsFinalized { get; set; }
        public int OutOfClassCount { get; set; }
        public int ExcusedCount { get; set; }
        public List<ExamStudentAttendanceDto> Students { get; set; } = new();
    }

    /// <summary>
    /// Sınav yoklama öğrenci detayı
    /// </summary>
    public class ExamStudentAttendanceDto
    {
        public string StudentNumber { get; set; } = string.Empty;
        public string StudentName { get; set; } = string.Empty;
        public bool IsPresent { get; set; }
        public string? AttendanceTime { get; set; }
        public string Status { get; set; } = string.Empty;
        public bool IsLocationValid { get; set; }
        public double? DistanceFromClassroom { get; set; }
        public bool IsExcused { get; set; }
        public string? ExcuseReason { get; set; }
        public string? ExcuseStatus { get; set; }
    }
}