namespace UniversiteYoklamaAPI.DTOs
{
    public class ApiResponseDto<T>
    {
        public bool Success { get; set; }
        public string? Message { get; set; }
        public string? MessageKey { get; set; }
        public T? Data { get; set; }
        public string? Error { get; set; }

        public static ApiResponseDto<T> SuccessResult(T data, string? message = null)
        {
            return new ApiResponseDto<T>
            {
                Success = true,
                Data = data,
                Message = message
            };
        }

        public static ApiResponseDto<T> ErrorResult(string error, string? message = null)
        {
            return new ApiResponseDto<T>
            {
                Success = false,
                Error = error,
                Message = message
            };
        }

        public static ApiResponseDto<T> ErrorResult(string error, T? data, string? message = null)
        {
            return new ApiResponseDto<T>
            {
                Success = false,
                Error = error,
                Data = data,
                Message = message
            };
        }
    }
}
