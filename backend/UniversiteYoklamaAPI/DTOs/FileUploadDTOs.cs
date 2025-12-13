namespace UniversiteYoklamaAPI.DTOs
{
    public class FileUploadResponseDto
    {
        public required string FilePath { get; set; }
        public required string FileName { get; set; }
        public long FileSize { get; set; }
    }
}