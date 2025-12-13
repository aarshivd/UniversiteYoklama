using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System;
using System.IO;
using System.Threading.Tasks;
using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Controllers
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class FileUploadController : ControllerBase
    {
        private readonly string _uploadFolder;

        public FileUploadController(IWebHostEnvironment environment)
        {
            _uploadFolder = Path.Combine(environment.ContentRootPath, "Uploads", "Excuses");

            // Klasör yoksa oluştur
            if (!Directory.Exists(_uploadFolder))
            {
                Directory.CreateDirectory(_uploadFolder);
            }
        }

        [HttpPost("excuse")]
        public async Task<ActionResult<ApiResponseDto<FileUploadResponseDto>>> UploadExcuseFile([FromForm] IFormFile file)
        {
            try
            {
                if (file == null || file.Length == 0)
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult("Dosya seçilmedi."));
                }

                // Dosya boyutu kontrolü (10 MB)
                const long maxFileSize = 10 * 1024 * 1024;
                if (file.Length > maxFileSize)
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult("Dosya boyutu 10 MB'dan büyük olamaz."));
                }

                // İzin verilen dosya türleri
                var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".pdf", ".doc", ".docx" };
                var fileExtension = Path.GetExtension(file.FileName).ToLowerInvariant();

                if (!Array.Exists(allowedExtensions, ext => ext == fileExtension))
                {
                    return BadRequest(ApiResponseDto<FileUploadResponseDto>.ErrorResult(
                        "Geçersiz dosya türü. İzin verilen: jpg, jpeg, png, pdf, doc, docx"));
                }

                // Benzersiz dosya adı oluştur
                var uniqueFileName = $"{Guid.NewGuid()}{fileExtension}";
                var filePath = Path.Combine(_uploadFolder, uniqueFileName);

                // Dosyayı kaydet
                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await file.CopyToAsync(stream);
                }

                var response = new FileUploadResponseDto
                {
                    FilePath = $"Uploads/Excuses/{uniqueFileName}",
                    FileName = file.FileName,
                    FileSize = file.Length
                };

                return Ok(ApiResponseDto<FileUploadResponseDto>.SuccessResult(response, "Dosya başarıyla yüklendi."));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponseDto<FileUploadResponseDto>.ErrorResult("Dosya yükleme hatası.", ex.Message));
            }
        }

        [HttpGet("excuse/{fileName}")]
        public IActionResult DownloadExcuseFile(string fileName)
        {
            try
            {
                // Path Traversal saldırılarına karşı güvenlik kontrolü
                var safeFileName = Path.GetFileName(fileName); // Sadece dosya adını al, path karakterlerini temizle

                // Geçersiz karakterler kontrolü
                if (string.IsNullOrWhiteSpace(safeFileName) ||
                    safeFileName.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0 ||
                    safeFileName.Contains("..") ||
                    safeFileName.Contains("/") ||
                    safeFileName.Contains("\\"))
                {
                    return BadRequest(ApiResponseDto<string>.ErrorResult("Geçersiz dosya adı."));
                }

                var filePath = Path.Combine(_uploadFolder, safeFileName);

                // Dosya yolunun güvenli klasör içinde olduğunu doğrula
                var fullPath = Path.GetFullPath(filePath);
                var uploadFolderPath = Path.GetFullPath(_uploadFolder);

                if (!fullPath.StartsWith(uploadFolderPath, StringComparison.OrdinalIgnoreCase))
                {
                    return BadRequest(ApiResponseDto<string>.ErrorResult("Geçersiz dosya yolu."));
                }

                if (!System.IO.File.Exists(fullPath))
                {
                    return NotFound(ApiResponseDto<string>.ErrorResult("Dosya bulunamadı."));
                }

                var fileBytes = System.IO.File.ReadAllBytes(fullPath);
                var fileExtension = Path.GetExtension(safeFileName).ToLowerInvariant();

                var contentType = fileExtension switch
                {
                    ".pdf" => "application/pdf",
                    ".jpg" or ".jpeg" => "image/jpeg",
                    ".png" => "image/png",
                    ".doc" => "application/msword",
                    ".docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    _ => "application/octet-stream"
                };

                return File(fileBytes, contentType, safeFileName);
            }
            catch (Exception)
            {
                return StatusCode(500, ApiResponseDto<string>.ErrorResult("Dosya indirme hatası."));
            }
        }
    }
}
