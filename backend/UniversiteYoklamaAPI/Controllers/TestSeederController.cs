using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace UniversiteYoklamaAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class TestSeederController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public TestSeederController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpPost("seed")]
        public async Task<IActionResult> Seed()
        {
            var testRunId = Guid.NewGuid().ToString().Substring(0, 5);
            var defaultPassword = BCrypt.Net.BCrypt.HashPassword("Test1234!");

            var semester = await _context.Semesters.FirstOrDefaultAsync(s => s.IsActive);
            if (semester == null)
            {
                semester = new Semester
                {
                    Name = $"2026 Güz (Test {testRunId})",
                    AcademicYear = "2026-2027",
                    Term = "Fall",
                    StartDate = DateTime.UtcNow.AddMonths(-1),
                    EndDate = DateTime.UtcNow.AddMonths(2),
                    IsActive = true,
                    CreatedDate = DateTime.UtcNow
                };
                _context.Semesters.Add(semester);
                await _context.SaveChangesAsync();
            }

            // Create Classrooms (10)
            var classrooms = new List<Classroom>();
            for (int i = 0; i < 10; i++)
            {
                var cr = new Classroom
                {
                    Name = $"Test_Sinif_{testRunId}_{i}",
                    Capacity = 100,
                    Latitude = 38.333333m,
                    Longitude = 38.333333m,
                    Tolerance = 50,
                    IsActive = true,
                    CreatedDate = DateTime.UtcNow,
                    CreatedBy = 1 // assuming user 1 exists, or could be null? Let's check if it allows null.
                };
                classrooms.Add(cr);
            }
            // Temporarily ignore CreatedBy for Classroom if it requires it, let's see. Let's just not set it if it's nullable or set to 1.
            // If the model requires CreatedBy, we might need a superadmin. 
            // We can just get first user.
            var firstUser = await _context.Users.FirstOrDefaultAsync();
            if (firstUser != null)
            {
                classrooms.ForEach(c => c.CreatedBy = firstUser.Id);
            }
            _context.Classrooms.AddRange(classrooms);
            await _context.SaveChangesAsync();

            // Create Teachers (20)
            var teachers = new List<User>();
            for (int i = 0; i < 20; i++)
            {
                var teacher = new User
                {
                    Email = $"teacher_{testRunId}_{i}@test.com",
                    FirstName = "Ogretmen",
                    LastName = i.ToString(),
                    PasswordHash = defaultPassword,
                    UserType = UserRoles.Teacher,
                    IsActive = true,
                    IsEmailVerified = true,
                    CreatedDate = DateTime.UtcNow,
                    FacultyId = 1,
                    DepartmentId = 1
                };
                teachers.Add(teacher);
            }
            _context.Users.AddRange(teachers);
            
            // Create Students (500)
            var students = new List<User>();
            for (int i = 0; i < 500; i++)
            {
                var student = new User
                {
                    Email = $"student_{testRunId}_{i}@test.com",
                    FirstName = "Ogrenci",
                    LastName = i.ToString(),
                    PasswordHash = defaultPassword,
                    UserType = UserRoles.Student,
                    StudentNumber = $"S{testRunId}{i:D4}",
                    IsActive = true,
                    IsEmailVerified = true,
                    CreatedDate = DateTime.UtcNow,
                    FacultyId = 1,
                    DepartmentId = 1
                };
                students.Add(student);
            }
            _context.Users.AddRange(students);
            await _context.SaveChangesAsync();

            // Create Courses (200)
            var courses = new List<Course>();
            for (int i = 0; i < 200; i++)
            {
                var teacherIndex = i % 20;
                var course = new Course
                {
                    CourseCode = $"TEST_{testRunId}_{i:D3}",
                    CourseName = $"Test Dersi {i}",
                    CourseType = "FaceToFace",
                    DepartmentId = 1,
                    TeacherId = teachers[teacherIndex].Id,
                    SemesterId = semester.Id,
                    IsActive = true,
                    CreatedDate = DateTime.UtcNow,
                    CreatedBy = firstUser?.Id
                };
                courses.Add(course);
            }
            _context.Courses.AddRange(courses);
            await _context.SaveChangesAsync();

            // Assign Students and SessionTemplates
            var studentCourses = new List<StudentCourse>();
            var sessionTemplates = new List<SessionTemplate>();

            for (int i = 0; i < 200; i++)
            {
                int slotIndex = i / 10; // 0 to 19
                int classIndex = i % 10; // 0 to 9
                
                int dayIndex = slotIndex / 4; // 0 to 4 (Monday to Friday)
                int timeSlot = slotIndex % 4; // 0 to 3
                
                var dayOfWeek = (DayOfWeek)(dayIndex + 1); // Monday to Friday
                var startTime = new TimeSpan(8 + (timeSlot * 2), 0, 0); 
                if (timeSlot == 2) startTime = new TimeSpan(13, 0, 0);
                if (timeSlot == 3) startTime = new TimeSpan(15, 0, 0);
                
                var endTime = startTime.Add(new TimeSpan(1, 50, 0)); // 1 hour 50 mins

                sessionTemplates.Add(new SessionTemplate
                {
                    CourseId = courses[i].Id,
                    ClassroomId = classrooms[classIndex].Id,
                    DayOfWeek = dayOfWeek,
                    StartTime = startTime,
                    EndTime = endTime,
                    SessionType = "FaceToFace",
                    IsActive = true,
                    CreatedBy = firstUser?.Id
                });

                // Assign students. Group i%10 takes this course.
                int studentGroup = classIndex; 
                for (int s = 0; s < 50; s++)
                {
                    int studentIndex = (studentGroup * 50) + s;
                    studentCourses.Add(new StudentCourse
                    {
                        StudentId = students[studentIndex].Id,
                        CourseId = courses[i].Id,
                        SemesterId = semester.Id,
                        IsActive = true,
                        RegistrationDate = DateTime.UtcNow
                    });
                }
            }

            _context.SessionTemplates.AddRange(sessionTemplates);
            await _context.StudentCourses.AddRangeAsync(studentCourses);
            await _context.SaveChangesAsync();

            // Generate Past Attendance Sessions
            var sessions = new List<AttendanceSession>();
            var records = new List<AttendanceRecord>();
            var rnd = new Random();
            var today = DateTime.UtcNow.Date;
            
            for (int w = 1; w <= 4; w++)
            {
                foreach (var template in sessionTemplates)
                {
                    int daysToSubtract = ((int)today.DayOfWeek - (int)template.DayOfWeek + 7) % 7;
                    if (daysToSubtract == 0) daysToSubtract = 7;
                    
                    var sessionDate = today.AddDays(-(w * 7) - daysToSubtract + 7);
                    while (sessionDate.DayOfWeek != template.DayOfWeek)
                        sessionDate = sessionDate.AddDays(1);

                    var sessionStart = sessionDate.Add(template.StartTime);
                    var sessionEnd = sessionDate.Add(template.EndTime);

                    if (sessionStart > DateTime.UtcNow) continue;

                    var attSession = new AttendanceSession
                    {
                        CourseId = template.CourseId,
                        ClassroomId = template.ClassroomId.Value,
                        TeacherId = courses.First(c => c.Id == template.CourseId).TeacherId,
                        StartTime = sessionStart,
                        EndTime = sessionEnd,
                        IsActive = false,
                        IsClosed = true,
                        SessionCode = Guid.NewGuid().ToString().Substring(0, 6),
                        SessionType = template.SessionType
                    };
                    sessions.Add(attSession);
                }
            }
            
            _context.AttendanceSessions.AddRange(sessions);
            await _context.SaveChangesAsync(); 
            
            foreach (var s in sessions)
            {
                var courseStuds = studentCourses.Where(sc => sc.CourseId == s.CourseId).ToList();
                foreach (var sc in courseStuds)
                {
                    bool isPresent = rnd.Next(100) < 85;
                    var rec = new AttendanceRecord
                    {
                        SessionId = s.Id,
                        StudentId = sc.StudentId,
                        Timestamp = s.StartTime.AddMinutes(rnd.Next(5, 20)),
                        IsPresent = isPresent,
                        MarkSource = AttendanceMarkSource.Qr,
                        Status = isPresent ? AttendanceStatus.PresentOnTime : AttendanceStatus.Absent,
                        IsLocationValid = isPresent,
                        LocationLatitude = isPresent ? classrooms.First(c => c.Id == s.ClassroomId).Latitude : null,
                        LocationLongitude = isPresent ? classrooms.First(c => c.Id == s.ClassroomId).Longitude : null
                    };
                    records.Add(rec);
                }
            }
            
            for (int i = 0; i < records.Count; i += 5000)
            {
                var chunk = records.Skip(i).Take(5000);
                _context.AttendanceRecords.AddRange(chunk);
                await _context.SaveChangesAsync();
            }

            return Ok(new { 
                Message = "Veritabanı başarıyla test verileriyle dolduruldu.",
                TestRunId = testRunId,
                TeachersCreated = teachers.Count,
                StudentsCreated = students.Count,
                CoursesCreated = courses.Count,
                SessionTemplatesCreated = sessionTemplates.Count,
                StudentCoursesCreated = studentCourses.Count,
                PastSessionsCreated = sessions.Count,
                AttendanceRecordsCreated = records.Count
            });
        }
    }
}
