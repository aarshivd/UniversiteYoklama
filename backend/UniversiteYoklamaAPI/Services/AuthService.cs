using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;
using BCrypt.Net; // Bu using ifadesini ekledim
using System; // Random için eklendi
using System.Threading.Tasks; // Task için eklendi
using Microsoft.Extensions.Configuration; // IConfiguration için eklendi
using Microsoft.Extensions.Logging; // ILogger için eklendi
using System.Collections.Generic; // List için eklendi

namespace UniversiteYoklamaAPI.Services
{
    public class AuthService : IAuthService
    {
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly IEmailService _emailService;
        private readonly ILogger<AuthService> _logger;

        public AuthService(
            ApplicationDbContext context,
            IConfiguration configuration,
            IEmailService emailService,
            ILogger<AuthService> logger)
        {
            _context = context;
            _configuration = configuration;
            _emailService = emailService;
            _logger = logger;
        }

        // GÜNCELLENDİ (Versiyon B'den alındı)
        public async Task<AuthResponseDto> LoginAsync(LoginDto loginDto)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == loginDto.Email.ToLower());

                if (user == null || !BCrypt.Net.BCrypt.Verify(loginDto.Password, user.PasswordHash))
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Email veya şifre hatalı."
                    };
                }

                if (!user.IsEmailVerified)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Email adresiniz henüz doğrulanmamış. Lütfen email doğrulamasını tamamlayın."
                    };
                }

                if (!user.IsActive)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Hesabınız aktif değil. Sistem yöneticisi ile iletişime geçin."
                    };
                }

                var token = GenerateJwtToken(user);

                return new AuthResponseDto
                {
                    Success = true,
                    Token = token,
                    User = new UserDto
                    {
                        Id = user.Id,
                        Email = user.Email,
                        FirstName = user.FirstName,
                        LastName = user.LastName,
                        UserType = user.UserType,
                        StudentNumber = user.StudentNumber,
                        IsEmailVerified = user.IsEmailVerified,
                        FacultyId = user.FacultyId,
                        FacultyName = user.Faculty?.Name,
                        DepartmentId = user.DepartmentId,
                        DepartmentName = user.Department?.Name
                    }
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Login error");
                return new AuthResponseDto
                {
                    Success = false,
                    Message = "Bir hata oluştu. Lütfen tekrar deneyin."
                };
            }
        }

        // GÜNCELLENDİ (Versiyon B'den alındı)
        public async Task<SendCodeResponseDto> SendRegistrationCodeAsync(SendVerificationCodeDto dto)
        {
            try
            {
                // Email domain kontrolü - Sadece @ozal.edu.tr
                if (!dto.Email.ToLower().EndsWith("@ozal.edu.tr"))
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Sadece @ozal.edu.tr uzantılı email adresleri ile kayıt olunabilir."
                    };
                }

                // Email kontrolü
                if (await _context.Users.AnyAsync(u => u.Email.ToLower() == dto.Email.ToLower() && u.IsEmailVerified))
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Bu email adresi zaten kayıtlı ve doğrulanmış."
                    };
                }

                // Öğrenci numarası kontrolü
                if (dto.UserType == "Student" && !string.IsNullOrEmpty(dto.StudentNumber))
                {
                    if (await _context.Users.AnyAsync(u => u.StudentNumber == dto.StudentNumber && u.IsEmailVerified))
                    {
                        return new SendCodeResponseDto
                        {
                            Success = false,
                            Message = "Bu öğrenci numarası zaten kullanımda."
                        };
                    }
                }


                // Fakülte ve Bölüm kontrolü (Versiyon B'den)
                var department = await _context.Departments
                    .Include(d => d.Faculty)
                    .FirstOrDefaultAsync(d => d.Id == dto.DepartmentId && d.FacultyId == dto.FacultyId);

                if (department == null)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Geçersiz fakülte veya bölüm seçimi."
                    };
                }

                // Doğrulama kodu oluştur
                var verificationCode = GenerateVerificationCode();
                var expiryTime = DateTime.Now.AddMinutes(3);

                // Mevcut kayıtsız kullanıcıyı bul veya yeni oluştur
                var unverifiedUser = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower() && !u.IsEmailVerified);

                if (unverifiedUser != null)
                {
                    // Mevcut kullanıcıyı güncelle
                    unverifiedUser.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);
                    unverifiedUser.FirstName = dto.FirstName;
                    unverifiedUser.LastName = dto.LastName;
                    unverifiedUser.UserType = dto.UserType;
                    unverifiedUser.StudentNumber = dto.StudentNumber;
                    unverifiedUser.FacultyId = dto.FacultyId;
                    unverifiedUser.DepartmentId = dto.DepartmentId;
                    unverifiedUser.EmailVerificationCode = verificationCode;
                    unverifiedUser.EmailVerificationCodeExpiry = expiryTime;
                    unverifiedUser.UpdatedDate = DateTime.Now;
                }
                else
                {
                    // Yeni kullanıcı oluştur
                    var newUser = new User
                    {
                        Email = dto.Email,
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
                        FirstName = dto.FirstName,
                        LastName = dto.LastName,
                        UserType = dto.UserType,
                        StudentNumber = dto.StudentNumber,
                        FacultyId = dto.FacultyId,
                        DepartmentId = dto.DepartmentId,
                        EmailVerificationCode = verificationCode,
                        EmailVerificationCodeExpiry = expiryTime,
                        IsEmailVerified = false,
                        IsActive = true,
                        CreatedDate = DateTime.Now,
                        UpdatedDate = DateTime.Now
                    };

                    _context.Users.Add(newUser);
                }

                await _context.SaveChangesAsync();

                // Email gönder
                var emailSent = await _emailService.SendVerificationCodeAsync(dto.Email, verificationCode);

                if (!emailSent)
                {
                    _logger.LogWarning($"Verification email could not be sent to {dto.Email}. User data saved with code: {verificationCode}");
                    // İlk versiyondaki daha detaylı hata mesajı eklendi
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Doğrulama kodu e-postası gönderilemedi. Lütfen sistem yöneticisiyle iletişime geçin veya SMTP ayarlarını kontrol edin."
                    };
                }

                return new SendCodeResponseDto
                {
                    Success = true,
                    Message = "Doğrulama kodu email adresinize gönderildi. Lütfen 3 dakika içinde kodu giriniz.",
                    Email = dto.Email,
                    ExpiryTime = expiryTime // ExpiryTime eklendi (İlk versiyondan)
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SendRegistrationCode error");
                return new SendCodeResponseDto
                {
                    Success = false,
                    Message = "Bir hata oluştu. Lütfen tekrar deneyin."
                };
            }
        }

        // GÜNCELLENDİ (Versiyon B'den alındı)
        public async Task<AuthResponseDto> VerifyEmailAndRegisterAsync(VerifyEmailAndRegisterDto dto)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower());

                if (user == null)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Kullanıcı bulunamadı."
                    };
                }

                if (user.IsEmailVerified)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Bu email adresi zaten doğrulanmış."
                    };
                }

                if (user.EmailVerificationCode != dto.VerificationCode)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Geçersiz doğrulama kodu."
                    };
                }

                if (user.EmailVerificationCodeExpiry < DateTime.Now)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Doğrulama kodunun süresi dolmuş."
                    };
                }

                // Email'i doğrula
                user.IsEmailVerified = true;
                user.EmailVerificationCode = null;
                user.EmailVerificationCodeExpiry = null;
                user.UpdatedDate = DateTime.Now;

                await _context.SaveChangesAsync();

                // Token oluştur ve kullanıcıyı döndür
                var token = GenerateJwtToken(user);

                return new AuthResponseDto
                {
                    Success = true,
                    Message = "Kayıt başarıyla tamamlandı.",
                    Token = token,
                    User = new UserDto
                    {
                        Id = user.Id,
                        Email = user.Email,
                        FirstName = user.FirstName,
                        LastName = user.LastName,
                        UserType = user.UserType,
                        StudentNumber = user.StudentNumber,
                        IsEmailVerified = user.IsEmailVerified, // Eklendi
                        FacultyId = user.FacultyId,
                        FacultyName = user.Faculty?.Name,
                        DepartmentId = user.DepartmentId,
                        DepartmentName = user.Department?.Name
                    }
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "VerifyEmailAndRegisterAsync error");
                return new AuthResponseDto
                {
                    Success = false,
                    Message = "Doğrulama işleminde hata oluştu."
                };
            }
        }

        // KORUNDU (Versiyon A'dan)
        public async Task<SendCodeResponseDto> SendPasswordResetCodeAsync(ForgotPasswordRequestDto dto)
        {
            try
            {
                var user = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower() &&
                                            u.IsActive && u.IsEmailVerified);

                if (user == null)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Bu email adresi ile kayıtlı kullanıcı bulunamadı."
                    };
                }

                // Şifre sıfırlama kodu oluştur
                var resetCode = GenerateVerificationCode();
                var expiryTime = DateTime.Now.AddMinutes(3);

                user.PasswordResetToken = resetCode;
                user.PasswordResetTokenExpiry = expiryTime;
                user.UpdatedDate = DateTime.Now;

                await _context.SaveChangesAsync();

                // Email gönder
                var emailSent = await _emailService.SendPasswordResetCodeAsync(dto.Email, resetCode);

                if (!emailSent)
                {
                    _logger.LogWarning($"Password reset email could not be sent to {dto.Email}");
                }

                return new SendCodeResponseDto
                {
                    Success = true,
                    Message = "Şifre sıfırlama kodu email adresinize gönderildi.",
                    Email = dto.Email,
                    ExpiryTime = expiryTime
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in SendPasswordResetCodeAsync");
                return new SendCodeResponseDto
                {
                    Success = false,
                    Message = "Şifre sıfırlama kodu gönderilirken hata oluştu."
                };
            }
        }

        // KORUNDU (Versiyon A'dan)
        public async Task<SendCodeResponseDto> VerifyResetCodeAsync(VerifyResetCodeDto dto)
        {
            try
            {
                var user = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower() &&
                                            u.IsActive && u.IsEmailVerified);

                if (user == null)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Kullanıcı bulunamadı."
                    };
                }

                // Kod kontrolü
                if (user.PasswordResetToken != dto.VerificationCode)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Sıfırlama kodu hatalı."
                    };
                }

                // Süre kontrolü
                if (user.PasswordResetTokenExpiry < DateTime.Now)
                {
                    return new SendCodeResponseDto
                    {
                        Success = false,
                        Message = "Sıfırlama kodunun süresi dolmuş."
                    };
                }

                return new SendCodeResponseDto
                {
                    Success = true,
                    Message = "Kod doğrulandı. Yeni şifrenizi belirleyebilirsiniz.",
                    Email = dto.Email
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in VerifyResetCodeAsync");
                return new SendCodeResponseDto
                {
                    Success = false,
                    Message = "Kod doğrulama işleminde hata oluştu."
                };
            }
        }

        // GÜNCELLENDİ (Versiyon A'dan alındı ancak Versiyon B'ye uyarlandı)
        public async Task<AuthResponseDto> SetNewPasswordAsync(SetNewPasswordDto dto)
        {
            try
            {
                // UserDto'da Fakülte/Bölüm göndermek için Include eklendi
                var user = await _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower() &&
                                            u.IsActive && u.IsEmailVerified);

                if (user == null)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Kullanıcı bulunamadı."
                    };
                }

                // Kod kontrolü
                if (user.PasswordResetToken != dto.VerificationCode)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Sıfırlama kodu hatalı."
                    };
                }

                // Süre kontrolü
                if (user.PasswordResetTokenExpiry < DateTime.Now)
                {
                    return new AuthResponseDto
                    {
                        Success = false,
                        Message = "Sıfırlama kodunun süresi dolmuş."
                    };
                }

                // Yeni şifreyi kaydet
                user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
                user.PasswordResetToken = null;
                user.PasswordResetTokenExpiry = null;
                user.UpdatedDate = DateTime.Now;

                await _context.SaveChangesAsync();

                // Yeni (Versiyon B) token oluşturma metodu çağrıldı
                var token = GenerateJwtToken(user);

                return new AuthResponseDto
                {
                    Success = true,
                    Token = token,
                    User = new UserDto
                    {
                        Id = user.Id,
                        Email = user.Email,
                        FirstName = user.FirstName,
                        LastName = user.LastName,
                        UserType = user.UserType,
                        StudentNumber = user.StudentNumber,
                        IsEmailVerified = user.IsEmailVerified,
                        FacultyId = user.FacultyId, // Eklendi
                        FacultyName = user.Faculty?.Name, // Eklendi
                        DepartmentId = user.DepartmentId, // Eklendi
                        DepartmentName = user.Department?.Name // Eklendi
                    },
                    Message = "Şifreniz başarıyla güncellendi."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in SetNewPasswordAsync");
                return new AuthResponseDto
                {
                    Success = false,
                    Message = "Şifre güncelleme işleminde hata oluştu."
                };
            }
        }

        // Eski metodlar (Versiyon A'dan alındı)
        public Task<AuthResponseDto> RegisterAsync(RegisterDto registerDto)
        {
            return Task.FromResult(new AuthResponseDto
            {
                Success = false,
                Message = "Lütfen email doğrulamalı kayıt sistemini kullanınız."
            });
        }

        public Task<ForgotPasswordResponseDto> ForgotPasswordAsync(ForgotPasswordDto forgotPasswordDto)
        {
            return Task.FromResult(new ForgotPasswordResponseDto
            {
                Success = false,
                Message = "Lütfen yeni şifre sıfırlama sistemini kullanınız."
            });
        }

        public Task<AuthResponseDto> ResetPasswordAsync(ResetPasswordDto resetPasswordDto)
        {
            return Task.FromResult(new AuthResponseDto
            {
                Success = false,
                Message = "Lütfen yeni şifre sıfırlama sistemini kullanınız."
            });
        }

        // GÜNCELLENDİ (Versiyon B'den alındı)
        private string GenerateJwtToken(User user)
        {
            var tokenHandler = new JwtSecurityTokenHandler();
            // AppSettings'ten okuma şekli Versiyon B'ye göre güncellendi
            var key = Encoding.ASCII.GetBytes(_configuration["JwtSettings:Secret"] ?? throw new InvalidOperationException("JWT Secret not found"));

            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim(ClaimTypes.Name, $"{user.FirstName} {user.LastName}"),
                new Claim(ClaimTypes.Role, user.UserType),
            };

            if (!string.IsNullOrEmpty(user.StudentNumber))
            {
                claims.Add(new Claim("StudentNumber", user.StudentNumber));
            }
            

            if (user.DepartmentId.HasValue)
            {
                claims.Add(new Claim("DepartmentId", user.DepartmentId.Value.ToString()));
            }

            if (user.FacultyId.HasValue)
            {
                claims.Add(new Claim("FacultyId", user.FacultyId.Value.ToString()));
            }

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(claims),
                // Token süresi Versiyon B'deki gibi 7 güne çıkarıldı
                Expires = DateTime.UtcNow.AddDays(7),
                SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature),
                Issuer = _configuration["JwtSettings:Issuer"],
                Audience = _configuration["JwtSettings:Audience"]
            };

            var token = tokenHandler.CreateToken(tokenDescriptor);
            return tokenHandler.WriteToken(token);
        }
        
        // KORUNDU (İki versiyonda da aynı)
        private string GenerateVerificationCode()
        {
            // 6 haneli rastgele sayı üret
            var random = new Random();
            return random.Next(100000, 999999).ToString();
        }
    }
}
