using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs;


public class CreateSessionOverrideDto
{
    [Required(ErrorMessage = "Oturum şablonu ID gereklidir")]
    public required int SessionTemplateId { get; set; }

    [Required(ErrorMessage = "Tarih gereklidir")]
    public required string OverrideDate { get; set; }

    public string? OverrideStartTime { get; set; }

    public string? OverrideEndTime { get; set; }

    public int? OverrideClassroomId { get; set; }

    public int? OverrideTeacherId { get; set; }

    public string? Notes { get; set; }

    public bool IsCancelled { get; set; } = false;
}

public class UpdateSessionOverrideDto
{
    public string? OverrideStartTime { get; set; }

    public string? OverrideEndTime { get; set; }

    public int? OverrideClassroomId { get; set; }

    public int? OverrideTeacherId { get; set; }

    public string? Notes { get; set; }

    public bool? IsActive { get; set; }

    public bool? IsCancelled { get; set; }
}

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

    public string? CourseCode { get; set; }
    public string? CourseName { get; set; }
    public int? TemplateDayOfWeek { get; set; }
    public string? TemplateStartTime { get; set; }
    public string? TemplateEndTime { get; set; }
}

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
