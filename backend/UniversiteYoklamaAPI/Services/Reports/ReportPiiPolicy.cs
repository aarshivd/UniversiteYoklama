using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services.Reports
{
    public static class ReportPiiPolicy
    {
        public static bool CanSeeFullPii(string? userRole) =>
            userRole is "Admin" or "SuperAdmin" or "AlfaAdmin";

        public static SessionStudentAttendanceDetailDto RedactSessionStudent(
            SessionStudentAttendanceDetailDto dto, string? userRole)
        {
            if (CanSeeFullPii(userRole)) return dto;

            return new SessionStudentAttendanceDetailDto
            {
                RecordId = dto.RecordId,
                StudentId = dto.StudentId,
                StudentNumber = dto.StudentNumber,
                StudentName = dto.StudentName,
                IsPresent = dto.IsPresent,
                AttendanceTime = dto.AttendanceTime,
                IsLocationValid = dto.IsLocationValid,
                DistanceFromClassroom = dto.DistanceFromClassroom,
                AttendanceStatus = dto.AttendanceStatus,
                IsExcused = dto.IsExcused,
                ExcuseReason = dto.ExcuseReason,
                ExcuseStatus = dto.ExcuseStatus,
                AttemptCount = dto.AttemptCount,
                LastAttemptTime = dto.LastAttemptTime,
                LastFailureReason = dto.LastFailureReason,
                MarkSource = dto.MarkSource,
                MarkedByName = dto.MarkedByName,
                ProfilePhotoUpdatedAt = dto.ProfilePhotoUpdatedAt,
                IpAddress = null,
                UserAgent = null,
                DeviceHash = null,
            };
        }

        public static AttendanceDetailDto RedactAttendanceDetail(
            AttendanceDetailDto dto, string? userRole)
        {
            if (CanSeeFullPii(userRole)) return dto;
            dto.IpAddress = null;
            dto.UserAgent = null;
            dto.DeviceHash = null;
            return dto;
        }
    }
}
