using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public class RoleManagementService : IRoleManagementService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<RoleManagementService> _logger;

        public RoleManagementService(ApplicationDbContext context, ILogger<RoleManagementService> logger)
        {
            _context = context;
            _logger = logger;
        }


        public async Task<RoleChangeResultDto> PromoteTeacherToAdminAsync(PromoteToAdminDto dto, int promoterId, int promoterFacultyId)
        {
            try
            {
                var teacher = await _context.Users
                    .FirstOrDefaultAsync(u => u.Id == dto.TeacherId && u.UserType == UserRoles.Teacher && u.IsActive);

                if (teacher == null)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "Ã–ÄŸretmen bulunamadÄ± veya aktif deÄŸil."
                    };
                }

                var department = await _context.Departments
                    .FirstOrDefaultAsync(d => d.Id == dto.DepartmentId && d.FacultyId == promoterFacultyId && d.IsActive);

                if (department == null)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "BÃ¶lÃ¼m bulunamadÄ± veya yetkiniz dÄ±ÅŸÄ±nda."
                    };
                }

                if (teacher.FacultyId != promoterFacultyId)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "Bu Ã¶ÄŸretmen sizin fakÃ¼ltenizde deÄŸil."
                    };
                }

                var existingAdmin = await _context.Users
                    .AnyAsync(u => u.DepartmentId == dto.DepartmentId && u.UserType == UserRoles.Admin && u.IsActive);

                if (existingAdmin)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "Bu bÃ¶lÃ¼mde zaten bir danÄ±ÅŸman mevcut. Ã–nce mevcut danÄ±ÅŸmanÄ± tenzil edin."
                    };
                }

                var previousRole = teacher.UserType;
                teacher.UserType = UserRoles.Admin;
                teacher.DepartmentId = dto.DepartmentId;
                teacher.PromotedBy = promoterId;
                teacher.PromotedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                teacher.UpdatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

                await _context.SaveChangesAsync();

                _logger.LogInformation("Ã–ÄŸretmen {TeacherId} Admin rolÃ¼ne terfi ettirildi. Terfi eden: {PromoterId}", dto.TeacherId, promoterId);

                return new RoleChangeResultDto
                {
                    Success = true,
                    Message = "Ã–ÄŸretmen baÅŸarÄ±yla bÃ¶lÃ¼m danÄ±ÅŸmanÄ± olarak atandÄ±.",
                    UserId = teacher.Id,
                    PreviousRole = previousRole,
                    NewRole = UserRoles.Admin,
                    ChangedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Ã–ÄŸretmen terfi edilirken hata oluÅŸtu");
                return new RoleChangeResultDto
                {
                    Success = false,
                    Message = "Terfi iÅŸlemi sÄ±rasÄ±nda bir hata oluÅŸtu."
                };
            }
        }

        public async Task<RoleChangeResultDto> DemoteAdminToTeacherAsync(DemoteToTeacherDto dto, int promoterId, int promoterFacultyId)
        {
            try
            {
                var admin = await _context.Users
                    .Include(u => u.Department)
                    .FirstOrDefaultAsync(u => u.Id == dto.AdminId && u.UserType == UserRoles.Admin && u.IsActive);

                if (admin == null)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "Admin bulunamadÄ± veya aktif deÄŸil."
                    };
                }

                if (admin.Department?.FacultyId != promoterFacultyId)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "Bu admin sizin fakÃ¼ltenizde deÄŸil."
                    };
                }

                var previousRole = admin.UserType;
                admin.UserType = UserRoles.Teacher;
                admin.PromotedBy = null;
                admin.PromotedDate = null;
                admin.UpdatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

                await _context.SaveChangesAsync();

                _logger.LogInformation("Admin {AdminId} Teacher rolÃ¼ne tenzil edildi. Ä°ÅŸlemi yapan: {PromoterId}", dto.AdminId, promoterId);

                return new RoleChangeResultDto
                {
                    Success = true,
                    Message = "DanÄ±ÅŸman baÅŸarÄ±yla Ã¶ÄŸretmen rolÃ¼ne tenzil edildi.",
                    UserId = admin.Id,
                    PreviousRole = previousRole,
                    NewRole = UserRoles.Teacher,
                    ChangedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Admin tenzil edilirken hata oluÅŸtu");
                return new RoleChangeResultDto
                {
                    Success = false,
                    Message = "Tenzil iÅŸlemi sÄ±rasÄ±nda bir hata oluÅŸtu."
                };
            }
        }

        public async Task<List<FacultyTeacherDto>> GetFacultyTeachersAsync(int facultyId)
        {
            return await _context.Users
                .Include(u => u.Department)
                .Where(u => u.FacultyId == facultyId && u.UserType == UserRoles.Teacher && u.IsActive)
                .Select(u => new FacultyTeacherDto
                {
                    Id = u.Id,
                    Email = u.Email,
                    FirstName = u.FirstName,
                    LastName = u.LastName,
                    DepartmentId = u.DepartmentId,
                    DepartmentName = u.Department != null ? u.Department.Name : null,
                    CourseCount = u.TeacherCourses.Count(c => c.IsActive),
                    IsActive = u.IsActive,
                    CanPromoteToAdmin = true
                })
                .OrderBy(u => u.LastName)
                .ThenBy(u => u.FirstName)
                .ToListAsync();
        }

        public async Task<List<FacultyAdminDto>> GetFacultyAdminsAsync(int facultyId)
        {
            return await _context.Users
                .Include(u => u.Department)
                .Include(u => u.Promoter)
                .Where(u => u.Department != null && u.Department.FacultyId == facultyId && u.UserType == UserRoles.Admin && u.IsActive)
                .Select(u => new FacultyAdminDto
                {
                    Id = u.Id,
                    Email = u.Email,
                    FirstName = u.FirstName,
                    LastName = u.LastName,
                    DepartmentId = u.DepartmentId,
                    DepartmentName = u.Department != null ? u.Department.Name : null,
                    PromotedDate = u.PromotedDate,
                    PromotedByName = u.Promoter != null ? $"{u.Promoter.FirstName} {u.Promoter.LastName}" : null,
                    IsActive = u.IsActive
                })
                .OrderBy(u => u.DepartmentName)
                .ThenBy(u => u.LastName)
                .ToListAsync();
        }


        public async Task<RoleChangeResultDto> PromoteAdminToSuperAdminAsync(PromoteToSuperAdminDto dto, int promoterId)
        {
            try
            {
                var user = await _context.Users
                    .FirstOrDefaultAsync(u => u.Id == dto.AdminId && (u.UserType == UserRoles.Admin || u.UserType == UserRoles.Teacher) && u.IsActive);

                if (user == null)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "KullanÄ±cÄ± bulunamadÄ± veya aktif deÄŸil."
                    };
                }


                var faculty = await _context.Faculties
                    .FirstOrDefaultAsync(f => f.Id == dto.FacultyId && f.IsActive);

                if (faculty == null)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "FakÃ¼lte bulunamadÄ± veya aktif deÄŸil."
                    };
                }

                if (faculty.DeanId != null)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "Bu fakÃ¼ltede zaten bir dekan mevcut. Ã–nce mevcut dekanÄ± tenzil edin."
                    };
                }

                var previousRole = user.UserType;
                user.UserType = UserRoles.SuperAdmin;
                user.FacultyId = dto.FacultyId;
                user.DepartmentId = null;
                user.PromotedBy = promoterId;
                user.PromotedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                user.UpdatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

                faculty.DeanId = user.Id;

                await _context.SaveChangesAsync();

                _logger.LogInformation("{UserRole} {UserId} SuperAdmin rolÃ¼ne terfi ettirildi. FakÃ¼lte: {FacultyId}, Terfi eden: {PromoterId}",
                    previousRole, dto.AdminId, dto.FacultyId, promoterId);

                return new RoleChangeResultDto
                {
                    Success = true,
                    Message = "KullanÄ±cÄ± baÅŸarÄ±yla fakÃ¼lte dekanÄ± olarak atandÄ±.",
                    UserId = user.Id,
                    PreviousRole = previousRole,
                    NewRole = UserRoles.SuperAdmin,
                    ChangedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "KullanÄ±cÄ± SuperAdmin'e terfi edilirken hata oluÅŸtu");
                return new RoleChangeResultDto
                {
                    Success = false,
                    Message = "Terfi iÅŸlemi sÄ±rasÄ±nda bir hata oluÅŸtu."
                };
            }
        }

        public async Task<RoleChangeResultDto> DemoteSuperAdminToTeacherAsync(int superAdminId, int promoterId)
        {
            try
            {
                var superAdmin = await _context.Users
                    .Include(u => u.Faculty)
                    .FirstOrDefaultAsync(u => u.Id == superAdminId && u.UserType == UserRoles.SuperAdmin && u.IsActive);

                if (superAdmin == null)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "Dekan bulunamadÄ± veya aktif deÄŸil."
                    };
                }

                if (superAdmin.Faculty != null)
                {
                    superAdmin.Faculty.DeanId = null;
                }

                var previousRole = superAdmin.UserType;
                superAdmin.UserType = UserRoles.Teacher;
                superAdmin.FacultyId = null;
                superAdmin.DepartmentId = null;
                superAdmin.PromotedBy = null;
                superAdmin.PromotedDate = null;
                superAdmin.UpdatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

                await _context.SaveChangesAsync();

                _logger.LogInformation("Dekan {SuperAdminId} Ã–ÄŸretmen rolÃ¼ne tenzil edildi. Ä°ÅŸlemi yapan: {PromoterId}",
                    superAdminId, promoterId);

                return new RoleChangeResultDto
                {
                    Success = true,
                    Message = "Dekan baÅŸarÄ±yla Ã¶ÄŸretmen rolÃ¼ne tenzil edildi.",
                    UserId = superAdmin.Id,
                    PreviousRole = previousRole,
                    NewRole = UserRoles.Teacher,
                    ChangedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Dekan tenzil edilirken hata oluÅŸtu");
                return new RoleChangeResultDto
                {
                    Success = false,
                    Message = "Tenzil iÅŸlemi sÄ±rasÄ±nda bir hata oluÅŸtu."
                };
            }
        }

        public async Task<List<SuperAdminListDto>> GetAllSuperAdminsAsync()
        {
            return await _context.Users
                .Include(u => u.Faculty)
                .Include(u => u.Promoter)
                .Where(u => u.UserType == UserRoles.SuperAdmin && u.IsActive)
                .Select(u => new SuperAdminListDto
                {
                    Id = u.Id,
                    Email = u.Email,
                    FirstName = u.FirstName,
                    LastName = u.LastName,
                    FacultyId = u.FacultyId,
                    FacultyName = u.Faculty != null ? u.Faculty.Name : null,
                    PromotedDate = u.PromotedDate,
                    PromotedByName = u.Promoter != null ? $"{u.Promoter.FirstName} {u.Promoter.LastName}" : null,
                    IsActive = u.IsActive
                })
                .OrderBy(u => u.FacultyName)
                .ToListAsync();
        }

        public async Task<List<UserManagementDto>> GetAllAdminsAsync()
        {
            return await _context.Users
                .Include(u => u.Faculty)
                .Include(u => u.Department)
                .Include(u => u.Promoter)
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
                    PromotedByName = u.Promoter != null ? $"{u.Promoter.FirstName} {u.Promoter.LastName}" : null,
                    PromotedDate = u.PromotedDate
                })
                .OrderBy(u => u.FacultyName)
                .ThenBy(u => u.DepartmentName)
                .ToListAsync();
        }

        public async Task<UserRoleDistributionDto> GetUserRoleDistributionAsync()
        {
            var users = await _context.Users.ToListAsync();

            return new UserRoleDistributionDto
            {
                TotalUsers = users.Count,
                StudentCount = users.Count(u => u.UserType == UserRoles.Student),
                TeacherCount = users.Count(u => u.UserType == UserRoles.Teacher),
                AdminCount = users.Count(u => u.UserType == UserRoles.Admin),
                SuperAdminCount = users.Count(u => u.UserType == UserRoles.SuperAdmin),
                AlfaAdminCount = users.Count(u => u.UserType == UserRoles.AlfaAdmin),
                ActiveUsers = users.Count(u => u.IsActive),
                InactiveUsers = users.Count(u => !u.IsActive),
                UnverifiedUsers = users.Count(u => !u.IsEmailVerified)
            };
        }


        public async Task<UserStatusResultDto> ToggleUserStatusAsync(ToggleUserStatusDto dto, int currentUserId, string currentUserRole)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .FirstOrDefaultAsync(u => u.Id == dto.UserId);

                if (user == null)
                {
                    return new UserStatusResultDto
                    {
                        Success = false,
                        Message = "KullanÄ±cÄ± bulunamadÄ±."
                    };
                }

                if (user.Id == currentUserId)
                {
                    return new UserStatusResultDto
                    {
                        Success = false,
                        Message = "Kendinizi deaktif edemezsiniz."
                    };
                }

                if (user.UserType == UserRoles.AlfaAdmin)
                {
                    return new UserStatusResultDto
                    {
                        Success = false,
                        Message = "RektÃ¶r hesabÄ± deaktif edilemez."
                    };
                }

                if (user.UserType == UserRoles.SuperAdmin && currentUserRole != UserRoles.AlfaAdmin)
                {
                    return new UserStatusResultDto
                    {
                        Success = false,
                        Message = "Dekan hesaplarÄ±nÄ± sadece rektÃ¶r deaktif edebilir."
                    };
                }

                user.IsActive = dto.IsActive;
                user.UpdatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

                await _context.SaveChangesAsync();

                return new UserStatusResultDto
                {
                    Success = true,
                    Message = dto.IsActive ? "KullanÄ±cÄ± aktif edildi." : "KullanÄ±cÄ± deaktif edildi.",
                    UserId = user.Id,
                    NewStatus = dto.IsActive
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "KullanÄ±cÄ± durumu deÄŸiÅŸtirilirken hata oluÅŸtu");
                return new UserStatusResultDto
                {
                    Success = false,
                    Message = "Ä°ÅŸlem sÄ±rasÄ±nda bir hata oluÅŸtu."
                };
            }
        }

        public async Task<UserManagementDto?> GetUserDetailsAsync(int userId)
        {
            return await _context.Users
                .Include(u => u.Faculty)
                .Include(u => u.Department)
                .Include(u => u.Promoter)
                .Where(u => u.Id == userId)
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
                .FirstOrDefaultAsync();
        }

        public async Task<bool> CanPromoteUserAsync(int userId, string targetRole, int? facultyId = null)
        {
            var user = await _context.Users
                .Include(u => u.Department)
                .FirstOrDefaultAsync(u => u.Id == userId && u.IsActive);

            if (user == null) return false;

            switch (targetRole)
            {
                case UserRoles.Admin:
                    if (user.UserType != UserRoles.Teacher) return false;
                    if (facultyId.HasValue && user.FacultyId != facultyId) return false;
                    return true;

                case UserRoles.SuperAdmin:
                    if (user.UserType != UserRoles.Admin) return false;
                    return true;

                default:
                    return false;
            }
        }
    }
}
