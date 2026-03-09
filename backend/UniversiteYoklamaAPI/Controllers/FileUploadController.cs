using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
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

        // Magic bytes for MIME type validation
        private static readonly Dictionary<string, byte[]> _allowedSignatures = new()
        {
            { ".pdf",  new byte[] { 0x25, 0x50, 0x44, 0x46 } },       // %PDF
            { ".jpg",  new byte[] { 0xFF, 0xD8, 0xFF } },              // JPEG
            { ".jpeg", new byte[] { 0xFF, 0xD8, 0xFF } },              // JPEG
            { ".png",  new byte[] { 0x89, 0x50, 0x4E, 0x47 } },        // PNG
            { ".doc",  new byte[] { 0xD0, 0xCF, 0x11, 0xE0 } },        // OLE2 (DOC)
            { ".docx", new byte[] { 0x50, 0x4B, 0x03, 0x04 } },        // ZIP/DOCX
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

        public FileUploadController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpPost("excuse")]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(21 * 1024 * 1024)] // 20 MB + overhead
        public async Task<ActionResult<ApiResponseDto<FileUploadResponseDto>>> UploadExcuseFile(IFormFile file)
        {
            try
            {
                if (file == null || file.Length == 0)
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult("Dosya seçilmedi."));
                }

                // Dosya boyutu kontrolü (20 MB)
                const long maxFileSize = 20 * 1024 * 1024;
                if (file.Length > maxFileSize)
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult("Dosya boyutu 20 MB'dan büyük olamaz."));
                }

                // İzin verilen dosya türleri
                var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".pdf", ".doc", ".docx" };
                var fileExtension = Path.GetExtension(file.FileName).ToLowerInvariant();

                if (!Array.Exists(allowedExtensions, ext => ext == fileExtension))
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult(
                        "Geçersiz dosya türü. İzin verilen: jpg, jpeg, png, pdf, doc, docx"));
                }

                // Magic bytes dogrulama
                if (!ValidateFileSignature(file, fileExtension))
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult(
                        "Dosya içeriği uzantısıyla uyuşmuyor. Geçersiz dosya."));
                }

                // Dosya içeriğini byte[] olarak oku
                byte[] fileContent;
                using (var memoryStream = new MemoryStream())
                {
                    await file.CopyToAsync(memoryStream);
                    fileContent = memoryStream.ToArray();
                }

                var contentType = _contentTypes.GetValueOrDefault(fileExtension, "application/octet-stream");

                // DB'ye kaydet (ExcuseId=null — henüz excuse'a bağlanmadı)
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
                    .FirstOrDefaultAsync(f => f.Id == fileId);

                if (excuseFile == null)
                {
                    return NotFound(ApiResponseDto<string>.ErrorResult("Dosya bulunamadı."));
                }

                // DB'de binary içerik varsa doğrudan döndür
                if (excuseFile.FileContent != null && excuseFile.FileContent.Length > 0)
                {
                    return File(excuseFile.FileContent, excuseFile.ContentType, excuseFile.OriginalFileName);
                }

                // Fallback: Eski kayıtlar disk'te saklanmış olabilir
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
    }
}
