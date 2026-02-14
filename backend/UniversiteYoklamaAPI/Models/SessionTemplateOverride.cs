using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models;

/// <summary>
/// Haftalık oturum şablonu için tek haftalık istisna/değişiklik
/// Belirli bir haftada oturum saati, derslik veya diğer özellikleri değiştirmek için kullanılır
/// Örnek: Bir haftada ders saatini değiştir, sadece o hafta için geçerli olsun
/// </summary>
public class SessionTemplateOverride
{
    [Key]
    public int Id { get; set; }

    /// <summary>
    /// Hangi oturum şablonu için istisna
    /// </summary>
    [Required]
    public int SessionTemplateId { get; set; }

    /// <summary>
    /// İstisnanın geçerli olduğu tarih (genellikle o haftanın Pazartesi günü)
    /// Aynı tarih için aynı şablonda sadece bir override olabilir
    /// </summary>
    [Required]
    public DateTime OverrideDate { get; set; }

    /// <summary>
    /// Değiştirilen başlangıç saati (null ise şablondaki saat kullanılır)
    /// </summary>
    public TimeSpan? OverrideStartTime { get; set; }

    /// <summary>
    /// Değiştirilen bitiş saati (null ise şablondaki saat kullanılır)
    /// </summary>
    public TimeSpan? OverrideEndTime { get; set; }

    /// <summary>
    /// Değiştirilen derslik (null ise şablondaki derslik kullanılır)
    /// </summary>
    public int? OverrideClassroomId { get; set; }

    /// <summary>
    /// Değiştirilen öğretmen (null ise şablonun dersin öğretmeni kullanılır)
    /// </summary>
    public int? OverrideTeacherId { get; set; }

    /// <summary>
    /// Değişiklik nedeni/açıklama
    /// Örnek: "Sınav", "Telafi", "Öğretmen izinli"
    /// </summary>
    public string? Notes { get; set; }

    /// <summary>
    /// Bu hafta oturum iptal mi?
    /// true ise oturum o tarihte yapılmaz, çakışma kontrolünde sayılmaz
    /// </summary>
    public bool IsCancelled { get; set; } = false;

    /// <summary>
    /// Aktif mi (soft delete için)
    /// </summary>
    [Required]
    public bool IsActive { get; set; } = true;

    /// <summary>
    /// Oluşturulma tarihi
    /// </summary>
    [Required]
    public DateTime CreatedDate { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Oluşturan kullanıcı ID
    /// </summary>
    [Required]
    public int CreatedBy { get; set; }

    // ═════════════════════════════════════════════════════════════════════════════
    // NAVIGATION PROPERTIES
    // ═════════════════════════════════════════════════════════════════════════════

    /// <summary>
    /// İlgili oturum şablonu
    /// </summary>
    [ForeignKey(nameof(SessionTemplateId))]
    public virtual SessionTemplate SessionTemplate { get; set; } = null!;

    /// <summary>
    /// Değiştirilen derslik (opsiyonel)
    /// </summary>
    [ForeignKey(nameof(OverrideClassroomId))]
    public virtual Classroom? OverrideClassroom { get; set; }

    /// <summary>
    /// Değiştirilen öğretmen (opsiyonel)
    /// </summary>
    [ForeignKey(nameof(OverrideTeacherId))]
    public virtual User? OverrideTeacher { get; set; }

    /// <summary>
    /// Oluşturan kullanıcı
    /// </summary>
    [ForeignKey(nameof(CreatedBy))]
    public virtual User Creator { get; set; } = null!;
}
