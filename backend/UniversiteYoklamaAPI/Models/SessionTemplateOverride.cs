using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace UniversiteYoklamaAPI.Models;

public class SessionTemplateOverride
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int SessionTemplateId { get; set; }

    [Required]
    public DateTime OverrideDate { get; set; }

    public TimeSpan? OverrideStartTime { get; set; }

    public TimeSpan? OverrideEndTime { get; set; }

    public int? OverrideClassroomId { get; set; }

    public int? OverrideTeacherId { get; set; }

    public string? Notes { get; set; }

    public bool IsCancelled { get; set; } = false;

    [Required]
    public bool IsActive { get; set; } = true;

    [Required]
    public DateTime CreatedDate { get; set; } = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

    [Required]
    public int CreatedBy { get; set; }


    [ForeignKey(nameof(SessionTemplateId))]
    public virtual SessionTemplate SessionTemplate { get; set; } = null!;

    [ForeignKey(nameof(OverrideClassroomId))]
    public virtual Classroom? OverrideClassroom { get; set; }

    [ForeignKey(nameof(OverrideTeacherId))]
    public virtual User? OverrideTeacher { get; set; }

    [ForeignKey(nameof(CreatedBy))]
    public virtual User Creator { get; set; } = null!;
}
