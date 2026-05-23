using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{
    public class LoginDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "Şifre gereklidir.")]
        public required string Password { get; set; }
    }

    public class BackupCodeLoginDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "Şifre gereklidir.")]
        public required string Password { get; set; }

        [Required(ErrorMessage = "Yedek kod gereklidir.")]
        [StringLength(8, MinimumLength = 8, ErrorMessage = "Yedek kod 8 karakter olmalıdır.")]
        public required string BackupCode { get; set; }

        public string? Platform { get; set; }

        public string? Mode { get; set; } = "temp";
    }

    public class RegisterDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "Şifre gereklidir.")]
        [StringLength(100, MinimumLength = 6, ErrorMessage = "Şifre en az 6, en fazla 100 karakter olmalıdır.")]
        public required string Password { get; set; }

        [Required(ErrorMessage = "Ad gereklidir.")]
        [StringLength(50, ErrorMessage = "Ad en fazla 50 karakter olabilir.")]
        public required string FirstName { get; set; }

        [Required(ErrorMessage = "Soyad gereklidir.")]
        [StringLength(50, ErrorMessage = "Soyad en fazla 50 karakter olabilir.")]
        public required string LastName { get; set; }

        [Required(ErrorMessage = "Kullanıcı tipi gereklidir.")]
        [RegularExpression("^(Student|Teacher)$", ErrorMessage = "Sadece Öğrenci veya Öğretmen olarak kayıt olabilirsiniz.")]
        public required string UserType { get; set; }

        public string? StudentNumber { get; set; }

        [Required(ErrorMessage = "Fakülte seçimi gereklidir.")]
        public int FacultyId { get; set; }

        [Required(ErrorMessage = "Bölüm seçimi gereklidir.")]
        public int DepartmentId { get; set; }
    }

    public class SendVerificationCodeDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "Şifre gereklidir.")]
        [StringLength(100, MinimumLength = 6, ErrorMessage = "Şifre en az 6, en fazla 100 karakter olmalıdır.")]
        public required string Password { get; set; }

        [Required(ErrorMessage = "Ad gereklidir.")]
        [StringLength(50, ErrorMessage = "Ad en fazla 50 karakter olabilir.")]
        public required string FirstName { get; set; }

        [Required(ErrorMessage = "Soyad gereklidir.")]
        [StringLength(50, ErrorMessage = "Soyad en fazla 50 karakter olabilir.")]
        public required string LastName { get; set; }

        [Required(ErrorMessage = "Kullanıcı tipi gereklidir.")]
        [RegularExpression("^(Student|Teacher)$", ErrorMessage = "Sadece Öğrenci veya Öğretmen olarak kayıt olabilirsiniz.")]
        public required string UserType { get; set; }

        public string? StudentNumber { get; set; }

        [Required(ErrorMessage = "Fakülte seçimi gereklidir.")]
        public int FacultyId { get; set; }

        [Required(ErrorMessage = "Bölüm seçimi gereklidir.")]
        public int DepartmentId { get; set; }
    }

    public class RegisterCheckAvailabilityDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }

        public string? StudentNumber { get; set; }

        [RegularExpression("^(Student|Teacher)$", ErrorMessage = "Sadece Öğrenci veya Öğretmen olarak kayıt olabilirsiniz.")]
        public string? UserType { get; set; }

        public int? FacultyId { get; set; }

        public int? DepartmentId { get; set; }
    }

    public class VerifyEmailAndRegisterDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "Doğrulama kodu gereklidir.")]
        [StringLength(6, MinimumLength = 6, ErrorMessage = "Doğrulama kodu 6 haneli olmalıdır.")]
        public required string VerificationCode { get; set; }
    }

    public class TokenRefreshResponseDto
    {
        public required string AccessToken { get; set; }
        public int ExpiresIn { get; set; } = 900;
    }

    public class AuthResponseDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }
        public string? Token { get; set; }
        public UserDto? User { get; set; }

        public bool RequireDeviceChange { get; set; } = false;

        public string? DeviceSecurityLevel { get; set; }
    }

    public class UserDto
    {
        public int Id { get; set; }
        public required string Email { get; set; }
        public required string FirstName { get; set; }
        public required string LastName { get; set; }
        public required string UserType { get; set; }
        public string? StudentNumber { get; set; }
        public bool IsEmailVerified { get; set; }
        public int? FacultyId { get; set; }
        public string? FacultyName { get; set; }
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public DateTime? ProfilePhotoUpdatedAt { get; set; }
    }

    public class ForgotPasswordRequestDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        [EmailAddress(ErrorMessage = "Geçerli bir email adresi giriniz.")]
        public required string Email { get; set; }

        public string? UserType { get; set; }

        public string? StudentNumber { get; set; }
    }

    public class VerifyResetCodeDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "Doğrulama kodu gereklidir.")]
        public required string VerificationCode { get; set; }
    }

    public class SetNewPasswordDto
    {
        [Required(ErrorMessage = "Email gereklidir.")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "Doğrulama kodu gereklidir.")]
        public required string VerificationCode { get; set; }

        [Required(ErrorMessage = "Yeni şifre gereklidir.")]
        [StringLength(100, MinimumLength = 6)]
        public required string NewPassword { get; set; }
    }

    public class SendCodeResponseDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }
        public string? Email { get; set; }
        public DateTime? ExpiryTime { get; set; }
    }

    public class ForgotPasswordDto
    {
        public required string Email { get; set; }
        public required string UserType { get; set; }
        public string? StudentNumber { get; set; }
    }

    public class ResetPasswordDto
    {
        public required string NewPassword { get; set; }
        public required string ConfirmPassword { get; set; }
    }

    public class ForgotPasswordResponseDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }
        public string? Token { get; set; }
    }

    public class ChangePasswordDto
    {
        [Required(ErrorMessage = "Mevcut şifre gereklidir.")]
        public required string CurrentPassword { get; set; }

        [Required(ErrorMessage = "Yeni şifre gereklidir.")]
        [MinLength(8, ErrorMessage = "Şifre en az 8 karakter olmalıdır.")]
        public required string NewPassword { get; set; }

        [Required(ErrorMessage = "Şifre tekrarı gereklidir.")]
        [Compare(nameof(NewPassword), ErrorMessage = "Şifreler eşleşmiyor.")]
        public required string ConfirmNewPassword { get; set; }
    }
}
