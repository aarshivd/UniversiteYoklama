using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class SuperAdminService : ISuperAdminService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<SuperAdminService> _logger;
        private readonly IRoleManagementService _roleManagementService;

        public SuperAdminService(
            ApplicationDbContext context, 
            ILogger<SuperAdminService> logger,
            IRoleManagementService roleManagementService)
        {
            _context = context;
            _logger = logger;
            _roleManagementService = roleManagementService;
        }

        // ============================================
        // BÖLÜM YÖNETİMİ
        // ============================================

        public async Task<DepartmentDetailDto> CreateDepartmentAsync(SuperAdminCreateDepartmentDto dto, int facultyId, int creatorId)
        {
            // Fakültenin var olup olmadığını kontrol et
            var faculty = await _context.Faculties
                .FirstOrDefaultAsync(f => f.Id == facultyId && f.IsActive);

            if (faculty == null)
            {
                throw new ArgumentException("Fakülte bulunamadı.");
            }

            // Aynı isimde bölüm var mı kontrol et
            var existingDepartment = await _context.Departments
                .AnyAsync(d => d.FacultyId == facultyId && d.Name.ToLower() == dto.Name.ToLower() && d.IsActive);

            if (existingDepartment)
            {
                throw new ArgumentException("Bu isimde bir bölüm zaten mevcut.");
            }

            var department = new Department
            {
                Name = dto.Name,
                Code = dto.Code,
                FacultyId = facultyId,
                IsActive = true,
                CreatedDate = DateTime.UtcNow
            };

            _context.Departments.Add(department);
            await _context.SaveChangesAsync();

            _logger.LogInformation("Yeni bölüm oluşturuldu: {DepartmentName}, Fakülte: {FacultyId}, Oluşturan: {CreatorId}", 
                dto.Name, facultyId, creatorId);

            return new DepartmentDetailDto
            {
                Id = department.Id,
                Name = department.Name,
                Code = department.Code,
                FacultyId = facultyId,
                FacultyName = faculty.Name,
                IsActive = department.IsActive,
                CreatedDate = department.CreatedDate,
                CourseCount = 0,
                StudentCount = 0,
                TeacherCount = 0,
                AdminName = null,
                AdminId = null
            };
        }

        public async Task<DepartmentDetailDto> UpdateDepartmentAsync(int departmentId, SuperAdminUpdateDepartmentDto dto, int facultyId)
        {
            var department = await _context.Departments
                .Include(d => d.Faculty)
                .FirstOrDefaultAsync(d => d.Id == departmentId && d.FacultyId == facultyId);

            if (department == null)
            {
                throw new ArgumentException("Bölüm bulunamadı veya bu fakülteye ait değil.");
            }

            // Aynı isimde başka bölüm var mı kontrol et
            var existingDepartment = await _context.Departments
                .AnyAsync(d => d.FacultyId == facultyId && d.Id != departmentId && 
                          d.Name.ToLower() == dto.Name.ToLower() && d.IsActive);

            if (existingDepartment)
            {
                throw new ArgumentException("Bu isimde başka bir bölüm zaten mevcut.");
            }

            department.Name = dto.Name;
            department.Code = dto.Code;
            department.IsActive = dto.IsActive;

            await _context.SaveChangesAsync();

            var admin = await _context.Users
                .FirstOrDefaultAsync(u => u.DepartmentId == departmentId && u.UserType == UserRoles.Admin && u.IsActive);

            return new DepartmentDetailDto
            {
                Id = department.Id,
                Name = department.Name,
                Code = department.Code,
                FacultyId = department.FacultyId,
                FacultyName = department.Faculty.Name,
                IsActive = department.IsActive,
                CreatedDate = department.CreatedDate,
                CourseCount = await _context.Courses.CountAsync(c => c.DepartmentId == departmentId && c.IsActive),
                StudentCount = await _context.Users.CountAsync(u => u.DepartmentId == departmentId && u.UserType == UserRoles.Student && u.IsActive),
                TeacherCount = await _context.Users.CountAsync(u => u.DepartmentId == departmentId && u.UserType == UserRoles.Teacher && u.IsActive),
                AdminId = admin?.Id,
                AdminName = admin != null ? $"{admin.FirstName} {admin.LastName}" : null
            };
        }

        public async Task<bool> DeleteDepartmentAsync(int departmentId, int facultyId)
        {
            var department = await _context.Departments
                .FirstOrDefaultAsync(d => d.Id == departmentId && d.FacultyId == facultyId && d.IsActive);

            if (department == null)
            {
                throw new ArgumentException("Bölüm bulunamadı veya bu fakülteye ait değil.");
            }

            // Bölümde aktif ders var mı kontrol et
            var hasCourses = await _context.Courses.AnyAsync(c => c.DepartmentId == departmentId && c.IsActive);
            if (hasCourses)
            {
                throw new InvalidOperationException("Aktif dersleri olan bölüm silinemez. Önce dersleri kaldırın.");
            }

            // Soft delete
            department.IsActive = false;
            await _context.SaveChangesAsync();

            _logger.LogInformation("Bölüm silindi (soft delete): {DepartmentId}", departmentId);
            return true;
        }

        public async Task<List<DepartmentDetailDto>> GetFacultyDepartmentsAsync(int facultyId)
        {
            var departments = await _context.Departments
                .Include(d => d.Faculty)
                .Where(d => d.FacultyId == facultyId && d.IsActive)
                .ToListAsync();

            var result = new List<DepartmentDetailDto>();

            foreach (var dept in departments)
            {
                var admin = await _context.Users
                    .FirstOrDefaultAsync(u => u.DepartmentId == dept.Id && u.UserType == UserRoles.Admin && u.IsActive);

                result.Add(new DepartmentDetailDto
                {
                    Id = dept.Id,
                    Name = dept.Name,
                    Code = dept.Code,
                    FacultyId = dept.FacultyId,
                    FacultyName = dept.Faculty.Name,
                    IsActive = dept.IsActive,
                    CreatedDate = dept.CreatedDate,
                    CourseCount = await _context.Courses.CountAsync(c => c.DepartmentId == dept.Id && c.IsActive),
                    StudentCount = await _context.Users.CountAsync(u => u.DepartmentId == dept.Id && u.UserType == UserRoles.Student && u.IsActive),
                    TeacherCount = await _context.Users.CountAsync(u => u.DepartmentId == dept.Id && u.UserType == UserRoles.Teacher && u.IsActive),
                    AdminId = admin?.Id,
                    AdminName = admin != null ? $"{admin.FirstName} {admin.LastName}" : null
                });
            }

            return result.OrderBy(d => d.Name).ToList();
        }

        public async Task<DepartmentDetailDto?> GetDepartmentDetailAsync(int departmentId, int facultyId)
        {
            var department = await _context.Departments
                .Include(d => d.Faculty)
                .FirstOrDefaultAsync(d => d.Id == departmentId && d.FacultyId == facultyId);

            if (department == null) return null;

            var admin = await _context.Users
                .FirstOrDefaultAsync(u => u.DepartmentId == departmentId && u.UserType == UserRoles.Admin && u.IsActive);

            return new DepartmentDetailDto
            {
                Id = department.Id,
                Name = department.Name,
                Code = department.Code,
                FacultyId = department.FacultyId,
                FacultyName = department.Faculty.Name,
                IsActive = department.IsActive,
                CreatedDate = department.CreatedDate,
                CourseCount = await _context.Courses.CountAsync(c => c.DepartmentId == departmentId && c.IsActive),
                StudentCount = await _context.Users.CountAsync(u => u.DepartmentId == departmentId && u.UserType == UserRoles.Student && u.IsActive),
                TeacherCount = await _context.Users.CountAsync(u => u.DepartmentId == departmentId && u.UserType == UserRoles.Teacher && u.IsActive),
                AdminId = admin?.Id,
                AdminName = admin != null ? $"{admin.FirstName} {admin.LastName}" : null
            };
        }

        // ============================================
        // FAKÜLTE RAPORLARI
        // ============================================

        public async Task<FacultyAttendanceOverviewDto> GetFacultyAttendanceOverviewAsync(int facultyId)
        {
            var faculty = await _context.Faculties
                .FirstOrDefaultAsync(f => f.Id == facultyId && f.IsActive);

            if (faculty == null)
            {
                throw new ArgumentException("Fakülte bulunamadı.");
            }

            var departments = await _context.Departments
                .Where(d => d.FacultyId == facultyId && d.IsActive)
                .ToListAsync();

            var departmentIds = departments.Select(d => d.Id).ToList();

            var totalStudents = await _context.Users
                .CountAsync(u => departmentIds.Contains(u.DepartmentId ?? 0) && u.UserType == UserRoles.Student && u.IsActive);

            var totalTeachers = await _context.Users
                .CountAsync(u => u.FacultyId == facultyId && u.UserType == UserRoles.Teacher && u.IsActive);

            var totalCourses = await _context.Courses
                .CountAsync(c => departmentIds.Contains(c.DepartmentId ?? 0) && c.IsActive);

            var sessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Where(s => departmentIds.Contains(s.Course.DepartmentId ?? 0))
                .ToListAsync();

            var attendanceRecords = await _context.AttendanceRecords
                .Include(ar => ar.Session)
                .ThenInclude(s => s.Course)
                .Where(ar => departmentIds.Contains(ar.Session.Course.DepartmentId ?? 0))
                .ToListAsync();

            double overallAttendanceRate = 0;
            if (attendanceRecords.Any())
            {
                overallAttendanceRate = (double)attendanceRecords.Count(ar => ar.IsPresent) / attendanceRecords.Count * 100;
            }

            var departmentSummaries = new List<DepartmentAttendanceSummaryDto>();
            foreach (var dept in departments)
            {
                var summary = await GetDepartmentAttendanceSummaryAsync(dept.Id, facultyId);
                if (summary != null)
                {
                    departmentSummaries.Add(summary);
                }
            }

            return new FacultyAttendanceOverviewDto
            {
                FacultyId = faculty.Id,
                FacultyName = faculty.Name,
                TotalDepartments = departments.Count,
                TotalCourses = totalCourses,
                TotalStudents = totalStudents,
                TotalTeachers = totalTeachers,
                TotalSessions = sessions.Count,
                OverallAttendanceRate = Math.Round(overallAttendanceRate, 2),
                DepartmentSummaries = departmentSummaries.OrderBy(d => d.DepartmentName).ToList()
            };
        }

        public async Task<List<FacultyCourseAttendanceDto>> GetFacultyCourseAttendanceAsync(int facultyId, int? departmentId = null)
        {
            var query = _context.Courses
                .Include(c => c.Department)
                .Include(c => c.Teacher)
                .Include(c => c.AttendanceSessions)
                    .ThenInclude(s => s.AttendanceRecords)
                .Include(c => c.StudentCourses)
                .Where(c => c.Department != null && c.Department.FacultyId == facultyId && c.IsActive);

            if (departmentId.HasValue)
            {
                query = query.Where(c => c.DepartmentId == departmentId);
            }

            var courses = await query.ToListAsync();

            return courses.Select(c =>
            {
                var totalRecords = c.AttendanceSessions.SelectMany(s => s.AttendanceRecords).Count();
                var presentRecords = c.AttendanceSessions.SelectMany(s => s.AttendanceRecords).Count(ar => ar.IsPresent);
                var attendanceRate = totalRecords > 0 ? (double)presentRecords / totalRecords * 100 : 0;

                return new FacultyCourseAttendanceDto
                {
                    CourseId = c.Id,
                    CourseCode = c.CourseCode,
                    CourseName = c.CourseName,
                    CourseType = c.CourseType,
                    DepartmentId = c.DepartmentId,
                    DepartmentName = c.Department?.Name ?? "",
                    TeacherId = c.TeacherId,
                    TeacherName = c.Teacher != null ? $"{c.Teacher.FirstName} {c.Teacher.LastName}" : "",
                    StudentCount = c.StudentCourses.Count,
                    TotalSessions = c.AttendanceSessions.Count,
                    AttendanceRate = Math.Round(attendanceRate, 2),
                    StudentsAtRisk = 0, // TODO: Risk hesaplama
                    LastSessionDate = c.AttendanceSessions.OrderByDescending(s => s.CreatedDate).FirstOrDefault()?.CreatedDate
                };
            }).OrderBy(c => c.DepartmentName).ThenBy(c => c.CourseName).ToList();
        }

        public async Task<DepartmentAttendanceSummaryDto?> GetDepartmentAttendanceSummaryAsync(int departmentId, int facultyId)
        {
            var department = await _context.Departments
                .FirstOrDefaultAsync(d => d.Id == departmentId && d.FacultyId == facultyId && d.IsActive);

            if (department == null) return null;

            var admin = await _context.Users
                .FirstOrDefaultAsync(u => u.DepartmentId == departmentId && u.UserType == UserRoles.Admin && u.IsActive);

            var courseCount = await _context.Courses.CountAsync(c => c.DepartmentId == departmentId && c.IsActive);
            var studentCount = await _context.Users.CountAsync(u => u.DepartmentId == departmentId && u.UserType == UserRoles.Student && u.IsActive);
            var teacherCount = await _context.Users.CountAsync(u => u.DepartmentId == departmentId && u.UserType == UserRoles.Teacher && u.IsActive);

            var sessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Where(s => s.Course.DepartmentId == departmentId)
                .CountAsync();

            var attendanceRecords = await _context.AttendanceRecords
                .Include(ar => ar.Session)
                .ThenInclude(s => s.Course)
                .Where(ar => ar.Session.Course.DepartmentId == departmentId)
                .ToListAsync();

            double attendanceRate = 0;
            if (attendanceRecords.Any())
            {
                attendanceRate = (double)attendanceRecords.Count(ar => ar.IsPresent) / attendanceRecords.Count * 100;
            }

            return new DepartmentAttendanceSummaryDto
            {
                DepartmentId = department.Id,
                DepartmentName = department.Name,
                DepartmentCode = department.Code,
                CourseCount = courseCount,
                StudentCount = studentCount,
                TeacherCount = teacherCount,
                TotalSessions = sessions,
                AttendanceRate = Math.Round(attendanceRate, 2),
                StudentsAtRisk = 0, // TODO: Risk hesaplama
                AdminName = admin != null ? $"{admin.FirstName} {admin.LastName}" : null
            };
        }

        public async Task<List<StudentRiskDto>> GetFacultyStudentsAtRiskAsync(int facultyId, int? departmentId = null)
        {
            // Bu metod, devamsızlık limiti aşmak üzere olan öğrencileri listeleyecek
            // Şimdilik boş liste döndürüyoruz - gerçek implementasyon için ReportService ile entegrasyon gerekli
            return new List<StudentRiskDto>();
        }

        // ============================================
        // KULLANICI YÖNETİMİ
        // ============================================

        public async Task<List<UserManagementDto>> GetFacultyUsersAsync(int facultyId, string? userType = null)
        {
            var query = _context.Users
                .Include(u => u.Faculty)
                .Include(u => u.Department)
                .Include(u => u.Promoter)
                .Where(u => u.FacultyId == facultyId || 
                           (u.Department != null && u.Department.FacultyId == facultyId));

            if (!string.IsNullOrEmpty(userType))
            {
                query = query.Where(u => u.UserType == userType);
            }

            return await query
                .Select(u => new UserManagementDto
                {
                    Id = u.Id,
                    Email = u.Email,
                    FirstName = u.FirstName,
                    LastName = u.LastName,
                    UserType = u.UserType,
                    StudentNumber = u.StudentNumber,
                    IsEmailVerified = u.IsEmailVerified,
                    IsActive = u.IsActive,
                    FacultyId = u.FacultyId,
                    FacultyName = u.Faculty != null ? u.Faculty.Name : null,
                    DepartmentId = u.DepartmentId,
                    DepartmentName = u.Department != null ? u.Department.Name : null,
                    CreatedDate = u.CreatedDate,
                    UpdatedDate = u.UpdatedDate,
                    PromotedBy = u.PromotedBy,
                    PromotedByName = u.Promoter != null ? $"{u.Promoter.FirstName} {u.Promoter.LastName}" : null,
                    PromotedDate = u.PromotedDate
                })
                .OrderBy(u => u.UserType)
                .ThenBy(u => u.LastName)
                .ToListAsync();
        }

        public async Task<List<FacultyTeacherDto>> GetPromotableTeachersAsync(int facultyId)
        {
            return await _roleManagementService.GetFacultyTeachersAsync(facultyId);
        }

        public async Task<RoleChangeResultDto> AssignDepartmentAdvisorAsync(int teacherId, int departmentId, int superAdminId, int facultyId)
        {
            return await _roleManagementService.PromoteTeacherToAdminAsync(
                new PromoteToAdminDto { TeacherId = teacherId, DepartmentId = departmentId },
                superAdminId,
                facultyId
            );
        }

        public async Task<RoleChangeResultDto> RemoveDepartmentAdvisorAsync(int adminId, int superAdminId, int facultyId)
        {
            return await _roleManagementService.DemoteAdminToTeacherAsync(
                new DemoteToTeacherDto { AdminId = adminId },
                superAdminId,
                facultyId
            );
        }
    }
}