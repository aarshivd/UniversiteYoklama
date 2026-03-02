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

        public async Task<List<FacultyStudentRiskDetailDto>> GetFacultyStudentsAtRiskAsync(int facultyId, int? departmentId = null)
        {
            // Step 1: Get active departments in this faculty
            var deptQuery = _context.Departments
                .Where(d => d.FacultyId == facultyId && d.IsActive);
            if (departmentId.HasValue)
                deptQuery = deptQuery.Where(d => d.Id == departmentId.Value);

            var departments = await deptQuery
                .Select(d => new { d.Id, d.Name })
                .ToListAsync();

            var deptIds = departments.Select(d => d.Id).ToList();
            var deptNameMap = departments.ToDictionary(d => d.Id, d => d.Name);

            if (deptIds.Count == 0) return new List<FacultyStudentRiskDetailDto>();

            // Step 2: Get active courses with absence limits
            var courses = await _context.Courses
                .Where(c => c.DepartmentId != null && deptIds.Contains(c.DepartmentId.Value) && c.IsActive
                            && (c.TheoreticalAbsenceLimit.HasValue || c.PracticalAbsenceLimit.HasValue))
                .Select(c => new {
                    c.Id, c.CourseCode, c.CourseName, c.DepartmentId,
                    c.TheoreticalAbsenceLimit, c.PracticalAbsenceLimit
                })
                .ToListAsync();

            var courseIds = courses.Select(c => c.Id).ToList();
            if (courseIds.Count == 0) return new List<FacultyStudentRiskDetailDto>();

            // Step 3: Get active student enrollments with student info
            var enrollments = await _context.StudentCourses
                .Where(sc => courseIds.Contains(sc.CourseId) && sc.IsActive)
                .Select(sc => new {
                    sc.StudentId, sc.CourseId,
                    sc.Student.FirstName, sc.Student.LastName, sc.Student.StudentNumber
                })
                .ToListAsync();

            // Step 4: Get completed sessions (IsActive=false means ended) for these courses
            var sessions = await _context.AttendanceSessions
                .Where(s => courseIds.Contains(s.CourseId) && !s.IsActive)
                .Select(s => new { s.Id, s.CourseId, s.SessionType })
                .ToListAsync();

            var sessionIds = sessions.Select(s => s.Id).ToList();

            // Step 5: Get attendance records (present or excused) for these sessions
            var attendedRecords = await _context.AttendanceRecords
                .Where(r => sessionIds.Contains(r.SessionId) && (r.IsPresent || r.IsExcused))
                .Select(r => new { r.StudentId, r.SessionId })
                .ToListAsync();

            // Build lookup: (CourseId, SessionType) -> Set of session IDs
            var sessionsByCourseType = sessions
                .GroupBy(s => (s.CourseId, s.SessionType))
                .ToDictionary(g => g.Key, g => g.Select(s => s.Id).ToHashSet());

            // Build lookup: StudentId -> Set of attended session IDs
            var attendedByStudent = attendedRecords
                .GroupBy(r => r.StudentId)
                .ToDictionary(g => g.Key, g => g.Select(r => r.SessionId).ToHashSet());

            var courseMap = courses.ToDictionary(c => c.Id);
            var result = new List<FacultyStudentRiskDetailDto>();

            foreach (var enrollment in enrollments)
            {
                var course = courseMap[enrollment.CourseId];
                var deptName = course.DepartmentId.HasValue && deptNameMap.TryGetValue(course.DepartmentId.Value, out var dn) ? dn : "";
                var studentAttended = attendedByStudent.TryGetValue(enrollment.StudentId, out var sa) ? sa : new HashSet<int>();
                var studentName = $"{enrollment.FirstName} {enrollment.LastName}";
                var studentNumber = enrollment.StudentNumber ?? "";

                // Theoretical
                if (course.TheoreticalAbsenceLimit.HasValue)
                {
                    if (sessionsByCourseType.TryGetValue((enrollment.CourseId, "Theoretical"), out var theorSessions))
                    {
                        var total = theorSessions.Count;
                        var attended = theorSessions.Count(sid => studentAttended.Contains(sid));
                        var absences = total - attended;
                        var limit = course.TheoreticalAbsenceLimit.Value;
                        var riskLevel = CalculateStudentRiskLevel(absences, limit);

                        if (riskLevel != AbsenceRiskLevel.Safe && total > 0)
                        {
                            result.Add(new FacultyStudentRiskDetailDto
                            {
                                StudentId = enrollment.StudentId,
                                StudentName = studentName,
                                StudentNumber = studentNumber,
                                DepartmentName = deptName,
                                CourseId = enrollment.CourseId,
                                CourseCode = course.CourseCode,
                                CourseName = course.CourseName,
                                SessionType = "Theoretical",
                                TotalSessions = total,
                                AttendedSessions = attended,
                                AbsenceLimit = limit,
                                RemainingAbsences = limit - absences,
                                AttendanceRate = total > 0 ? Math.Round((double)attended / total * 100, 1) : 0,
                                RiskLevel = riskLevel
                            });
                        }
                    }
                }

                // Practical
                if (course.PracticalAbsenceLimit.HasValue)
                {
                    if (sessionsByCourseType.TryGetValue((enrollment.CourseId, "Practical"), out var practSessions))
                    {
                        var total = practSessions.Count;
                        var attended = practSessions.Count(sid => studentAttended.Contains(sid));
                        var absences = total - attended;
                        var limit = course.PracticalAbsenceLimit.Value;
                        var riskLevel = CalculateStudentRiskLevel(absences, limit);

                        if (riskLevel != AbsenceRiskLevel.Safe && total > 0)
                        {
                            result.Add(new FacultyStudentRiskDetailDto
                            {
                                StudentId = enrollment.StudentId,
                                StudentName = studentName,
                                StudentNumber = studentNumber,
                                DepartmentName = deptName,
                                CourseId = enrollment.CourseId,
                                CourseCode = course.CourseCode,
                                CourseName = course.CourseName,
                                SessionType = "Practical",
                                TotalSessions = total,
                                AttendedSessions = attended,
                                AbsenceLimit = limit,
                                RemainingAbsences = limit - absences,
                                AttendanceRate = total > 0 ? Math.Round((double)attended / total * 100, 1) : 0,
                                RiskLevel = riskLevel
                            });
                        }
                    }
                }
            }

            return result
                .OrderByDescending(r => GetStudentRiskPriority(r.RiskLevel))
                .ThenBy(r => r.StudentName)
                .ToList();
        }

        private static string CalculateStudentRiskLevel(int absences, int limit)
        {
            if (absences > limit) return AbsenceRiskLevel.Exceeded;
            if (absences == limit) return AbsenceRiskLevel.Critical;
            if (limit - absences <= 2) return AbsenceRiskLevel.Warning;
            return AbsenceRiskLevel.Safe;
        }

        private static int GetStudentRiskPriority(string riskLevel) => riskLevel switch
        {
            AbsenceRiskLevel.Exceeded => 3,
            AbsenceRiskLevel.Critical => 2,
            AbsenceRiskLevel.Warning => 1,
            _ => 0
        };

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

        // ============================================
        // TAM KAPSAMLI RAPOR
        // ============================================

        public async Task<FacultyCompleteReportDto> GetFacultyCompleteReportAsync(int facultyId)
        {
            var faculty = await _context.Faculties
                .FirstOrDefaultAsync(f => f.Id == facultyId && f.IsActive);

            if (faculty == null)
                throw new ArgumentException("Fakülte bulunamadı.");

            var departments = await _context.Departments
                .Where(d => d.FacultyId == facultyId && d.IsActive)
                .ToListAsync();

            var departmentIds = departments.Select(d => d.Id).ToList();

            // Tüm dersler (oturumları, kayıtları ve öğrenci kayıtlarıyla birlikte)
            var courses = await _context.Courses
                .Include(c => c.Department)
                .Include(c => c.Teacher)
                .Include(c => c.StudentCourses)
                .Include(c => c.AttendanceSessions)
                    .ThenInclude(s => s.AttendanceRecords)
                .Include(c => c.AttendanceSessions)
                    .ThenInclude(s => s.Classroom)
                .Where(c => c.DepartmentId != null && departmentIds.Contains(c.DepartmentId.Value) && c.IsActive)
                .AsSplitQuery()
                .ToListAsync();

            var totalStudents = await _context.Users
                .CountAsync(u => departmentIds.Contains(u.DepartmentId ?? 0) && u.UserType == UserRoles.Student && u.IsActive);

            var totalTeachers = await _context.Users
                .CountAsync(u => u.FacultyId == facultyId && u.UserType == UserRoles.Teacher && u.IsActive);

            // Hiyerarşik yapı oluştur
            var departmentReports = new List<DepartmentCompleteReportDto>();

            foreach (var dept in departments)
            {
                var deptCourses = courses.Where(c => c.DepartmentId == dept.Id).ToList();
                var deptStudentCount = await _context.Users
                    .CountAsync(u => u.DepartmentId == dept.Id && u.UserType == UserRoles.Student && u.IsActive);
                var deptTeacherCount = await _context.Users
                    .CountAsync(u => u.DepartmentId == dept.Id && u.UserType == UserRoles.Teacher && u.IsActive);

                var courseReports = deptCourses.Select(c =>
                {
                    var allRecords = c.AttendanceSessions.SelectMany(s => s.AttendanceRecords).ToList();
                    var totalRecords = allRecords.Count;
                    var presentRecords = allRecords.Count(ar => ar.IsPresent);
                    var courseAttendanceRate = totalRecords > 0 ? (double)presentRecords / totalRecords * 100 : 0;

                    // Her oturum için risk hesaplama
                    var enrolledCount = c.StudentCourses.Count(sc => sc.IsActive);

                    // Oturum özetleri
                    var sessionSummaries = c.AttendanceSessions
                        .OrderByDescending(s => s.CreatedDate)
                        .Select(s =>
                        {
                            var sessionRecords = s.AttendanceRecords.ToList();
                            var sPresent = sessionRecords.Count(ar => ar.IsPresent);
                            var sTotal = sessionRecords.Count;

                            return new CourseSessionSummaryForReportDto
                            {
                                SessionId = s.Id,
                                SessionDate = s.CreatedDate,
                                StartTime = s.StartTime.ToString("HH:mm"),
                                EndTime = s.EndTime.ToString("HH:mm"),
                                SessionType = s.SessionType == "Theoretical" ? "Teorik" : "Uygulamalı",
                                ClassroomName = s.Classroom?.Name ?? "-",
                                EnrolledStudents = enrolledCount,
                                AttendedStudents = sPresent,
                                AttendanceRate = sTotal > 0 ? Math.Round((double)sPresent / sTotal * 100, 1) : 0
                            };
                        }).ToList();

                    // Risk: devamsızlık limiti aşan öğrenci sayısı
                    var studentsAtRisk = 0;
                    if (c.AttendanceSessions.Any())
                    {
                        var studentIds = c.StudentCourses.Where(sc => sc.IsActive).Select(sc => sc.StudentId).ToList();
                        foreach (var studentId in studentIds)
                        {
                            var studentSessions = c.AttendanceSessions
                                .SelectMany(s => s.AttendanceRecords)
                                .Where(ar => ar.StudentId == studentId)
                                .ToList();
                            var studentAbsent = studentSessions.Count(ar => !ar.IsPresent);
                            var limit = c.TheoreticalAbsenceLimit ?? c.PracticalAbsenceLimit ?? (c.AttendanceSessions.Count / 3);
                            if (studentAbsent > 0 && limit > 0 && studentAbsent >= limit * 0.7)
                                studentsAtRisk++;
                        }
                    }

                    return new CourseCompleteReportDto
                    {
                        CourseId = c.Id,
                        CourseCode = c.CourseCode,
                        CourseName = c.CourseName,
                        CourseType = c.CourseType == "Theoretical" ? "Teorik" : c.CourseType == "Practical" ? "Uygulamalı" : c.CourseType,
                        TeacherName = c.Teacher != null ? $"{c.Teacher.FirstName} {c.Teacher.LastName}" : "-",
                        StudentCount = enrolledCount,
                        TotalSessions = c.AttendanceSessions.Count,
                        AttendanceRate = Math.Round(courseAttendanceRate, 1),
                        StudentsAtRisk = studentsAtRisk,
                        LastSessionDate = c.AttendanceSessions.OrderByDescending(s => s.CreatedDate).FirstOrDefault()?.CreatedDate,
                        Sessions = sessionSummaries
                    };
                }).OrderBy(c => c.CourseCode).ToList();

                var deptAllRecords = deptCourses.SelectMany(c => c.AttendanceSessions.SelectMany(s => s.AttendanceRecords)).ToList();
                var deptAttendanceRate = deptAllRecords.Any()
                    ? (double)deptAllRecords.Count(ar => ar.IsPresent) / deptAllRecords.Count * 100 : 0;

                departmentReports.Add(new DepartmentCompleteReportDto
                {
                    DepartmentId = dept.Id,
                    DepartmentName = dept.Name,
                    DepartmentCode = dept.Code,
                    CourseCount = deptCourses.Count,
                    StudentCount = deptStudentCount,
                    TeacherCount = deptTeacherCount,
                    TotalSessions = deptCourses.Sum(c => c.AttendanceSessions.Count),
                    AttendanceRate = Math.Round(deptAttendanceRate, 1),
                    StudentsAtRisk = courseReports.Sum(c => c.StudentsAtRisk),
                    Courses = courseReports
                });
            }

            var allRecords = courses.SelectMany(c => c.AttendanceSessions.SelectMany(s => s.AttendanceRecords)).ToList();
            var overallRate = allRecords.Any() ? (double)allRecords.Count(ar => ar.IsPresent) / allRecords.Count * 100 : 0;

            return new FacultyCompleteReportDto
            {
                FacultyName = faculty.Name,
                TotalDepartments = departments.Count,
                TotalCourses = courses.Count,
                TotalStudents = totalStudents,
                TotalTeachers = totalTeachers,
                TotalSessions = courses.Sum(c => c.AttendanceSessions.Count),
                OverallAttendanceRate = Math.Round(overallRate, 1),
                TotalStudentsAtRisk = departmentReports.Sum(d => d.StudentsAtRisk),
                Departments = departmentReports.OrderBy(d => d.DepartmentName).ToList()
            };
        }
    }
}