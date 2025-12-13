using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public interface IScheduleService
    {
        Task<List<ExpandedSessionDto>> GetExpandedScheduleAsync(
            DateTime startDate,
            DateTime endDate,
            List<Course> courses);

        Task<List<ExpandedSessionDto>> GetExpandedScheduleAsync(
            DateTime startDate,
            DateTime endDate,
            int? courseId,
            int userId,
            string? userRole);

        Task<bool> CheckSessionConflictAsync(
            int courseId,
            DateTime date,
            TimeSpan startTime,
            TimeSpan endTime);

        Task<ConflictCheckResult> CheckSessionTemplateConflictAsync(
            int courseId, int teacherId, int classroomId,
            int dayOfWeek, TimeSpan startTime, TimeSpan endTime);

        Task<ConflictCheckResult> CheckSingleSessionTeacherConflictAsync(
            int teacherId, DateTime startDateTime, DateTime endDateTime);

        Task<ConflictCheckResult> CheckSingleSessionClassroomConflictAsync(
            int classroomId, DateTime startDateTime, DateTime endDateTime);

        Task<List<Course>> GetTeacherCoursesAsync(int teacherId, DateTime startDate, DateTime endDate);

        Task<List<Course>> GetStudentCoursesAsync(int studentId, DateTime startDate, DateTime endDate);

        Task<WeeklyScheduleDto> GetStudentWeeklyScheduleAsync(int studentId);

        Task<WeeklyScheduleDto> GetTeacherWeeklyScheduleAsync(int teacherId);

        Task<WeeklyScheduleDto> GetDepartmentWeeklyScheduleAsync(int departmentId);
    }

    public class ScheduleService : IScheduleService
    {
        private readonly ApplicationDbContext _context;

        public ScheduleService(ApplicationDbContext context)
        {
            _context = context;
        }

        public Task<List<ExpandedSessionDto>> GetExpandedScheduleAsync(
            DateTime startDate,
            DateTime endDate,
            List<Course> courses)
        {
            var expandedSessions = new List<ExpandedSessionDto>();

            foreach (var course in courses)
            {
                // SessionTemplate'lardan oturumlar oluştur
                foreach (var template in course.SessionTemplates.Where(st => st.IsActive))
                {
                    var sessionsFromTemplate = GenerateSessionsFromTemplate(
                        template, course, startDate, endDate);
                    expandedSessions.AddRange(sessionsFromTemplate);
                }

                // SingleSession'ları ekle
                var singleSessions = course.SingleSessions
                    .Where(ss => ss.IsActive &&
                                ss.StartDateTime >= startDate &&
                                ss.StartDateTime <= endDate);

                foreach (var single in singleSessions)
                {
                    expandedSessions.Add(new ExpandedSessionDto
                    {
                        Id = $"single_{single.Id}",
                        CourseId = course.Id,
                        CourseName = course.CourseName,
                        CourseCode = course.CourseCode,
                        TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                        ClassroomName = single.Classroom?.Name ?? string.Empty,
                        BuildingName = single.Classroom?.BuildingName ?? string.Empty,
                        SessionType = single.SessionType,
                        Date = single.StartDateTime.Date,
                        StartTime = single.StartDateTime.TimeOfDay,
                        EndTime = single.EndDateTime.TimeOfDay,
                        StartDateTime = single.StartDateTime,
                        EndDateTime = single.EndDateTime,
                        IsOneTime = true,
                        Notes = single.Notes
                    });
                }
            }

            return Task.FromResult(expandedSessions.OrderBy(s => s.StartDateTime).ToList());
        }

        public async Task<List<ExpandedSessionDto>> GetExpandedScheduleAsync(
            DateTime startDate,
            DateTime endDate,
            int? courseId,
            int userId,
            string? userRole)
        {
            List<Course> courses;

            if (userRole == "Teacher")
            {
                courses = await GetTeacherCoursesAsync(userId, startDate, endDate);
            }
            else if (userRole == "Student")
            {
                courses = await GetStudentCoursesAsync(userId, startDate, endDate);
            }
            else if (userRole == "Admin")
            {
                // Admin tüm dersleri görebilir
                var query = _context.Courses
                    .Include(c => c.Teacher)
                    .Include(c => c.Classroom)
                    .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                        .ThenInclude(st => st.Classroom)
                    .Include(c => c.SingleSessions.Where(ss => ss.IsActive))
                        .ThenInclude(ss => ss.Classroom)
                    .Where(c => c.IsActive);

                if (courseId.HasValue)
                {
                    query = query.Where(c => c.Id == courseId.Value);
                }

                courses = await query.ToListAsync();
            }
            else
            {
                courses = new List<Course>();
            }

            // Belirli bir ders filtrelemesi varsa uygula
            if (courseId.HasValue)
            {
                courses = courses.Where(c => c.Id == courseId.Value).ToList();
            }

            return await GetExpandedScheduleAsync(startDate, endDate, courses);
        }

        public async Task<bool> CheckSessionConflictAsync(
            int courseId,
            DateTime date,
            TimeSpan startTime,
            TimeSpan endTime)
        {
            var startDateTime = date.Add(startTime);
            var endDateTime = date.Add(endTime);

            // Dersi getir
            var course = await _context.Courses
                .Include(c => c.Teacher)
                .FirstOrDefaultAsync(c => c.Id == courseId);

            if (course == null)
                return false;

            // Öğretmen çakışması
            var teacherConflict = await _context.SingleSessions
                .Include(ss => ss.Course)
                .AnyAsync(ss => ss.IsActive &&
                               ss.Course.TeacherId == course.TeacherId &&
                               ss.CourseId != courseId &&
                               ss.StartDateTime < endDateTime && ss.EndDateTime > startDateTime);

            if (teacherConflict)
                return true;

            // Derslik çakışması
            if (course.ClassroomId > 0)
            {
                var classroomConflict = await _context.SingleSessions
                    .AnyAsync(ss => ss.IsActive &&
                                   ss.ClassroomId == course.ClassroomId &&
                                   ss.CourseId != courseId &&
                                   ss.StartDateTime < endDateTime && ss.EndDateTime > startDateTime);

                if (classroomConflict)
                    return true;
            }

            return false;
        }

        public async Task<List<Course>> GetTeacherCoursesAsync(int teacherId, DateTime startDate, DateTime endDate)
        {
            return await _context.Courses
                .Include(c => c.Teacher)
                .Include(c => c.Classroom)
                .Include(c => c.SessionTemplates.Where(st => st.IsActive))
                    .ThenInclude(st => st.Classroom)
                .Include(c => c.SingleSessions.Where(ss => ss.IsActive))
                    .ThenInclude(ss => ss.Classroom)
                .Where(c => c.TeacherId == teacherId && c.IsActive)
                .ToListAsync();
        }

        public async Task<List<Course>> GetStudentCoursesAsync(int studentId, DateTime startDate, DateTime endDate)
        {
            var enrolledCourses = await _context.StudentCourses
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.Teacher)
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.Classroom)
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.SessionTemplates.Where(st => st.IsActive))
                        .ThenInclude(st => st.Classroom)
                .Include(sc => sc.Course)
                    .ThenInclude(c => c.SingleSessions.Where(ss => ss.IsActive))
                        .ThenInclude(ss => ss.Classroom)
                .Where(sc => sc.StudentId == studentId && sc.IsActive)
                .ToListAsync();

            return enrolledCourses.Select(sc => sc.Course).ToList();
        }

        private List<ExpandedSessionDto> GenerateSessionsFromTemplate(
            SessionTemplate template, 
            Course course, 
            DateTime startDate, 
            DateTime endDate)
        {
            var sessions = new List<ExpandedSessionDto>();
            var current = startDate;

            // İlk uygun günü bul (template.DayOfWeek ile eşleşen)
            while ((int)current.DayOfWeek != template.DayOfWeek && current <= endDate)
            {
                current = current.AddDays(1);
            }

            // Haftalık oturumları oluştur
            while (current <= endDate)
            {
                sessions.Add(new ExpandedSessionDto
                {
                    Id = $"template_{template.Id}_{current:yyyyMMdd}",
                    CourseId = course.Id,
                    CourseName = course.CourseName,
                    CourseCode = course.CourseCode,
                    TeacherName = $"{course.Teacher.FirstName} {course.Teacher.LastName}",
                    ClassroomName = template.Classroom?.Name ?? string.Empty,
                    BuildingName = template.Classroom?.BuildingName ?? string.Empty,
                    SessionType = template.SessionType,
                    Date = current.Date,
                    StartTime = template.StartTime,
                    EndTime = template.EndTime,
                    StartDateTime = current.Date.Add(template.StartTime),
                    EndDateTime = current.Date.Add(template.EndTime),
                    IsOneTime = false,
                    TemplateId = template.Id,
                    Notes = null
                });

                current = current.AddDays(7);
            }

            return sessions;
        }

        public async Task<ConflictCheckResult> CheckSessionTemplateConflictAsync(
            int courseId, int teacherId, int classroomId, 
            int dayOfWeek, TimeSpan startTime, TimeSpan endTime)
        {
            var conflicts = new List<string>();

            // Öğretmen çakışmasını kontrol et
            var teacherConflict = await _context.SessionTemplates
                .Include(st => st.Course)
                .Where(st => st.IsActive && 
                            st.Course.TeacherId == teacherId && 
                            st.DayOfWeek == dayOfWeek &&
                            st.Course.Id != courseId &&
                            ((st.StartTime <= startTime && st.EndTime > startTime) ||
                             (st.StartTime < endTime && st.EndTime >= endTime) ||
                             (st.StartTime >= startTime && st.EndTime <= endTime)))
                .Select(st => st.Course.CourseName)
                .FirstOrDefaultAsync();

            if (teacherConflict != null)
            {
                conflicts.Add($"Öğretmen {teacherConflict} dersi ile çakışıyor");
            }

            // Derslik çakışmasını kontrol et
            var classroomConflict = await _context.SessionTemplates
                .Include(st => st.Course)
                .ThenInclude(c => c.Classroom)
                .Where(st => st.IsActive && 
                            st.Course.Classroom.Id == classroomId && 
                            st.DayOfWeek == dayOfWeek &&
                            st.Course.Id != courseId &&
                            ((st.StartTime <= startTime && st.EndTime > startTime) ||
                             (st.StartTime < endTime && st.EndTime >= endTime) ||
                             (st.StartTime >= startTime && st.EndTime <= endTime)))
                .Select(st => st.Course.CourseName)
                .FirstOrDefaultAsync();

            if (classroomConflict != null)
            {
                conflicts.Add($"Derslik {classroomConflict} dersi ile çakışıyor");
            }

            return new ConflictCheckResult
            {
                HasConflict = conflicts.Any(),
                ConflictMessages = conflicts
            };
        }

        public async Task<ConflictCheckResult> CheckSingleSessionTeacherConflictAsync(
            int teacherId, DateTime startDateTime, DateTime endDateTime)
        {
            var conflicts = new List<string>();

            var conflict = await _context.SingleSessions
                .Include(ss => ss.Course)
                .ThenInclude(c => c.Teacher)
                .Where(ss => ss.IsActive && 
                            ss.Course.TeacherId == teacherId &&
                            ((ss.StartDateTime <= startDateTime && ss.EndDateTime > startDateTime) ||
                             (ss.StartDateTime < endDateTime && ss.EndDateTime >= endDateTime) ||
                             (ss.StartDateTime >= startDateTime && ss.EndDateTime <= endDateTime)))
                .Select(ss => new { 
                    CourseName = ss.Course.CourseName, 
                    Start = ss.StartDateTime, 
                    End = ss.EndDateTime 
                })
                .FirstOrDefaultAsync();

            if (conflict != null)
            {
                conflicts.Add($"Öğretmen {conflict.CourseName} dersi ile çakışıyor ({conflict.Start:dd.MM.yyyy HH:mm} - {conflict.End:HH:mm})");
            }

            return new ConflictCheckResult
            {
                HasConflict = conflicts.Any(),
                ConflictMessages = conflicts
            };
        }

        public async Task<ConflictCheckResult> CheckSingleSessionClassroomConflictAsync(
            int classroomId, DateTime startDateTime, DateTime endDateTime)
        {
            var conflicts = new List<string>();

            var conflict = await _context.SingleSessions
                .Include(ss => ss.Course)
                .ThenInclude(c => c.Classroom)
                .Where(ss => ss.IsActive && 
                            ss.Classroom.Id == classroomId &&
                            ((ss.StartDateTime <= startDateTime && ss.EndDateTime > startDateTime) ||
                             (ss.StartDateTime < endDateTime && ss.EndDateTime >= endDateTime) ||
                             (ss.StartDateTime >= startDateTime && ss.EndDateTime <= endDateTime)))
                .Select(ss => new { 
                    CourseName = ss.Course.CourseName, 
                    Start = ss.StartDateTime, 
                    End = ss.EndDateTime 
                })
                .FirstOrDefaultAsync();

            if (conflict != null)
            {
                conflicts.Add($"Derslik {conflict.CourseName} dersi ile çakışıyor ({conflict.Start:dd.MM.yyyy HH:mm} - {conflict.End:HH:mm})");
            }

            return new ConflictCheckResult
            {
                HasConflict = conflicts.Any(),
                ConflictMessages = conflicts
            };
        }

        public async Task<WeeklyScheduleDto> GetStudentWeeklyScheduleAsync(int studentId)
        {
            var schedule = new WeeklyScheduleDto
            {
                UserId = studentId,
                UserName = "Student",
                UserRole = "Student",
                Days = new List<ScheduleDayDto>()
            };
            return await Task.FromResult(schedule);
        }

        public async Task<WeeklyScheduleDto> GetTeacherWeeklyScheduleAsync(int teacherId)
        {
            var schedule = new WeeklyScheduleDto
            {
                UserId = teacherId,
                UserName = "Teacher",
                UserRole = "Teacher",
                Days = new List<ScheduleDayDto>()
            };
            return await Task.FromResult(schedule);
        }

        public async Task<WeeklyScheduleDto> GetDepartmentWeeklyScheduleAsync(int departmentId)
        {
            var schedule = new WeeklyScheduleDto
            {
                UserId = departmentId,
                UserName = "Department",
                UserRole = "Admin",
                Days = new List<ScheduleDayDto>()
            };
            return await Task.FromResult(schedule);
        }
    }

    // DTOs for expanded sessions
    public class ExpandedSessionDto
    {
        public required string Id { get; set; } // Unique identifier for frontend
        public int CourseId { get; set; }
        public required string CourseName { get; set; }
        public required string CourseCode { get; set; }
        public required string TeacherName { get; set; }
        public required string ClassroomName { get; set; }
        public required string BuildingName { get; set; }
        public required string SessionType { get; set; }
        public DateTime Date { get; set; }
        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }
        public DateTime StartDateTime { get; set; }
        public DateTime EndDateTime { get; set; }
        public bool IsOneTime { get; set; }
        public int? TemplateId { get; set; }
        public string? Notes { get; set; }
    }

    // Conflict check result DTO
    public class ConflictCheckResult
    {
        public bool HasConflict { get; set; }
        public List<string> ConflictMessages { get; set; } = new List<string>();
    }
}