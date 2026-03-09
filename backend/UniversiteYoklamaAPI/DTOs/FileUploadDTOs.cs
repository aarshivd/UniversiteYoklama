namespace UniversiteYoklamaAPI.DTOs
{
    public class FileUploadResponseDto
    {
        public int FileId { get; set; }
        public required string FileName { get; set; }
        public long FileSize { get; set; }
    }
}
