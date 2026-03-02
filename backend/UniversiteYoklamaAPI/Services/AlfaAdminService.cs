using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class AlfaAdminService : IAlfaAdminService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<AlfaAdminService> _logger;
        private readonly IRoleManagementService _roleManagementService;
        private readonly IAbsenceLimitService _absenceLimitService;

        public AlfaAdminService(
            ApplicationDbContext context,
            ILogger<AlfaAdminService> logger,
            IRoleManagementService roleManagementService,
            IAbsenceLimitService absenceLimitService)
        {
            _context = context;
            _logger = logger;
            _roleManagementService = roleManagementService;
            _absenceLimitService = absenceLimitService;
        }

        // ============================================
        // ÜNİVERSİTE RAPORLARI
        // ============================================

        public async Task<UniversityAttendanceOverviewDto> GetUniversityAttendanceOverviewAsync()
        {
            var faculties = await _context.Faculties.Where(f => f.IsActive).ToListAsync();
            var departments = await _context.Departments.Where(d => d.IsActive).ToListAsync();
            var courses = await _context.Courses.Where(c => c.IsActive).ToListAsync();
            var users = await _context.Users.Where(u => u.IsActive).ToListAsync();
            var sessions = await _context.AttendanceSessions.ToListAsync();
            var attendanceRecords = await _context.AttendanceRecords.ToListAsync();

            double overallAttendanceRate = 0;
            if (attendanceRecords.Any())
            {
                overallAttendanceRate = (double)attendanceRecords.Count(ar => ar.IsPresent) / attendanceRecords.Count * 100;
            }

            var facultySummaries = new List<FacultyAttendanceSummaryDto>();
            foreach (var faculty in faculties)
            {
                var facultyDepts = departments.Where(d => d.FacultyId == faculty.Id).Select(d => d.Id).ToList();
                var facultyCourses = courses.Where(c => facultyDepts.Contains(c.DepartmentId ?? 0)).ToList();
                var facultyStudents = users.Where(u => facultyDepts.Contains(u.DepartmentId ?? 0) && u.UserType == UserRoles.Student).Count();
                var facultyTeachers = users.Where(u => u.FacultyId == faculty.Id && u.UserType == UserRoles.Teacher).Count();
                
                var dean = users.FirstOrDefault(u => u.Id == faculty.DeanId);

                var facultySessions = await _context.AttendanceSessions
                    .Include(s => s.Course)
                    .Where(s => facultyDepts.Contains(s.Course.DepartmentId ?? 0))
                    .CountAsync();

                var facultyRecords = await _context.AttendanceRecords
                    .Include(ar => ar.Session)
                    .ThenInclude(s => s.Course)
                    .Where(ar => facultyDepts.Contains(ar.Session.Course.DepartmentId ?? 0))
                    .ToListAsync();

                double facultyRate = 0;
                if (facultyRecords.Any())
                {
                    facultyRate = (double)facultyRecords.Count(ar => ar.IsPresent) / facultyRecords.Count * 100;
                }

                // Risk hesaplama: Her bölüm için devamsızlık limitini aşan öğrencileri bul
                var allRiskLimits = new List<DTOs.StudentAbsenceLimitDto>();
                foreach (var deptId in facultyDepts)
                {
                    try
                    {
                        var deptRisk = await _absenceLimitService.GetAtRiskStudentsAsync(deptId);
                        allRiskLimits.AddRange(deptRisk);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogWarning(ex, "Bölüm {DeptId} risk hesaplama hatası", deptId);
                    }
                }

                var distinctAtRiskStudents = allRiskLimits.Select(r => r.StudentId).Distinct().Count();
                var exceededStudents = allRiskLimits
                    .Where(r => r.OverallRiskLevel == AbsenceRiskLevel.Exceeded)
                    .Select(r => r.StudentId).Distinct().Count();

                facultySummaries.Add(new FacultyAttendanceSummaryDto
                {
                    FacultyId = faculty.Id,
                    FacultyName = faculty.Name,
                    FacultyCode = faculty.Code,
                    DeanName = dean != null ? $"{dean.FirstName} {dean.LastName}" : null,
                    DepartmentCount = facultyDepts.Count,
                    CourseCount = facultyCourses.Count,
                    StudentCount = facultyStudents,
                    TeacherCount = facultyTeachers,
                    TotalSessions = facultySessions,
                    AttendanceRate = Math.Round(facultyRate, 2),
                    StudentsAtRisk = distinctAtRiskStudents,
                    StudentsExceeded = exceededStudents,
                    StudentsContinuing = facultyStudents - exceededStudents
                });
            }

            return new UniversityAttendanceOverviewDto
            {
                TotalFaculties = faculties.Count,
                TotalDepartments = departments.Count,
                TotalCourses = courses.Count,
                TotalStudents = users.Count(u => u.UserType == UserRoles.Student),
                TotalTeachers = users.Count(u => u.UserType == UserRoles.Teacher),
                TotalAdmins = users.Count(u => u.UserType == UserRoles.Admin),
                TotalSuperAdmins = users.Count(u => u.UserType == UserRoles.SuperAdmin),
                TotalSessions = sessions.Count,
                OverallAttendanceRate = Math.Round(overallAttendanceRate, 2),
                TotalStudentsAtRisk = facultySummaries.Sum(f => f.StudentsAtRisk),
                TotalStudentsExceeded = facultySummaries.Sum(f => f.StudentsExceeded),
                FacultySummaries = facultySummaries.OrderBy(f => f.FacultyName).ToList()
            };
        }

        public async Task<List<FacultyAttendanceSummaryDto>> GetAllFacultyAttendanceSummariesAsync()
        {
            var overview = await GetUniversityAttendanceOverviewAsync();
            return overview.FacultySummaries;
        }

        public async Task<FacultyAttendanceOverviewDto> GetFacultyDetailedReportAsync(int facultyId)
        {
            var faculty = await _context.Faculties.FirstOrDefaultAsync(f => f.Id == facultyId && f.IsActive);
            if (faculty == null)
            {
                throw new ArgumentException("Fakülte bulunamadı.");
            }

            var departments = await _context.Departments
                .Where(d => d.FacultyId == facultyId && d.IsActive)
                .ToListAsync();

            var departmentIds = departments.Select(d => d.Id).ToList();

            var departmentSummaries = new List<DepartmentAttendanceSummaryDto>();
            foreach (var dept in departments)
            {
                var admin = await _context.Users
                    .FirstOrDefaultAsync(u => u.DepartmentId == dept.Id && u.UserType == UserRoles.Admin && u.IsActive);

                var courseCount = await _context.Courses.CountAsync(c => c.DepartmentId == dept.Id && c.IsActive);
                var studentCount = await _context.Users.CountAsync(u => u.DepartmentId == dept.Id && u.UserType == UserRoles.Student && u.IsActive);
                var teacherCount = await _context.Users.CountAsync(u => u.DepartmentId == dept.Id && u.UserType == UserRoles.Teacher && u.IsActive);

                var sessions = await _context.AttendanceSessions
                    .Include(s => s.Course)
                    .Where(s => s.Course.DepartmentId == dept.Id)
                    .CountAsync();

                var records = await _context.AttendanceRecords
                    .Include(ar => ar.Session)
                    .ThenInclude(s => s.Course)
                    .Where(ar => ar.Session.Course.DepartmentId == dept.Id)
                    .ToListAsync();

                double rate = records.Any() ? (double)records.Count(r => r.IsPresent) / records.Count * 100 : 0;

                // Risk hesaplama
                int deptRiskCount = 0;
                try
                {
                    var deptRiskList = await _absenceLimitService.GetAtRiskStudentsAsync(dept.Id);
                    deptRiskCount = deptRiskList.Select(r => r.StudentId).Distinct().Count();
                }
                catch { /* Hata durumunda 0 */ }

                departmentSummaries.Add(new DepartmentAttendanceSummaryDto
                {
                    DepartmentId = dept.Id,
                    DepartmentName = dept.Name,
                    DepartmentCode = dept.Code,
                    CourseCount = courseCount,
                    StudentCount = studentCount,
                    TeacherCount = teacherCount,
                    TotalSessions = sessions,
                    AttendanceRate = Math.Round(rate, 2),
                    StudentsAtRisk = deptRiskCount,
                    AdminName = admin != null ? $"{admin.FirstName} {admin.LastName}" : null
                });
            }

            var totalStudents = await _context.Users
                .CountAsync(u => departmentIds.Contains(u.DepartmentId ?? 0) && u.UserType == UserRoles.Student && u.IsActive);
            var totalTeachers = await _context.Users
                .CountAsync(u => u.FacultyId == facultyId && u.UserType == UserRoles.Teacher && u.IsActive);
            var totalCourses = await _context.Courses
                .CountAsync(c => departmentIds.Contains(c.DepartmentId ?? 0) && c.IsActive);
            var totalSessions = await _context.AttendanceSessions
                .Include(s => s.Course)
                .Where(s => departmentIds.Contains(s.Course.DepartmentId ?? 0))
                .CountAsync();

            var allRecords = await _context.AttendanceRecords
                .Include(ar => ar.Session)
                .ThenInclude(s => s.Course)
                .Where(ar => departmentIds.Contains(ar.Session.Course.DepartmentId ?? 0))
                .ToListAsync();

            double overallRate = allRecords.Any() ? (double)allRecords.Count(r => r.IsPresent) / allRecords.Count * 100 : 0;

            return new FacultyAttendanceOverviewDto
            {
                FacultyId = faculty.Id,
                FacultyName = faculty.Name,
                TotalDepartments = departments.Count,
                TotalCourses = totalCourses,
                TotalStudents = totalStudents,
                TotalTeachers = totalTeachers,
                TotalSessions = totalSessions,
                OverallAttendanceRate = Math.Round(overallRate, 2),
                DepartmentSummaries = departmentSummaries.OrderBy(d => d.DepartmentName).ToList()
            };
        }

        public async Task<List<StudentRiskDto>> GetUniversityStudentsAtRiskAsync(int? facultyId = null, int? departmentId = null)
        {
            var deptQuery = _context.Departments.Where(d => d.IsActive).AsQueryable();
            if (facultyId.HasValue)
                deptQuery = deptQuery.Where(d => d.FacultyId == facultyId.Value);
            if (departmentId.HasValue)
                deptQuery = deptQuery.Where(d => d.Id == departmentId.Value);

            var deptIds = await deptQuery.Select(d => d.Id).ToListAsync();

            var allRiskLimits = new List<DTOs.StudentAbsenceLimitDto>();
            foreach (var deptId in deptIds)
            {
                try
                {
                    var deptRisk = await _absenceLimitService.GetAtRiskStudentsAsync(deptId);
                    allRiskLimits.AddRange(deptRisk);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Risk hesaplama hatası: DeptId={DeptId}", deptId);
                }
            }

            return allRiskLimits.Select(r => new StudentRiskDto
            {
                CourseId = r.CourseId,
                CourseCode = r.CourseCode,
                CourseName = r.CourseName,
                RiskLevel = r.OverallRiskLevel,
                RiskType = r.TheoreticalRiskLevel != AbsenceRiskLevel.Safe && r.PracticalRiskLevel != AbsenceRiskLevel.Safe
                    ? "Both"
                    : r.TheoreticalRiskLevel != AbsenceRiskLevel.Safe ? "Theoretical" : "Practical",
                CurrentAbsences = r.TheoreticalAbsences + r.PracticalAbsences,
                AbsenceLimit = (r.TheoreticalAbsenceLimit ?? 0) + (r.PracticalAbsenceLimit ?? 0),
                RemainingAbsences = (r.TheoreticalRemainingAbsences ?? 0) + (r.PracticalRemainingAbsences ?? 0)
            }).ToList();
        }

        public async Task<List<FacultyCourseAttendanceDto>> GetAllCoursesAttendanceAsync(int? facultyId = null, int? departmentId = null)
        {
            var query = _context.Courses
                .Include(c => c.Department)
                .ThenInclude(d => d.Faculty)
                .Include(c => c.Teacher)
                .Include(c => c.AttendanceSessions)
                    .ThenInclude(s => s.AttendanceRecords)
                .Include(c => c.StudentCourses)
                .Where(c => c.IsActive);

            if (facultyId.HasValue)
            {
                query = query.Where(c => c.Department != null && c.Department.FacultyId == facultyId);
            }

            if (departmentId.HasValue)
            {
                query = query.Where(c => c.DepartmentId == departmentId);
            }

            var courses = await query.ToListAsync();

            var result = new List<FacultyCourseAttendanceDto>();
            foreach (var c in courses)
            {
                var totalRecords = c.AttendanceSessions.SelectMany(s => s.AttendanceRecords).Count();
                var presentRecords = c.AttendanceSessions.SelectMany(s => s.AttendanceRecords).Count(ar => ar.IsPresent);
                var attendanceRate = totalRecords > 0 ? (double)presentRecords / totalRecords * 100 : 0;

                // Gerçek risk hesaplama
                int courseRisk = 0;
                try
                {
                    var courseLimits = await _absenceLimitService.GetCourseAbsenceLimitsAsync(c.Id);
                    courseRisk = courseLimits.Count(l => l.IsAtRisk);
                }
                catch { /* Hata durumunda 0 */}

                result.Add(new FacultyCourseAttendanceDto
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
                    StudentsAtRisk = courseRisk,
                    LastSessionDate = c.AttendanceSessions.OrderByDescending(s => s.CreatedDate).FirstOrDefault()?.CreatedDate
                });
            }
            return result.OrderBy(c => c.DepartmentName).ThenBy(c => c.CourseName).ToList();
        }

        // ============================================
        // KULLANICI VE ROL YÖNETİMİ
        // ============================================

        public async Task<UserRoleDistributionDto> GetUserRoleDistributionAsync()
        {
            return await _roleManagementService.GetUserRoleDistributionAsync();
        }

        public async Task<List<SuperAdminListDto>> GetAllSuperAdminsAsync()
        {
            return await _roleManagementService.GetAllSuperAdminsAsync();
        }

        public async Task<List<UserManagementDto>> GetAllAdminsAsync(int? facultyId = null)
        {
            var query = _context.Users
                .Include(u => u.Faculty)
                .Include(u => u.Department)
                .Include(u => u.Promoter)
                .Where(u => u.UserType == UserRoles.Admin && u.IsActive);

            if (facultyId.HasValue)
            {
                query = query.Where(u => u.Department != null && u.Department.FacultyId == facultyId);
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
                .OrderBy(u => u.FacultyName)
                .ThenBy(u => u.DepartmentName)
                .ToListAsync();
        }

        public async Task<List<UserManagementDto>> GetAllTeachersAsync(int? facultyId = null, int? departmentId = null)
        {
            var query = _context.Users
                .Include(u => u.Faculty)
                .Include(u => u.Department)
                .Where(u => u.UserType == UserRoles.Teacher && u.IsActive);

            if (facultyId.HasValue)
            {
                query = query.Where(u => u.FacultyId == facultyId);
            }

            if (departmentId.HasValue)
            {
                query = query.Where(u => u.DepartmentId == departmentId);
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
                    PromotedBy = null,
                    PromotedByName = null,
                    PromotedDate = null
                })
                .OrderBy(u => u.FacultyName)
                .ThenBy(u => u.LastName)
                .ToListAsync();
        }

        public async Task<List<UserManagementDto>> GetPromotableToSuperAdminAsync()
        {
            // SuperAdmin'e terfi edilebilecek Admin'ler
            return await _context.Users
                .Include(u => u.Faculty)
                .Include(u => u.Department)
                .Where(u => u.UserType == UserRoles.Admin && u.IsActive)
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
                    PromotedByName = null,
                    PromotedDate = u.PromotedDate
                })
                .OrderBy(u => u.LastName)
                .ToListAsync();
        }

        public async Task<RoleChangeResultDto> AssignFacultyDeanAsync(int adminId, int facultyId, int alfaAdminId)
        {
            return await _roleManagementService.PromoteAdminToSuperAdminAsync(
                new PromoteToSuperAdminDto { AdminId = adminId, FacultyId = facultyId },
                alfaAdminId
            );
        }

        public async Task<RoleChangeResultDto> RemoveFacultyDeanAsync(int superAdminId, int targetDepartmentId, int alfaAdminId)
        {
            return await _roleManagementService.DemoteSuperAdminToAdminAsync(
                new DemoteToAdminDto { SuperAdminId = superAdminId, DepartmentId = targetDepartmentId },
                alfaAdminId
            );
        }

        public async Task<RoleChangeResultDto> ReassignFacultyDeanAsync(int superAdminId, int newFacultyId, int alfaAdminId)
        {
            try
            {
                var superAdmin = await _context.Users
                    .FirstOrDefaultAsync(u => u.Id == superAdminId && u.UserType == UserRoles.SuperAdmin && u.IsActive);

                if (superAdmin == null)
                {
                    return new RoleChangeResultDto { Success = false, Message = "SuperAdmin bulunamadı veya aktif değil." };
                }

                var newFaculty = await _context.Faculties
                    .FirstOrDefaultAsync(f => f.Id == newFacultyId && f.IsActive);

                if (newFaculty == null)
                {
                    return new RoleChangeResultDto { Success = false, Message = "Hedef fakülte bulunamadı veya aktif değil." };
                }

                if (newFaculty.DeanId != null)
                {
                    return new RoleChangeResultDto { Success = false, Message = "Hedef fakültede zaten bir dekan mevcut. Önce mevcut dekanı kaldırın." };
                }

                // Clear old faculty's DeanId
                if (superAdmin.FacultyId.HasValue)
                {
                    var oldFaculty = await _context.Faculties.FirstOrDefaultAsync(f => f.Id == superAdmin.FacultyId);
                    if (oldFaculty != null)
                    {
                        oldFaculty.DeanId = null;
                    }
                }

                // Assign to new faculty
                superAdmin.FacultyId = newFacultyId;
                superAdmin.UpdatedDate = DateTime.UtcNow;
                newFaculty.DeanId = superAdmin.Id;

                await _context.SaveChangesAsync();

                _logger.LogInformation("Dekan {SuperAdminId} fakülte {NewFacultyId}'e yeniden atandı", superAdminId, newFacultyId);

                return new RoleChangeResultDto
                {
                    Success = true,
                    Message = $"Dekan başarıyla {newFaculty.Name} fakültesine atandı.",
                    UserId = superAdmin.Id,
                    PreviousRole = UserRoles.SuperAdmin,
                    NewRole = UserRoles.SuperAdmin,
                    ChangedAt = DateTime.UtcNow
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dekan yeniden atanırken hata oluştu: SuperAdminId={SuperAdminId}, NewFacultyId={NewFacultyId}", superAdminId, newFacultyId);
                return new RoleChangeResultDto { Success = false, Message = "İşlem sırasında bir hata oluştu." };
            }
        }

        public async Task<int> FixDeanAssignmentsAsync()
        {
            var superAdmins = await _context.Users
                .Where(u => u.UserType == UserRoles.SuperAdmin && u.IsActive && u.FacultyId != null)
                .ToListAsync();

            int fixedCount = 0;
            foreach (var sa in superAdmins)
            {
                var faculty = await _context.Faculties.FirstOrDefaultAsync(f => f.Id == sa.FacultyId && f.IsActive);
                if (faculty != null && faculty.DeanId == null)
                {
                    faculty.DeanId = sa.Id;
                    fixedCount++;
                    _logger.LogInformation("Dekan ataması düzeltildi: UserId={UserId}, FacultyId={FacultyId}", sa.Id, faculty.Id);
                }
            }

            if (fixedCount > 0)
            {
                await _context.SaveChangesAsync();
            }

            return fixedCount;
        }

        public async Task<RoleChangeResultDto> PromoteTeacherToAdminAsync(int teacherId, int departmentId, int alfaAdminId)
        {
            // AlfaAdmin has university-level authority — look up the department's faculty
            var department = await _context.Departments.FirstOrDefaultAsync(d => d.Id == departmentId && d.IsActive);
            if (department == null)
            {
                return new RoleChangeResultDto { Success = false, Message = "Bölüm bulunamadı." };
            }

            return await _roleManagementService.PromoteTeacherToAdminAsync(
                new PromoteToAdminDto { TeacherId = teacherId, DepartmentId = departmentId },
                alfaAdminId,
                department.FacultyId
            );
        }

        public async Task<RoleChangeResultDto> DemoteAdminToTeacherAsync(int adminId, int alfaAdminId)
        {
            // AlfaAdmin has university-level authority — look up the admin's department faculty
            var admin = await _context.Users
                .Include(u => u.Department)
                .FirstOrDefaultAsync(u => u.Id == adminId && u.UserType == UserRoles.Admin);
            if (admin?.Department == null)
            {
                return new RoleChangeResultDto { Success = false, Message = "Admin bulunamadı." };
            }

            return await _roleManagementService.DemoteAdminToTeacherAsync(
                new DemoteToTeacherDto { AdminId = adminId },
                alfaAdminId,
                admin.Department.FacultyId
            );
        }

        // ============================================
        // FAKÜLTE YÖNETİMİ
        // ============================================

        public async Task<List<FacultyDetailDto>> GetAllFacultiesAsync()
        {
            var faculties = await _context.Faculties
                .Include(f => f.Dean)
                .Include(f => f.Departments)
                .Where(f => f.IsActive)
                .ToListAsync();

            var result = new List<FacultyDetailDto>();
            foreach (var faculty in faculties)
            {
                var departmentIds = faculty.Departments.Select(d => d.Id).ToList();
                
                result.Add(new FacultyDetailDto
                {
                    Id = faculty.Id,
                    Name = faculty.Name,
                    Code = faculty.Code,
                    IsActive = faculty.IsActive,
                    CreatedDate = faculty.CreatedDate,
                    DeanId = faculty.DeanId,
                    DeanName = faculty.Dean != null ? $"{faculty.Dean.FirstName} {faculty.Dean.LastName}" : null,
                    DeanEmail = faculty.Dean?.Email,
                    DepartmentCount = faculty.Departments.Count(d => d.IsActive),
                    CourseCount = await _context.Courses.CountAsync(c => departmentIds.Contains(c.DepartmentId ?? 0) && c.IsActive),
                    StudentCount = await _context.Users.CountAsync(u => departmentIds.Contains(u.DepartmentId ?? 0) && u.UserType == UserRoles.Student && u.IsActive),
                    TeacherCount = await _context.Users.CountAsync(u => u.FacultyId == faculty.Id && u.UserType == UserRoles.Teacher && u.IsActive),
                    AdminCount = await _context.Users.CountAsync(u => departmentIds.Contains(u.DepartmentId ?? 0) && u.UserType == UserRoles.Admin && u.IsActive)
                });
            }

            return result.OrderBy(f => f.Name).ToList();
        }

        public async Task<FacultyDetailDto?> GetFacultyDetailAsync(int facultyId)
        {
            var faculty = await _context.Faculties
                .Include(f => f.Dean)
                .Include(f => f.Departments)
                .FirstOrDefaultAsync(f => f.Id == facultyId);

            if (faculty == null) return null;

            var departmentIds = faculty.Departments.Select(d => d.Id).ToList();

            return new FacultyDetailDto
            {
                Id = faculty.Id,
                Name = faculty.Name,
                Code = faculty.Code,
                IsActive = faculty.IsActive,
                CreatedDate = faculty.CreatedDate,
                DeanId = faculty.DeanId,
                DeanName = faculty.Dean != null ? $"{faculty.Dean.FirstName} {faculty.Dean.LastName}" : null,
                DeanEmail = faculty.Dean?.Email,
                DepartmentCount = faculty.Departments.Count(d => d.IsActive),
                CourseCount = await _context.Courses.CountAsync(c => departmentIds.Contains(c.DepartmentId ?? 0) && c.IsActive),
                StudentCount = await _context.Users.CountAsync(u => departmentIds.Contains(u.DepartmentId ?? 0) && u.UserType == UserRoles.Student && u.IsActive),
                TeacherCount = await _context.Users.CountAsync(u => u.FacultyId == faculty.Id && u.UserType == UserRoles.Teacher && u.IsActive),
                AdminCount = await _context.Users.CountAsync(u => departmentIds.Contains(u.DepartmentId ?? 0) && u.UserType == UserRoles.Admin && u.IsActive)
            };
        }

        public async Task<FacultyDetailDto> CreateFacultyAsync(CreateFacultyDto dto, int creatorId)
        {
            var existing = await _context.Faculties.AnyAsync(f => f.Name.ToLower() == dto.Name.ToLower() && f.IsActive);
            if (existing)
            {
                throw new ArgumentException("Bu isimde bir fakülte zaten mevcut.");
            }

            var faculty = new Faculty
            {
                Name = dto.Name,
                Code = dto.Code,
                IsActive = true,
                CreatedDate = DateTime.UtcNow
            };

            _context.Faculties.Add(faculty);
            await _context.SaveChangesAsync();

            _logger.LogInformation("Yeni fakülte oluşturuldu: {FacultyName}, Oluşturan: {CreatorId}", dto.Name, creatorId);

            return new FacultyDetailDto
            {
                Id = faculty.Id,
                Name = faculty.Name,
                Code = faculty.Code,
                IsActive = faculty.IsActive,
                CreatedDate = faculty.CreatedDate,
                DeanId = null,
                DeanName = null,
                DeanEmail = null,
                DepartmentCount = 0,
                CourseCount = 0,
                StudentCount = 0,
                TeacherCount = 0,
                AdminCount = 0
            };
        }

        public async Task<FacultyDetailDto> UpdateFacultyAsync(int facultyId, UpdateFacultyDto dto)
        {
            var faculty = await _context.Faculties.FirstOrDefaultAsync(f => f.Id == facultyId);
            if (faculty == null)
            {
                throw new ArgumentException("Fakülte bulunamadı.");
            }

            var existing = await _context.Faculties.AnyAsync(f => f.Id != facultyId && f.Name.ToLower() == dto.Name.ToLower() && f.IsActive);
            if (existing)
            {
                throw new ArgumentException("Bu isimde başka bir fakülte zaten mevcut.");
            }

            faculty.Name = dto.Name;
            faculty.Code = dto.Code;
            faculty.IsActive = dto.IsActive;

            await _context.SaveChangesAsync();

            var result = await GetFacultyDetailAsync(facultyId);
            return result!;
        }

        public async Task<bool> DeleteFacultyAsync(int facultyId)
        {
            var faculty = await _context.Faculties
                .Include(f => f.Departments)
                .FirstOrDefaultAsync(f => f.Id == facultyId && f.IsActive);

            if (faculty == null)
            {
                throw new ArgumentException("Fakülte bulunamadı.");
            }

            var hasActiveDepartments = faculty.Departments.Any(d => d.IsActive);
            if (hasActiveDepartments)
            {
                throw new InvalidOperationException("Aktif bölümleri olan fakülte silinemez. Önce bölümleri kaldırın.");
            }

            faculty.IsActive = false;
            await _context.SaveChangesAsync();

            _logger.LogInformation("Fakülte silindi (soft delete): {FacultyId}", facultyId);
            return true;
        }

        // ============================================
        // SİSTEM YÖNETİMİ
        // ============================================

        public async Task<SystemStatisticsDto> GetSystemStatisticsAsync()
        {
            var totalUsers = await _context.Users.CountAsync();
            var activeUsers = await _context.Users.CountAsync(u => u.IsActive);
            var pendingExcuses = await _context.Excuses.CountAsync(e => e.Status == ExcuseStatus.Pending);
            var totalAttendanceRecords = await _context.AttendanceRecords.CountAsync();
            var presentRecords = await _context.AttendanceRecords.CountAsync(ar => ar.IsPresent);

            double overallRate = totalAttendanceRecords > 0
                ? (double)presentRecords / totalAttendanceRecords * 100
                : 0;

            return new SystemStatisticsDto
            {
                TotalUsers = totalUsers,
                ActiveUsers = activeUsers,
                TotalFaculties = await _context.Faculties.CountAsync(f => f.IsActive),
                TotalDepartments = await _context.Departments.CountAsync(d => d.IsActive),
                TotalCourses = await _context.Courses.CountAsync(c => c.IsActive),
                TotalSessions = await _context.AttendanceSessions.CountAsync(),
                TotalAttendanceRecords = totalAttendanceRecords,
                PendingExcuses = pendingExcuses,
                OverallAttendanceRate = Math.Round(overallRate, 2),
                LastUpdated = DateTime.UtcNow
            };
        }

        public async Task<List<UserManagementDto>> GetUsersByStatusAsync(bool? isActive = null, bool? isEmailVerified = null, string? userType = null)
        {
            var query = _context.Users
                .Include(u => u.Faculty)
                .Include(u => u.Department)
                .AsQueryable();

            if (isActive.HasValue)
            {
                query = query.Where(u => u.IsActive == isActive.Value);
            }

            if (isEmailVerified.HasValue)
            {
                query = query.Where(u => u.IsEmailVerified == isEmailVerified.Value);
            }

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
                    PromotedByName = null,
                    PromotedDate = u.PromotedDate
                })
                .OrderBy(u => u.UserType)
                .ThenBy(u => u.LastName)
                .ToListAsync();
        }
    }
}