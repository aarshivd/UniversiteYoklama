using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs;

// ═══════════════════════════════════════════════════════════════════════════════
// SESSION TEMPLATE OVERRIDE DTOs
// ═══════════════════════════════════════════════════════════════════════════════

/// <summary>
/// Haftalık oturum istisnası oluşturma DTO
/// Belirli bir haftada oturum özelliklerini değiştirmek için
/// </summary>
public class CreateSessionOverrideDto
{
    /// <summary>
    /// Hangi oturum şablonu için istisna
    /// </summary>
    [Required(ErrorMessage = "Oturum şablonu ID gereklidir")]
    public required int SessionTemplateId { get; set; }

    /// <summary>
    /// İstisnanın geçerli olduğu tarih (YYYY-MM-DD formatında)
    /// Genellikle o haftanın ilgili günü (örn: Pazartesi dersi için o haftanın Pazartesi günü)
    /// </summary>
    [Required(ErrorMessage = "Tarih gereklidir")]
    public required string OverrideDate { get; set; }

    /// <summary>
    /// Değiştirilen başlangıç saati (HH:mm formatında, null ise şablon kullanılır)
    /// </summary>
    public string? OverrideStartTime { get; set; }

    /// <summary>
    /// Değiştirilen bitiş saati (HH:mm formatında, null ise şablon kullanılır)
    /// </summary>
    public string? OverrideEndTime { get; set; }

    /// <summary>
    /// Değiştirilen derslik ID (null ise şablon kullanılır)
    /// </summary>
    public int? OverrideClassroomId { get; set; }

    /// <summary>
    /// Değiştirilen öğretmen ID (null ise şablonun dersin öğretmeni kullanılır)
    /// </summary>
    public int? OverrideTeacherId { get; set; }

    /// <summary>
    /// Değişiklik nedeni/açıklama
    /// </summary>
    public string? Notes { get; set; }

    /// <summary>
    /// Bu haftanın oturumunu iptal et
    /// </summary>
    public bool IsCancelled { get; set; } = false;
}

/// <summary>
/// Haftalık oturum istisnası güncelleme DTO
/// </summary>
public class UpdateSessionOverrideDto
{
    /// <summary>
    /// Değiştirilen başlangıç saati (HH:mm formatında, null ise şablon kullanılır)
    /// </summary>
    public string? OverrideStartTime { get; set; }

    /// <summary>
    /// Değiştirilen bitiş saati (HH:mm formatında, null ise şablon kullanılır)
    /// </summary>
    public string? OverrideEndTime { get; set; }

    /// <summary>
    /// Değiştirilen derslik ID (null ise şablon kullanılır)
    /// </summary>
    public int? OverrideClassroomId { get; set; }

    /// <summary>
    /// Değiştirilen öğretmen ID (null ise şablonun dersin öğretmeni kullanılır)
    /// </summary>
    public int? OverrideTeacherId { get; set; }

    /// <summary>
    /// Değişiklik nedeni/açıklama
    /// </summary>
    public string? Notes { get; set; }

    /// <summary>
    /// Aktif mi
    /// </summary>
    public bool? IsActive { get; set; }

    /// <summary>
    /// İptal durumunu güncelle
    /// </summary>
    public bool? IsCancelled { get; set; }
}

/// <summary>
/// Haftalık oturum istisnası detay DTO
/// </summary>
public class SessionOverrideDto
{
    public int Id { get; set; }
    public int SessionTemplateId { get; set; }
    public string OverrideDate { get; set; } = string.Empty;
    public string? OverrideStartTime { get; set; }
    public string? OverrideEndTime { get; set; }
    public int? OverrideClassroomId { get; set; }
    public string? OverrideClassroomName { get; set; }
    public string? OverrideBuildingName { get; set; }
    public int? OverrideTeacherId { get; set; }
    public string? Notes { get; set; }
    public bool IsCancelled { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedDate { get; set; }
    public int CreatedBy { get; set; }
    public string? CreatedByName { get; set; }

    // Template bilgileri (referans için)
    public string? CourseCode { get; set; }
    public string? CourseName { get; set; }
    public int? TemplateDayOfWeek { get; set; }
    public string? TemplateStartTime { get; set; }
    public string? TemplateEndTime { get; set; }
}

/// <summary>
/// Haftalık oturum istisnası liste DTO
/// </summary>
public class SessionOverrideListItemDto
{
    public int Id { get; set; }
    public int SessionTemplateId { get; set; }
    public string OverrideDate { get; set; } = string.Empty;
    public string CourseCode { get; set; } = string.Empty;
    public string CourseName { get; set; } = string.Empty;
    public string? OverrideClassroomName { get; set; }
    public int? OverrideClassroomId { get; set; }
    public string? OverrideStartTime { get; set; }
    public string? OverrideEndTime { get; set; }
    public string? OverrideTimeRange { get; set; }
    public int? OverrideTeacherId { get; set; }
    public string? Notes { get; set; }
    public bool IsCancelled { get; set; }
    public bool IsActive { get; set; }
}
