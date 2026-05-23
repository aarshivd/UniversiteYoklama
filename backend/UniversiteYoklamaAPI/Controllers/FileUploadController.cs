using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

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

        public FileUploadController(ApplicationDbContext context)
        {
            _context = context;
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

                var excuseFile = new ExcuseFile
                {
                    ExcuseId = null,
                    FileContent = fileContent,
                    ContentType = contentType,
                    OriginalFileName = file.FileName,
                    FileSize = file.Length,
                    UploadedAt = DateTime.UtcNow,
                };

                _context.ExcuseFiles.Add(excuseFile);
                await _context.SaveChangesAsync();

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

                if (excuseFile.FileContent != null && excuseFile.FileContent.Length > 0)
                {
                    return File(excuseFile.FileContent, excuseFile.ContentType, excuseFile.OriginalFileName);
                }

                var uploadsPath = Path.Combine(Directory.GetCurrentDirectory(), "Uploads", "Excuses", excuseFile.OriginalFileName);
                if (System.IO.File.Exists(uploadsPath))
                {
                    var fileBytes = await System.IO.File.ReadAllBytesAsync(uploadsPath);
                    return File(fileBytes, excuseFile.ContentType, excuseFile.OriginalFileName);
                }

                return NotFound(ApiResponseDto<string>.ErrorResult("Dosya içeriği bulunamadı."));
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

                var deviceChangeFile = new DeviceChangeRequestFile
                {
                    DeviceChangeRequestId = null,
                    FileContent = fileContent,
                    ContentType = contentType,
                    OriginalFileName = file.FileName,
                    FileSize = file.Length,
                    UploadedAt = DateTime.UtcNow,
                };

                _context.DeviceChangeRequestFiles.Add(deviceChangeFile);
                await _context.SaveChangesAsync();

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
                    .FirstOrDefaultAsync(f => f.Id == fileId);

                if (deviceChangeFile == null)
                {
                    return NotFound(ApiResponseDto<string>.ErrorResult("Dosya bulunamadı."));
                }

                if (deviceChangeFile.FileContent != null && deviceChangeFile.FileContent.Length > 0)
                {
                    return File(deviceChangeFile.FileContent, deviceChangeFile.ContentType, deviceChangeFile.OriginalFileName);
                }

                var uploadsPath = Path.Combine(Directory.GetCurrentDirectory(), "Uploads", "DeviceChangeDocuments", deviceChangeFile.OriginalFileName);
                if (System.IO.File.Exists(uploadsPath))
                {
                    var fileBytes = await System.IO.File.ReadAllBytesAsync(uploadsPath);
                    return File(fileBytes, deviceChangeFile.ContentType, deviceChangeFile.OriginalFileName);
                }

                return NotFound(ApiResponseDto<string>.ErrorResult("Dosya içeriği bulunamadı."));
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<string>.ErrorResult("Dosya indirme hatası."));
            }
        }
    }
}
