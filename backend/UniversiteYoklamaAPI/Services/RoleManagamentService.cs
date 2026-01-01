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

        // ============================================
        // SUPERADMIN İŞLEMLERİ
        // ============================================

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
                        Message = "Öğretmen bulunamadı veya aktif değil."
                    };
                }

                // Bölümün fakültesini kontrol et
                var department = await _context.Departments
                    .FirstOrDefaultAsync(d => d.Id == dto.DepartmentId && d.FacultyId == promoterFacultyId && d.IsActive);

                if (department == null)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "Bölüm bulunamadı veya yetkiniz dışında."
                    };
                }

                // Öğretmenin bu fakültede olup olmadığını kontrol et
                if (teacher.FacultyId != promoterFacultyId)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "Bu öğretmen sizin fakültenizde değil."
                    };
                }

                // Zaten bu bölümde admin var mı kontrol et
                var existingAdmin = await _context.Users
                    .AnyAsync(u => u.DepartmentId == dto.DepartmentId && u.UserType == UserRoles.Admin && u.IsActive);

                if (existingAdmin)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "Bu bölümde zaten bir danışman mevcut. Önce mevcut danışmanı tenzil edin."
                    };
                }

                var previousRole = teacher.UserType;
                teacher.UserType = UserRoles.Admin;
                teacher.DepartmentId = dto.DepartmentId;
                teacher.PromotedBy = promoterId;
                teacher.PromotedDate = DateTime.UtcNow;
                teacher.UpdatedDate = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                _logger.LogInformation("Öğretmen {TeacherId} Admin rolüne terfi ettirildi. Terfi eden: {PromoterId}", dto.TeacherId, promoterId);

                return new RoleChangeResultDto
                {
                    Success = true,
                    Message = "Öğretmen başarıyla bölüm danışmanı olarak atandı.",
                    UserId = teacher.Id,
                    PreviousRole = previousRole,
                    NewRole = UserRoles.Admin,
                    ChangedAt = DateTime.UtcNow
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Öğretmen terfi edilirken hata oluştu");
                return new RoleChangeResultDto
                {
                    Success = false,
                    Message = "Terfi işlemi sırasında bir hata oluştu."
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
                        Message = "Admin bulunamadı veya aktif değil."
                    };
                }

                // Admin'in fakültesini kontrol et
                if (admin.Department?.FacultyId != promoterFacultyId)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "Bu admin sizin fakültenizde değil."
                    };
                }

                var previousRole = admin.UserType;
                admin.UserType = UserRoles.Teacher;
                admin.PromotedBy = null;
                admin.PromotedDate = null;
                admin.UpdatedDate = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                _logger.LogInformation("Admin {AdminId} Teacher rolüne tenzil edildi. İşlemi yapan: {PromoterId}", dto.AdminId, promoterId);

                return new RoleChangeResultDto
                {
                    Success = true,
                    Message = "Danışman başarıyla öğretmen rolüne tenzil edildi.",
                    UserId = admin.Id,
                    PreviousRole = previousRole,
                    NewRole = UserRoles.Teacher,
                    ChangedAt = DateTime.UtcNow
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Admin tenzil edilirken hata oluştu");
                return new RoleChangeResultDto
                {
                    Success = false,
                    Message = "Tenzil işlemi sırasında bir hata oluştu."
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

        // ============================================
        // ALFA ADMIN İŞLEMLERİ
        // ============================================

        public async Task<RoleChangeResultDto> PromoteAdminToSuperAdminAsync(PromoteToSuperAdminDto dto, int promoterId)
        {
            try
            {
                var admin = await _context.Users
                    .FirstOrDefaultAsync(u => u.Id == dto.AdminId && u.UserType == UserRoles.Admin && u.IsActive);

                if (admin == null)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "Admin bulunamadı veya aktif değil."
                    };
                }

                var faculty = await _context.Faculties
                    .FirstOrDefaultAsync(f => f.Id == dto.FacultyId && f.IsActive);

                if (faculty == null)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "Fakülte bulunamadı veya aktif değil."
                    };
                }

                // Fakültede zaten dekan var mı kontrol et
                if (faculty.DeanId != null)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "Bu fakültede zaten bir dekan mevcut. Önce mevcut dekanı tenzil edin."
                    };
                }

                var previousRole = admin.UserType;
                admin.UserType = UserRoles.SuperAdmin;
                admin.FacultyId = dto.FacultyId;
                admin.DepartmentId = null; // SuperAdmin bölüm bağımsız
                admin.PromotedBy = promoterId;
                admin.PromotedDate = DateTime.UtcNow;
                admin.UpdatedDate = DateTime.UtcNow;

                // Fakülteye dekan ata
                faculty.DeanId = admin.Id;

                await _context.SaveChangesAsync();

                _logger.LogInformation("Admin {AdminId} SuperAdmin rolüne terfi ettirildi. Fakülte: {FacultyId}, Terfi eden: {PromoterId}", 
                    dto.AdminId, dto.FacultyId, promoterId);

                return new RoleChangeResultDto
                {
                    Success = true,
                    Message = "Admin başarıyla fakülte dekanı olarak atandı.",
                    UserId = admin.Id,
                    PreviousRole = previousRole,
                    NewRole = UserRoles.SuperAdmin,
                    ChangedAt = DateTime.UtcNow
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Admin SuperAdmin'e terfi edilirken hata oluştu");
                return new RoleChangeResultDto
                {
                    Success = false,
                    Message = "Terfi işlemi sırasında bir hata oluştu."
                };
            }
        }

        public async Task<RoleChangeResultDto> DemoteSuperAdminToAdminAsync(DemoteToAdminDto dto, int promoterId)
        {
            try
            {
                var superAdmin = await _context.Users
                    .Include(u => u.Faculty)
                    .FirstOrDefaultAsync(u => u.Id == dto.SuperAdminId && u.UserType == UserRoles.SuperAdmin && u.IsActive);

                if (superAdmin == null)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "SuperAdmin bulunamadı veya aktif değil."
                    };
                }

                var department = await _context.Departments
                    .FirstOrDefaultAsync(d => d.Id == dto.DepartmentId && d.IsActive);

                if (department == null)
                {
                    return new RoleChangeResultDto
                    {
                        Success = false,
                        Message = "Hedef bölüm bulunamadı veya aktif değil."
                    };
                }

                // Fakülteden dekanı kaldır
                if (superAdmin.Faculty != null)
                {
                    superAdmin.Faculty.DeanId = null;
                }

                var previousRole = superAdmin.UserType;
                superAdmin.UserType = UserRoles.Admin;
                superAdmin.DepartmentId = dto.DepartmentId;
                superAdmin.FacultyId = department.FacultyId;
                superAdmin.PromotedBy = null;
                superAdmin.PromotedDate = null;
                superAdmin.UpdatedDate = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                _logger.LogInformation("SuperAdmin {SuperAdminId} Admin rolüne tenzil edildi. İşlemi yapan: {PromoterId}", 
                    dto.SuperAdminId, promoterId);

                return new RoleChangeResultDto
                {
                    Success = true,
                    Message = "Dekan başarıyla bölüm danışmanı rolüne tenzil edildi.",
                    UserId = superAdmin.Id,
                    PreviousRole = previousRole,
                    NewRole = UserRoles.Admin,
                    ChangedAt = DateTime.UtcNow
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SuperAdmin tenzil edilirken hata oluştu");
                return new RoleChangeResultDto
                {
                    Success = false,
                    Message = "Tenzil işlemi sırasında bir hata oluştu."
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

        // ============================================
        // ORTAK İŞLEMLER
        // ============================================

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
                        Message = "Kullanıcı bulunamadı."
                    };
                }

                // Kendini deaktif edemez
                if (user.Id == currentUserId)
                {
                    return new UserStatusResultDto
                    {
                        Success = false,
                        Message = "Kendinizi deaktif edemezsiniz."
                    };
                }

                // AlfaAdmin'i sadece başka bir AlfaAdmin deaktif edebilir (pratik olarak imkansız çünkü tek AlfaAdmin var)
                if (user.UserType == UserRoles.AlfaAdmin)
                {
                    return new UserStatusResultDto
                    {
                        Success = false,
                        Message = "Rektör hesabı deaktif edilemez."
                    };
                }

                // SuperAdmin sadece AlfaAdmin tarafından deaktif edilebilir
                if (user.UserType == UserRoles.SuperAdmin && currentUserRole != UserRoles.AlfaAdmin)
                {
                    return new UserStatusResultDto
                    {
                        Success = false,
                        Message = "Dekan hesaplarını sadece rektör deaktif edebilir."
                    };
                }

                user.IsActive = dto.IsActive;
                user.UpdatedDate = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                return new UserStatusResultDto
                {
                    Success = true,
                    Message = dto.IsActive ? "Kullanıcı aktif edildi." : "Kullanıcı deaktif edildi.",
                    UserId = user.Id,
                    NewStatus = dto.IsActive
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Kullanıcı durumu değiştirilirken hata oluştu");
                return new UserStatusResultDto
                {
                    Success = false,
                    Message = "İşlem sırasında bir hata oluştu."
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
                    // Teacher -> Admin terfi edilebilir
                    if (user.UserType != UserRoles.Teacher) return false;
                    // Aynı fakültede olmalı
                    if (facultyId.HasValue && user.FacultyId != facultyId) return false;
                    return true;

                case UserRoles.SuperAdmin:
                    // Admin -> SuperAdmin terfi edilebilir
                    if (user.UserType != UserRoles.Admin) return false;
                    return true;

                default:
                    return false;
            }
        }
    }
}