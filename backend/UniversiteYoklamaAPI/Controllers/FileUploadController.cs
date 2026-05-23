using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class FileUploadController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        private static readonly Dictionary<string, byte[]> _allowedSignatures = new()
        {
            { ".pdf",  new byte[] { 0x25, 0x50, 0x44, 0x46 } },
            { ".jpg",  new byte[] { 0xFF, 0xD8, 0xFF } },
            { ".jpeg", new byte[] { 0xFF, 0xD8, 0xFF } },
            { ".png",  new byte[] { 0x89, 0x50, 0x4E, 0x47 } },
            { ".doc",  new byte[] { 0xD0, 0xCF, 0x11, 0xE0 } },
            { ".docx", new byte[] { 0x50, 0x4B, 0x03, 0x04 } },
        };

        private static readonly Dictionary<string, string> _contentTypes = new()
        {
            { ".pdf", "application/pdf" },
            { ".jpg", "image/jpeg" },
            { ".jpeg", "image/jpeg" },
            { ".png", "image/png" },
            { ".doc", "application/msword" },
            { ".docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
        };

        private static bool ValidateFileSignature(IFormFile file, string extension)
        {
            if (!_allowedSignatures.TryGetValue(extension, out var expectedBytes))
                return false;

            using var reader = new BinaryReader(file.OpenReadStream());
            var headerBytes = reader.ReadBytes(expectedBytes.Length);
            return headerBytes.SequenceEqual(expectedBytes);
        }

        private static bool IsPolyglotSuspicious(IFormFile file, string declaredExtension)
        {
            if (declaredExtension == ".docx" || declaredExtension == ".xlsx") return false;

            using var reader = new BinaryReader(file.OpenReadStream());
            var header = reader.ReadBytes(8);
            if (header.Length < 4) return false;

            var isPdfHeader = header[0] == 0x25 && header[1] == 0x50 && header[2] == 0x44 && header[3] == 0x46;
            var isZipHeader = header[0] == 0x50 && header[1] == 0x4B && header[2] == 0x03 && header[3] == 0x04;

            if (declaredExtension == ".pdf" && isZipHeader) return true;

            if ((declaredExtension == ".doc" || declaredExtension == ".jpg" || declaredExtension == ".jpeg" || declaredExtension == ".png")
                && isPdfHeader)
                return true;

            return false;
        }

        private static bool IsContentTypeMatch(IFormFile file, string declaredExtension)
        {
            if (!_contentTypes.TryGetValue(declaredExtension, out var expectedCt))
                return true;

            return string.Equals(file.ContentType, expectedCt, StringComparison.OrdinalIgnoreCase);
        }

        private readonly IAuditLogService _auditLogService;

        public FileUploadController(ApplicationDbContext context, IAuditLogService auditLogService)
        {
            _context = context;
            _auditLogService = auditLogService;
        }

        private int? TryGetCurrentUserId()
        {
            var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(claim, out var id) ? id : (int?)null;
        }

        [HttpPost("excuse")]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(21 * 1024 * 1024)]
        public async Task<ActionResult<ApiResponseDto<FileUploadResponseDto>>> UploadExcuseFile(IFormFile file)
        {
            try
            {
                if (file == null || file.Length == 0)
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult("Dosya seçilmedi."));
                }

                const long maxFileSize = 20 * 1024 * 1024;
                if (file.Length > maxFileSize)
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult("Dosya boyutu 20 MB'dan büyük olamaz."));
                }

                var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".pdf", ".doc", ".docx" };
                var fileExtension = Path.GetExtension(file.FileName).ToLowerInvariant();

                if (!Array.Exists(allowedExtensions, ext => ext == fileExtension))
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult(
                        "Geçersiz dosya türü. İzin verilen: jpg, jpeg, png, pdf, doc, docx"));
                }

                if (!ValidateFileSignature(file, fileExtension))
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult(
                        "Dosya içeriği uzantısıyla uyuşmuyor. Geçersiz dosya."));
                }

                if (IsPolyglotSuspicious(file, fileExtension))
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult(
                        "Dosya formatı polyglot olarak tespit edildi (bildirilen uzantıyla uyumsuz iç yapı)."));
                }

                if (!IsContentTypeMatch(file, fileExtension))
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult(
                        $"Dosya MIME türü uzantıyla uyumsuz (beklenen: {_contentTypes[fileExtension]}, gelen: {file.ContentType})."));
                }

                byte[] fileContent;
                using (var memoryStream = new MemoryStream())
                {
                    await file.CopyToAsync(memoryStream);
                    fileContent = memoryStream.ToArray();
                }

                var contentType = _contentTypes.GetValueOrDefault(fileExtension, "application/octet-stream");

                var currentUserId = TryGetCurrentUserId();

                var excuseFile = new ExcuseFile
                {
                    ExcuseId = null,
                    FileContent = fileContent,
                    ContentType = contentType,
                    OriginalFileName = file.FileName,
                    FileSize = file.Length,
                    UploadedAt = DateTime.UtcNow,
                    UploadedByUserId = currentUserId,
                };

                _context.ExcuseFiles.Add(excuseFile);
                await _context.SaveChangesAsync();

                if (currentUserId.HasValue)
                {
                    await _auditLogService.LogAsync(AuditActions.FileUploaded, currentUserId.Value,
                        $"Mazeret belgesi yüklendi (fileId: {excuseFile.Id}, ad: {file.FileName}, boyut: {file.Length} B)",
                        HttpContext, entityType: "ExcuseFile", entityId: excuseFile.Id);
                }

                var response = new FileUploadResponseDto
                {
                    FileId = excuseFile.Id,
                    FileName = file.FileName,
                    FileSize = file.Length
                };

                return Ok(ApiResponseDto<FileUploadResponseDto>.SuccessResult(response, "Dosya başarıyla yüklendi."));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<FileUploadResponseDto>.ErrorResult("Dosya yükleme hatası."));
            }
        }

        [HttpGet("excuse/{fileId:int}")]
        public async Task<IActionResult> DownloadExcuseFile(int fileId)
        {
            try
            {
                var excuseFile = await _context.ExcuseFiles
                    .Include(f => f.Excuse)
                        .ThenInclude(e => e!.AttendanceRecord)
                            .ThenInclude(ar => ar!.Session)
                                .ThenInclude(s => s!.Course)
                    .FirstOrDefaultAsync(f => f.Id == fileId);

                if (excuseFile == null)
                {
                    return NotFound(ApiResponseDto<string>.ErrorResult("Dosya bulunamadı."));
                }

                var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
                if (!int.TryParse(userIdClaim, out var currentUserId))
                {
                    return StatusCode(403, ApiResponseDto<string>.ErrorResult("Kullanıcı kimliği doğrulanamadı."));
                }
                var userRole = User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;

                var excuse = excuseFile.Excuse;
                var course = excuse?.AttendanceRecord?.Session?.Course;
                bool allowed = false;

                if (userRole == "Student")
                {
                    allowed = excuse?.StudentId == currentUserId;
                }
                else if (userRole == "Teacher")
                {
                    allowed = course?.TeacherId == currentUserId;
                }
                else if (userRole == "Admin" || userRole == "SuperAdmin" || userRole == "AlfaAdmin")
                {
                    var deptIdClaim = User.FindFirstValue("DepartmentId");
                    if (int.TryParse(deptIdClaim, out var deptId))
                    {
                        allowed = course?.DepartmentId == deptId;
                    }
                }

                if (!allowed)
                {
                    return StatusCode(403, ApiResponseDto<string>.ErrorResult("Bu dosyaya erişim yetkiniz yok."));
                }

                if (excuseFile.FileContent == null || excuseFile.FileContent.Length == 0)
                {
                    return NotFound(ApiResponseDto<string>.ErrorResult("Dosya içeriği bulunamadı."));
                }

                await _auditLogService.LogAsync(AuditActions.FileDownloaded, currentUserId,
                    $"Mazeret belgesi indirildi (fileId: {fileId}, ad: {excuseFile.OriginalFileName}, sahibi: {excuse?.StudentId})",
                    HttpContext, entityType: "ExcuseFile", entityId: fileId);

                var cd = new System.Net.Mime.ContentDisposition
                {
                    FileName = excuseFile.OriginalFileName,
                    Inline = false
                };
                Response.Headers.Append("Content-Disposition", cd.ToString());
                return File(excuseFile.FileContent, excuseFile.ContentType);
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<string>.ErrorResult("Dosya indirme hatası."));
            }
        }


        [HttpPost("device-change")]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(21 * 1024 * 1024)]
        public async Task<ActionResult<ApiResponseDto<FileUploadResponseDto>>> UploadDeviceChangeFile(IFormFile file)
        {
            try
            {
                if (file == null || file.Length == 0)
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult("Dosya seçilmedi."));
                }

                const long maxFileSize = 20 * 1024 * 1024;
                if (file.Length > maxFileSize)
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult("Dosya boyutu 20 MB'dan büyük olamaz."));
                }

                var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".pdf", ".doc", ".docx" };
                var fileExtension = Path.GetExtension(file.FileName).ToLowerInvariant();

                if (!Array.Exists(allowedExtensions, ext => ext == fileExtension))
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult(
                        "Geçersiz dosya türü. İzin verilen: jpg, jpeg, png, pdf, doc, docx"));
                }

                if (!ValidateFileSignature(file, fileExtension))
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult(
                        "Dosya içeriği uzantısıyla uyuşmuyor. Geçersiz dosya."));
                }

                byte[] fileContent;
                using (var memoryStream = new MemoryStream())
                {
                    await file.CopyToAsync(memoryStream);
                    fileContent = memoryStream.ToArray();
                }

                var contentType = _contentTypes.GetValueOrDefault(fileExtension, "application/octet-stream");

                var currentUserId = TryGetCurrentUserId();

                var deviceChangeFile = new DeviceChangeRequestFile
                {
                    DeviceChangeRequestId = null,
                    FileContent = fileContent,
                    ContentType = contentType,
                    OriginalFileName = file.FileName,
                    FileSize = file.Length,
                    UploadedAt = DateTime.UtcNow,
                    UploadedByUserId = currentUserId,
                };

                _context.DeviceChangeRequestFiles.Add(deviceChangeFile);
                await _context.SaveChangesAsync();

                if (currentUserId.HasValue)
                {
                    await _auditLogService.LogAsync(AuditActions.FileUploaded, currentUserId.Value,
                        $"Cihaz değişiklik belgesi yüklendi (fileId: {deviceChangeFile.Id}, ad: {file.FileName}, boyut: {file.Length} B)",
                        HttpContext, entityType: "DeviceChangeRequestFile", entityId: deviceChangeFile.Id);
                }

                var response = new FileUploadResponseDto
                {
                    FileId = deviceChangeFile.Id,
                    FileName = file.FileName,
                    FileSize = file.Length
                };

                return Ok(ApiResponseDto<FileUploadResponseDto>.SuccessResult(response, "Dosya başarıyla yüklendi."));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<FileUploadResponseDto>.ErrorResult("Dosya yükleme hatası."));
            }
        }

        [HttpGet("device-change/{fileId:int}")]
        public async Task<IActionResult> DownloadDeviceChangeFile(int fileId)
        {
            try
            {
                var deviceChangeFile = await _context.DeviceChangeRequestFiles
                    .Include(f => f.DeviceChangeRequest)
                        .ThenInclude(r => r!.User)
                    .FirstOrDefaultAsync(f => f.Id == fileId);

                if (deviceChangeFile == null)
                {
                    return NotFound(ApiResponseDto<string>.ErrorResult("Dosya bulunamadı."));
                }

                var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
                if (!int.TryParse(userIdClaim, out var currentUserId))
                {
                    return StatusCode(403, ApiResponseDto<string>.ErrorResult("Kullanıcı kimliği doğrulanamadı."));
                }
                var userRole = User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;

                var request = deviceChangeFile.DeviceChangeRequest;
                var studentDeptId = request?.User?.DepartmentId;
                bool allowed = false;

                if (userRole == "Student")
                {
                    allowed = request?.UserId == currentUserId;
                }
                else if (userRole == "Admin" || userRole == "SuperAdmin" || userRole == "AlfaAdmin")
                {
                    var adminDeptClaim = User.FindFirstValue("DepartmentId");
                    if (int.TryParse(adminDeptClaim, out var adminDeptId))
                    {
                        allowed = studentDeptId == adminDeptId;
                    }
                }

                if (!allowed)
                {
                    return StatusCode(403, ApiResponseDto<string>.ErrorResult("Bu dosyaya erişim yetkiniz yok."));
                }

                if (deviceChangeFile.FileContent == null || deviceChangeFile.FileContent.Length == 0)
                {
                    return NotFound(ApiResponseDto<string>.ErrorResult("Dosya içeriği bulunamadı."));
                }

                await _auditLogService.LogAsync(AuditActions.FileDownloaded, currentUserId,
                    $"Cihaz değişiklik belgesi indirildi (fileId: {fileId}, ad: {deviceChangeFile.OriginalFileName}, sahibi: {request?.UserId})",
                    HttpContext, entityType: "DeviceChangeRequestFile", entityId: fileId);

                var cd = new System.Net.Mime.ContentDisposition
                {
                    FileName = deviceChangeFile.OriginalFileName,
                    Inline = false
                };
                Response.Headers.Append("Content-Disposition", cd.ToString());
                return File(deviceChangeFile.FileContent, deviceChangeFile.ContentType);
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<string>.ErrorResult("Dosya indirme hatası."));
            }
        }

        [HttpPost("profile-photo")]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(6 * 1024 * 1024)]
        public async Task<ActionResult<ApiResponseDto<object>>> UploadProfilePhoto(IFormFile file)
        {
            try
            {
                if (file == null || file.Length == 0)
                {
                    return BadRequest(ApiResponseDto<object>.ErrorResult("Dosya seçilmedi."));
                }

                const long maxFileSize = 5 * 1024 * 1024;
                if (file.Length > maxFileSize)
                {
                    return BadRequest(ApiResponseDto<object>.ErrorResult("Profil fotoğrafı 5 MB'dan büyük olamaz."));
                }

                var fileExtension = Path.GetExtension(file.FileName).ToLowerInvariant();
                var allowed = new[] { ".jpg", ".jpeg", ".png" };
                if (!Array.Exists(allowed, e => e == fileExtension))
                {
                    return BadRequest(ApiResponseDto<object>.ErrorResult("Sadece JPG ve PNG dosyaları kabul edilir."));
                }

                if (!ValidateFileSignature(file, fileExtension))
                {
                    return BadRequest(ApiResponseDto<object>.ErrorResult("Dosya içeriği uzantısıyla uyuşmuyor."));
                }

                if (!IsContentTypeMatch(file, fileExtension))
                {
                    return BadRequest(ApiResponseDto<object>.ErrorResult("Dosya MIME türü uzantıyla uyumsuz."));
                }

                var currentUserId = TryGetCurrentUserId();
                if (!currentUserId.HasValue)
                {
                    return StatusCode(403, ApiResponseDto<object>.ErrorResult("Kullanıcı kimliği doğrulanamadı."));
                }

                var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == currentUserId.Value && u.IsActive);
                if (user == null)
                {
                    return NotFound(ApiResponseDto<object>.ErrorResult("Kullanıcı bulunamadı."));
                }

                byte[] photoContent;
                using (var memoryStream = new MemoryStream())
                {
                    await file.CopyToAsync(memoryStream);
                    photoContent = memoryStream.ToArray();
                }

                var contentType = _contentTypes.GetValueOrDefault(fileExtension, "image/jpeg");

                user.ProfilePhoto = photoContent;
                user.ProfilePhotoContentType = contentType;
                user.ProfilePhotoUpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.ProfilePhotoUploaded, currentUserId.Value,
                    $"Profil fotoğrafı güncellendi (boyut: {file.Length} B)",
                    HttpContext, entityType: "User", entityId: currentUserId.Value);

                return Ok(ApiResponseDto<object>.SuccessResult(
                    new { updatedAt = user.ProfilePhotoUpdatedAt },
                    "Profil fotoğrafı başarıyla güncellendi."));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<object>.ErrorResult("Profil fotoğrafı yüklenirken hata oluştu."));
            }
        }

        [AllowAnonymous]
        [HttpGet("profile-photo/{userId:int}")]
        public async Task<IActionResult> GetProfilePhoto(int userId)
        {
            try
            {
                var user = await _context.Users
                    .Where(u => u.Id == userId && u.IsActive)
                    .Select(u => new { u.ProfilePhoto, u.ProfilePhotoContentType })
                    .FirstOrDefaultAsync();

                if (user == null || user.ProfilePhoto == null || user.ProfilePhoto.Length == 0)
                {
                    return NotFound();
                }

                Response.Headers.CacheControl = "public, max-age=86400, immutable";
                return File(user.ProfilePhoto, user.ProfilePhotoContentType ?? "image/jpeg");
            }
            catch (Exception)
            {
                return StatusCode(500);
            }
        }

        [HttpDelete("profile-photo")]
        public async Task<ActionResult<ApiResponseDto<bool>>> DeleteProfilePhoto()
        {
            try
            {
                var currentUserId = TryGetCurrentUserId();
                if (!currentUserId.HasValue)
                {
                    return StatusCode(403, ApiResponseDto<bool>.ErrorResult("Kullanıcı kimliği doğrulanamadı."));
                }

                var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == currentUserId.Value && u.IsActive);
                if (user == null)
                {
                    return NotFound(ApiResponseDto<bool>.ErrorResult("Kullanıcı bulunamadı."));
                }

                if (user.ProfilePhoto == null && user.ProfilePhotoContentType == null)
                {
                    return Ok(ApiResponseDto<bool>.SuccessResult(true, "Silinecek profil fotoğrafı yok."));
                }

                user.ProfilePhoto = null;
                user.ProfilePhotoContentType = null;
                user.ProfilePhotoUpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();

                await _auditLogService.LogAsync(AuditActions.ProfilePhotoDeleted, currentUserId.Value,
                    "Profil fotoğrafı silindi",
                    HttpContext, entityType: "User", entityId: currentUserId.Value);

                return Ok(ApiResponseDto<bool>.SuccessResult(true, "Profil fotoğrafı silindi."));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<bool>.ErrorResult("Profil fotoğrafı silinirken hata oluştu."));
            }
        }
    }
}
