using Fido2NetLib;
using Fido2NetLib.Objects;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Formats.Cbor;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.DTOs;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// WebAuthn/FIDO2 servis implementasyonu
    /// Tüm challenge ve credential verileri veritabanında saklanır (in-memory DEĞİL)
    /// </summary>
    public class WebAuthnService : IWebAuthnService
    {
        private readonly IFido2 _fido2;
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly IDeviceService _deviceService;
        private readonly ILogger<WebAuthnService> _logger;

        // Challenge süresi (5 dakika)
        private const int CHALLENGE_EXPIRY_MINUTES = 5;

        public WebAuthnService(
            IFido2 fido2,
            ApplicationDbContext context,
            IConfiguration configuration,
            IDeviceService deviceService,
            ILogger<WebAuthnService> logger)
        {
            _fido2 = fido2;
            _context = context;
            _configuration = configuration;
            _deviceService = deviceService;
            _logger = logger;
        }

        #region Registration

        /// <summary>
        /// Registration options oluşturur
        /// </summary>
        public async Task<WebAuthnOptionsResponseDto> GetRegistrationOptionsAsync(
            int userId, string? deviceName, string? ipAddress, string? userAgent)
        {
            try
            {
                var user = await _context.Users.FindAsync(userId);
                if (user == null)
                {
                    return new WebAuthnOptionsResponseDto
                    {
                        Success = false,
                        Message = "Kullanıcı bulunamadı."
                    };
                }

                // Sadece öğrenciler için WebAuthn desteklenir
                if (user.UserType != UserRoles.Student)
                {
                    return new WebAuthnOptionsResponseDto
                    {
                        Success = false,
                        Message = "WebAuthn kaydı sadece öğrenciler için kullanılabilir."
                    };
                }

                // TÜM aktif credential'ları al — aynı cihazdan farklı öğrenci kaydını engeller
                // Authenticator, excludeCredentials'taki herhangi bir credential'ı barındırıyorsa
                // InvalidStateError fırlatır → cihaz zaten başka öğrenciye kayıtlıysa kayıt reddedilir
                var existingCredentials = await _context.WebAuthnCredentials
                    .Where(c => c.IsActive)
                    .Select(c => new PublicKeyCredentialDescriptor(c.CredentialId))
                    .ToListAsync();

                // Fido2 user bilgisi oluştur
                var fido2User = new Fido2User
                {
                    Id = Encoding.UTF8.GetBytes(userId.ToString()),
                    Name = user.Email,
                    DisplayName = $"{user.FirstName} {user.LastName}"
                };

                // Registration options oluştur — sertleştirilmiş ayarlar
                var authenticatorSelection = new AuthenticatorSelection
                {
                    AuthenticatorAttachment = AuthenticatorAttachment.Platform, // Sadece platform authenticator (Windows Hello, Touch ID, Face ID)
                    UserVerification = UserVerificationRequirement.Required,    // Biyometrik doğrulama zorunlu
                    ResidentKey = ResidentKeyRequirement.Required               // Discoverable credential zorunlu
                };

                var options = _fido2.RequestNewCredential(new RequestNewCredentialParams
                {
                    User = fido2User,
                    ExcludeCredentials = existingCredentials,
                    AuthenticatorSelection = authenticatorSelection,
                    AttestationPreference = AttestationConveyancePreference.Direct // Attestation iste
                });

                // Challenge'ı veritabanında sakla
                var challenge = new WebAuthnChallenge
                {
                    UserId = userId,
                    ChallengeType = "registration",
                    ChallengeJson = options.ToJson(),
                    CreatedAt = DateTime.UtcNow,
                    ExpiresAt = DateTime.UtcNow.AddMinutes(CHALLENGE_EXPIRY_MINUTES),
                    IsUsed = false
                };

                _context.WebAuthnChallenges.Add(challenge);
                await _context.SaveChangesAsync();

                _logger.LogInformation(
                    "WebAuthn registration options created for user {UserId} from {IpAddress}",
                    userId, ipAddress);

                return new WebAuthnOptionsResponseDto
                {
                    Success = true,
                    OptionsJson = options.ToJson()
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating WebAuthn registration options for user {UserId}", userId);
                return new WebAuthnOptionsResponseDto
                {
                    Success = false,
                    Message = "WebAuthn kayıt seçenekleri oluşturulamadı."
                };
            }
        }

        /// <summary>
        /// Registration tamamlar - attestation doğrular ve credential kaydeder
        /// </summary>
        public async Task<WebAuthnResultDto> CompleteRegistrationAsync(
            int userId, string attestationResponseJson, string? deviceName, string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null)
        {
            try
            {
                // Challenge ID'sini al (sıralama ile en son)
                var challengeId = await _context.WebAuthnChallenges
                    .Where(c => c.UserId == userId
                        && c.ChallengeType == "registration"
                        && !c.IsUsed
                        && c.ExpiresAt > DateTime.UtcNow)
                    .OrderByDescending(c => c.CreatedAt)
                    .Select(c => c.Id)
                    .FirstOrDefaultAsync();

                if (challengeId == 0)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Kayıt oturumu bulunamadı veya süresi dolmuş. Lütfen tekrar deneyin."
                    };
                }

                // Atomik işaret: race condition engelleme — sadece IsUsed=false iken güncellenir
                var markedCount = await _context.WebAuthnChallenges
                    .Where(c => c.Id == challengeId && !c.IsUsed)
                    .ExecuteUpdateAsync(s => s.SetProperty(c => c.IsUsed, true));

                if (markedCount == 0)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Bu kayıt oturumu zaten kullanılmış. Lütfen tekrar deneyin."
                    };
                }

                var storedChallenge = await _context.WebAuthnChallenges.FindAsync(challengeId);
                if (storedChallenge == null)
                {
                    return new WebAuthnResultDto { Success = false, Message = "Kayıt oturumu bulunamadı." };
                }

                // Sadece öğrenciler için WebAuthn desteklenir
                var registerUser = await _context.Users.FindAsync(userId);
                if (registerUser == null || registerUser.UserType != UserRoles.Student)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "WebAuthn kaydı sadece öğrenciler için kullanılabilir."
                    };
                }

                // Original options'ı deserialize et
                var originalOptions = CredentialCreateOptions.FromJson(storedChallenge.ChallengeJson);

                // Attestation response'u parse et
                var attestationResponse = JsonSerializer.Deserialize<AuthenticatorAttestationRawResponse>(attestationResponseJson);
                if (attestationResponse == null)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Geçersiz attestation yanıtı."
                    };
                }

                // Credential zaten var mı kontrol et
                IsCredentialIdUniqueToUserAsyncDelegate isCredentialUnique = async (args, cancellationToken) =>
                {
                    var credId = args.CredentialId;
                    var exists = await _context.WebAuthnCredentials
                        .AnyAsync(c => c.IsActive && c.CredentialId.SequenceEqual(credId), cancellationToken);
                    return !exists;
                };

                // Fido2 attestation doğrulama
                var credential = await _fido2.MakeNewCredentialAsync(new MakeNewCredentialParams
                {
                    AttestationResponse = attestationResponse,
                    OriginalOptions = originalOptions,
                    IsCredentialIdUniqueToUserCallback = isCredentialUnique
                });

                if (credential == null)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "WebAuthn credential doğrulanamadı."
                    };
                }

                // BE/BS flag kontrolü — senkronize passkey'leri reddet
                bool backupEligible = false;
                bool backupState = false;

                // Attestation object CBOR decode → authData alanından flags okunur
                // AuthenticatorData format: rpIdHash(32) + flags(1) + signCount(4) + ...
                // Flags byte: bit3=BE (0x08), bit4=BS (0x10)
                try
                {
                    var cborReader = new CborReader(attestationResponse.Response.AttestationObject);
                    var mapLength = cborReader.ReadStartMap();
                    byte[]? authDataBytes = null;

                    while (cborReader.PeekState() != CborReaderState.EndMap)
                    {
                        var key = cborReader.ReadTextString();
                        if (key == "authData")
                        {
                            authDataBytes = cborReader.ReadByteString();
                        }
                        else
                        {
                            cborReader.SkipValue();
                        }
                    }

                    if (authDataBytes != null && authDataBytes.Length >= 33)
                    {
                        var flags = authDataBytes[32];
                        backupEligible = (flags & 0x08) != 0; // BE flag (bit 3)
                        backupState = (flags & 0x10) != 0;    // BS flag (bit 4)
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "BE/BS flag okunamadı, default (false) kullanılıyor");
                }

                var rejectSynced = _configuration.GetValue<bool>("Fido2:RejectSyncedPasskeys", true);
                if (rejectSynced && backupEligible)
                {
                    _logger.LogWarning(
                        "Synced passkey reddedildi. UserId: {UserId}, BE: {BE}, BS: {BS}",
                        userId, backupEligible, backupState);

                    await _deviceService.LogAuditAsync(
                        "WEBAUTHN_SYNCED_REJECTED",
                        userId,
                        "Senkronize passkey (multi-device) reddedildi. Sadece cihaza bağlı credential kabul edilir.",
                        ipAddress,
                        userAgent,
                        "/api/webauthn/register/complete",
                        false);

                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Senkronize kimlik bilgileri (synced passkey) kabul edilmiyor. " +
                                  "Lütfen cihazınızın yerleşik biyometrik doğrulamasını (Windows Hello, Touch ID, Face ID) kullanın."
                    };
                }

                if (backupEligible)
                {
                    _logger.LogInformation(
                        "Synced passkey kabul edildi (RejectSyncedPasskeys=false). UserId: {UserId}, BE: {BE}, BS: {BS}",
                        userId, backupEligible, backupState);
                }

                // DPoP thumbprint ile cihaz kontrolü — farklı öğrenci aynı cihaz engelleme
                if (!string.IsNullOrEmpty(dpopKeyThumbprint))
                {
                    var existingCredentialWithSameDevice = await _context.WebAuthnCredentials
                        .AnyAsync(c => c.IsActive && c.DPoPKeyThumbprint == dpopKeyThumbprint && c.UserId != userId);

                    if (existingCredentialWithSameDevice)
                    {
                        _logger.LogWarning(
                            "DPoP cihaz çakışması: UserId {UserId} başka öğrenciye kayıtlı cihazdan kayıt denemesi. Thumbprint: {Thumbprint}",
                            userId, dpopKeyThumbprint);

                        return new WebAuthnResultDto
                        {
                            Success = false,
                            Message = "Bu cihaz başka bir öğrenciye kayıtlı. Cihaz değişiklik talebi oluşturmanız gerekiyor."
                        };
                    }
                }

                // AaGuid — attestation response'tan çıkar
                var aaGuid = credential.AaGuid;

                // Credential'ı veritabanına kaydet
                var webAuthnCredential = new StudentWebAuthnCredential
                {
                    UserId = userId,
                    CredentialId = credential.Id,
                    PublicKey = credential.PublicKey,
                    SignCount = credential.SignCount,
                    CredentialType = credential.Type.ToString(),
                    AaGuid = aaGuid,
                    DeviceName = deviceName ?? "Biyometrik Cihaz",
                    BackupEligible = backupEligible,
                    BackupState = backupState,
                    IsActive = true,
                    RegisteredAt = DateTime.UtcNow,
                    LastUsedAt = DateTime.UtcNow,
                    RegisteredFromIp = ipAddress,
                    UserAgent = userAgent,
                    DPoPKeyThumbprint = dpopKeyThumbprint
                };

                // Transports varsa JSON olarak sakla
                if (credential.Transports != null)
                {
                    webAuthnCredential.Transports = JsonSerializer.Serialize(
                        credential.Transports.Select(t => t.ToString()).ToArray());
                }

                _context.WebAuthnCredentials.Add(webAuthnCredential);
                await _context.SaveChangesAsync();

                // Audit log
                await _deviceService.LogAuditAsync(
                    "WEBAUTHN_REGISTERED",
                    userId,
                    $"WebAuthn credential kaydedildi. Device: {deviceName}",
                    ipAddress,
                    userAgent,
                    "/api/webauthn/register/complete",
                    true);

                _logger.LogInformation(
                    "WebAuthn credential registered for user {UserId}, CredentialId: {CredId}",
                    userId, Convert.ToBase64String(credential.Id));

                return new WebAuthnResultDto
                {
                    Success = true,
                    Message = "Biyometrik cihaz başarıyla kaydedildi.",
                    Credential = MapToCredentialDto(webAuthnCredential)
                };
            }
            catch (Fido2VerificationException ex)
            {
                _logger.LogWarning(ex, "WebAuthn attestation verification failed for user {UserId}", userId);
                return new WebAuthnResultDto
                {
                    Success = false,
                    Message = "Biyometrik doğrulama başarısız oldu. Lütfen tekrar deneyin."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error completing WebAuthn registration for user {UserId}", userId);
                return new WebAuthnResultDto
                {
                    Success = false,
                    Message = "WebAuthn kaydı tamamlanamadı."
                };
            }
        }

        #endregion

        #region Registration (Login Akışı — Unauthenticated)

        /// <summary>
        /// Login akışı sırasında (henüz JWT yok) registration options oluşturur.
        /// Password doğrulandıktan sonra çağrılır.
        /// Challenge DB'ye kaydedilir (5dk expiry), UserId challenge'a gömülür.
        /// </summary>
        public async Task<WebAuthnOptionsResponseDto> GetRegistrationOptionsForLoginAsync(
            int userId, string email, string? ipAddress, string? userAgent)
        {
            try
            {
                var user = await _context.Users.FindAsync(userId);
                if (user == null)
                {
                    return new WebAuthnOptionsResponseDto
                    {
                        Success = false,
                        Message = "Kullanıcı bulunamadı."
                    };
                }

                if (user.UserType != UserRoles.Student)
                {
                    return new WebAuthnOptionsResponseDto
                    {
                        Success = false,
                        Message = "WebAuthn kaydı sadece öğrenciler için kullanılabilir."
                    };
                }

                // Mevcut aktif credential varsa kayıt yapılamaz (tek cihaz kısıtlaması)
                var hasActiveCredential = await _context.WebAuthnCredentials
                    .AnyAsync(c => c.UserId == userId && c.IsActive);

                if (hasActiveCredential)
                {
                    return new WebAuthnOptionsResponseDto
                    {
                        Success = false,
                        Message = "Zaten kayıtlı bir cihazınız var. Önce mevcut cihazın sıfırlanması gerekir."
                    };
                }

                // Fido2 user bilgisi
                var fido2User = new Fido2User
                {
                    Id = Encoding.UTF8.GetBytes(userId.ToString()),
                    Name = email,
                    DisplayName = $"{user.FirstName} {user.LastName}"
                };

                // Registration options — sertleştirilmiş ayarlar
                var authenticatorSelection = new AuthenticatorSelection
                {
                    AuthenticatorAttachment = AuthenticatorAttachment.Platform,
                    UserVerification = UserVerificationRequirement.Required,
                    ResidentKey = ResidentKeyRequirement.Required
                };

                // TÜM aktif credential'ları al — aynı cihazdan farklı öğrenci kaydını engeller
                var allActiveCredentials = await _context.WebAuthnCredentials
                    .Where(c => c.IsActive)
                    .Select(c => new PublicKeyCredentialDescriptor(c.CredentialId))
                    .ToListAsync();

                var options = _fido2.RequestNewCredential(new RequestNewCredentialParams
                {
                    User = fido2User,
                    ExcludeCredentials = allActiveCredentials,
                    AuthenticatorSelection = authenticatorSelection,
                    AttestationPreference = AttestationConveyancePreference.Direct
                });

                // Challenge'ı veritabanında sakla — UserId şifre doğrulaması kanıtı olarak gömülü
                var challenge = new WebAuthnChallenge
                {
                    UserId = userId,
                    ChallengeType = "registration",
                    ChallengeJson = options.ToJson(),
                    CreatedAt = DateTime.UtcNow,
                    ExpiresAt = DateTime.UtcNow.AddMinutes(CHALLENGE_EXPIRY_MINUTES),
                    IsUsed = false
                };

                _context.WebAuthnChallenges.Add(challenge);
                await _context.SaveChangesAsync();

                _logger.LogInformation(
                    "WebAuthn login-registration options created for user {UserId} from {IpAddress}",
                    userId, ipAddress);

                return new WebAuthnOptionsResponseDto
                {
                    Success = true,
                    OptionsJson = options.ToJson()
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating WebAuthn login-registration options for user {UserId}", userId);
                return new WebAuthnOptionsResponseDto
                {
                    Success = false,
                    Message = "WebAuthn kayıt seçenekleri oluşturulamadı."
                };
            }
        }

        /// <summary>
        /// Login akışı sırasında registration tamamlar.
        /// Challenge'daki UserId'yi kullanır (şifre doğrulaması kanıtı).
        /// Tek credential kısıtlamasını enforce eder.
        /// JWT döndürür.
        /// </summary>
        public async Task<WebAuthnResultDto> CompleteRegistrationFromLoginAsync(
            string email, string attestationResponseJson, string? deviceName,
            string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null)
        {
            try
            {
                // Email'den user bul
                var user = await _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == email.ToLower());

                if (user == null)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Kullanıcı bulunamadı."
                    };
                }

                if (user.UserType != UserRoles.Student)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "WebAuthn kaydı sadece öğrenciler için kullanılabilir."
                    };
                }

                // Mevcut aktif credential varsa → hata (tek cihaz kısıtlaması) — challenge markalamadan önce kontrol
                var hasActiveCredential = await _context.WebAuthnCredentials
                    .AnyAsync(c => c.UserId == user.Id && c.IsActive);

                if (hasActiveCredential)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Zaten kayıtlı bir cihazınız var. Cihaz değişikliği için yöneticinize başvurun."
                    };
                }

                // Challenge ID'sini al (sıralama ile en son)
                var regChallengeId = await _context.WebAuthnChallenges
                    .Where(c => c.UserId == user.Id
                        && c.ChallengeType == "registration"
                        && !c.IsUsed
                        && c.ExpiresAt > DateTime.UtcNow)
                    .OrderByDescending(c => c.CreatedAt)
                    .Select(c => c.Id)
                    .FirstOrDefaultAsync();

                if (regChallengeId == 0)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Kayıt oturumu bulunamadı veya süresi dolmuş. Lütfen tekrar giriş yapın."
                    };
                }

                // Atomik işaret: race condition engelleme
                var regMarkedCount = await _context.WebAuthnChallenges
                    .Where(c => c.Id == regChallengeId && !c.IsUsed)
                    .ExecuteUpdateAsync(s => s.SetProperty(c => c.IsUsed, true));

                if (regMarkedCount == 0)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Bu kayıt oturumu zaten kullanılmış. Lütfen tekrar deneyin."
                    };
                }

                var storedChallenge = await _context.WebAuthnChallenges.FindAsync(regChallengeId);
                if (storedChallenge == null)
                {
                    return new WebAuthnResultDto { Success = false, Message = "Kayıt oturumu bulunamadı." };
                }

                // Original options'ı deserialize et
                var originalOptions = CredentialCreateOptions.FromJson(storedChallenge.ChallengeJson);

                // Attestation response'u parse et
                var attestationResponse = JsonSerializer.Deserialize<AuthenticatorAttestationRawResponse>(attestationResponseJson);
                if (attestationResponse == null)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Geçersiz attestation yanıtı."
                    };
                }

                // Credential uniqueness kontrol
                IsCredentialIdUniqueToUserAsyncDelegate isCredentialUnique = async (args, cancellationToken) =>
                {
                    var credId = args.CredentialId;
                    var exists = await _context.WebAuthnCredentials
                        .AnyAsync(c => c.IsActive && c.CredentialId.SequenceEqual(credId), cancellationToken);
                    return !exists;
                };

                // Fido2 attestation doğrulama
                var credential = await _fido2.MakeNewCredentialAsync(new MakeNewCredentialParams
                {
                    AttestationResponse = attestationResponse,
                    OriginalOptions = originalOptions,
                    IsCredentialIdUniqueToUserCallback = isCredentialUnique
                });

                if (credential == null)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "WebAuthn credential doğrulanamadı."
                    };
                }

                // BE/BS flag kontrolü — senkronize passkey'leri reddet
                bool backupEligible = false;
                bool backupState = false;

                try
                {
                    var cborReader = new CborReader(attestationResponse.Response.AttestationObject);
                    var mapLength = cborReader.ReadStartMap();
                    byte[]? authDataBytes = null;

                    while (cborReader.PeekState() != CborReaderState.EndMap)
                    {
                        var key = cborReader.ReadTextString();
                        if (key == "authData")
                        {
                            authDataBytes = cborReader.ReadByteString();
                        }
                        else
                        {
                            cborReader.SkipValue();
                        }
                    }

                    if (authDataBytes != null && authDataBytes.Length >= 33)
                    {
                        var flags = authDataBytes[32];
                        backupEligible = (flags & 0x08) != 0;
                        backupState = (flags & 0x10) != 0;
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "BE/BS flag okunamadı, default (false) kullanılıyor");
                }

                var rejectSynced = _configuration.GetValue<bool>("Fido2:RejectSyncedPasskeys", true);
                if (rejectSynced && backupEligible)
                {
                    _logger.LogWarning(
                        "Synced passkey reddedildi (login registration). UserId: {UserId}, BE: {BE}, BS: {BS}",
                        user.Id, backupEligible, backupState);

                    await _deviceService.LogAuditAsync(
                        "WEBAUTHN_SYNCED_REJECTED",
                        user.Id,
                        "Senkronize passkey (multi-device) reddedildi. Sadece cihaza bağlı credential kabul edilir.",
                        ipAddress,
                        userAgent,
                        "/api/auth/register-device",
                        false);

                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Senkronize kimlik bilgileri (synced passkey) kabul edilmiyor. " +
                                  "Lütfen cihazınızın yerleşik biyometrik doğrulamasını (Windows Hello, Touch ID, Face ID) kullanın."
                    };
                }

                if (backupEligible)
                {
                    _logger.LogInformation(
                        "Synced passkey kabul edildi (RejectSyncedPasskeys=false, login). UserId: {UserId}, BE: {BE}, BS: {BS}",
                        user.Id, backupEligible, backupState);
                }

                // DPoP thumbprint ile cihaz kontrolü — farklı öğrenci aynı cihaz engelleme
                if (!string.IsNullOrEmpty(dpopKeyThumbprint))
                {
                    var existingCredentialWithSameDevice = await _context.WebAuthnCredentials
                        .AnyAsync(c => c.IsActive && c.DPoPKeyThumbprint == dpopKeyThumbprint && c.UserId != user.Id);

                    if (existingCredentialWithSameDevice)
                    {
                        _logger.LogWarning(
                            "DPoP cihaz çakışması: UserId {UserId} başka öğrenciye kayıtlı cihazdan kayıt denemesi. Thumbprint: {Thumbprint}",
                            user.Id, dpopKeyThumbprint);

                        await _deviceService.LogAuditAsync(
                            "WEBAUTHN_DEVICE_CONFLICT",
                            user.Id,
                            $"Başka öğrenciye kayıtlı cihazdan kayıt denemesi reddedildi. DPoP: {dpopKeyThumbprint[..Math.Min(8, dpopKeyThumbprint.Length)]}...",
                            ipAddress,
                            userAgent,
                            "/api/auth/register-device",
                            false);

                        return new WebAuthnResultDto
                        {
                            Success = false,
                            Message = "Bu cihaz başka bir öğrenciye kayıtlı. Cihaz değişiklik talebi oluşturmanız gerekiyor."
                        };
                    }
                }

                var aaGuid = credential.AaGuid;

                // Credential'ı veritabanına kaydet
                var webAuthnCredential = new StudentWebAuthnCredential
                {
                    UserId = user.Id,
                    CredentialId = credential.Id,
                    PublicKey = credential.PublicKey,
                    SignCount = credential.SignCount,
                    CredentialType = credential.Type.ToString(),
                    AaGuid = aaGuid,
                    DeviceName = deviceName ?? "Biyometrik Cihaz",
                    BackupEligible = backupEligible,
                    BackupState = backupState,
                    IsActive = true,
                    RegisteredAt = DateTime.UtcNow,
                    LastUsedAt = DateTime.UtcNow,
                    RegisteredFromIp = ipAddress,
                    UserAgent = userAgent,
                    DPoPKeyThumbprint = dpopKeyThumbprint
                };

                if (credential.Transports != null)
                {
                    webAuthnCredential.Transports = JsonSerializer.Serialize(
                        credential.Transports.Select(t => t.ToString()).ToArray());
                }

                _context.WebAuthnCredentials.Add(webAuthnCredential);

                // Challenge'ı kullanıldı olarak işaretle (başarılı doğrulama sonrası)
                storedChallenge.IsUsed = true;

                // TokenVersion artır — eski tokenlar geçersiz
                user.TokenVersion++;
                user.LastTokenVersionUpdate = DateTime.UtcNow;
                user.UpdatedDate = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                // JWT oluştur — webAuthnCredentialId claim dahil
                var token = GenerateJwtToken(user, webAuthnCredential.Id, dpopKeyThumbprint);

                // Audit log
                await _deviceService.LogAuditAsync(
                    "WEBAUTHN_REGISTERED",
                    user.Id,
                    $"WebAuthn credential kaydedildi (login akışı). Device: {deviceName}",
                    ipAddress,
                    userAgent,
                    "/api/auth/register-device",
                    true);

                _logger.LogInformation(
                    "WebAuthn credential registered via login for user {UserId}, CredentialId: {CredId}",
                    user.Id, Convert.ToBase64String(credential.Id));

                return new WebAuthnResultDto
                {
                    Success = true,
                    Message = "Cihaz başarıyla kaydedildi.",
                    Token = token,
                    User = MapToUserDto(user),
                    Credential = MapToCredentialDto(webAuthnCredential)
                };
            }
            catch (Fido2VerificationException ex)
            {
                _logger.LogWarning(ex, "WebAuthn attestation verification failed during login registration for {Email}", email);
                return new WebAuthnResultDto
                {
                    Success = false,
                    Message = "Biyometrik doğrulama başarısız oldu. Lütfen tekrar deneyin."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error completing WebAuthn login-registration for {Email}", email);
                return new WebAuthnResultDto
                {
                    Success = false,
                    Message = "Cihaz kaydı tamamlanamadı."
                };
            }
        }

        #endregion

        #region Authentication (Login)

        /// <summary>
        /// Authentication options oluşturur
        /// </summary>
        public async Task<WebAuthnOptionsResponseDto> GetLoginOptionsAsync(
            string email, string? ipAddress, string? userAgent)
        {
            try
            {
                var user = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == email.ToLower());

                if (user == null)
                {
                    // Güvenlik: Kullanıcı bulunamasa bile generic mesaj ver
                    return new WebAuthnOptionsResponseDto
                    {
                        Success = false,
                        Message = "WebAuthn doğrulama başlatılamadı."
                    };
                }

                // Sadece öğrenciler için WebAuthn desteklenir
                if (user.UserType != UserRoles.Student)
                {
                    return new WebAuthnOptionsResponseDto
                    {
                        Success = false,
                        Message = "WebAuthn doğrulama sadece öğrenciler için kullanılabilir."
                    };
                }

                // Kullanıcının aktif credential'larını al
                var existingCredentials = await _context.WebAuthnCredentials
                    .Where(c => c.UserId == user.Id && c.IsActive)
                    .ToListAsync();

                if (!existingCredentials.Any())
                {
                    return new WebAuthnOptionsResponseDto
                    {
                        Success = false,
                        Message = "Bu hesapta kayıtlı biyometrik cihaz bulunamadı."
                    };
                }

                // AllowCredentials listesi oluştur
                var allowedCredentials = existingCredentials
                    .Select(c => new PublicKeyCredentialDescriptor(c.CredentialId))
                    .ToList();

                // Assertion options oluştur — biyometrik doğrulama zorunlu
                var options = _fido2.GetAssertionOptions(new GetAssertionOptionsParams
                {
                    AllowedCredentials = allowedCredentials,
                    UserVerification = UserVerificationRequirement.Required
                });

                // Challenge'ı veritabanında sakla
                var challenge = new WebAuthnChallenge
                {
                    UserId = user.Id,
                    ChallengeType = "authentication",
                    ChallengeJson = options.ToJson(),
                    CreatedAt = DateTime.UtcNow,
                    ExpiresAt = DateTime.UtcNow.AddMinutes(CHALLENGE_EXPIRY_MINUTES),
                    IsUsed = false
                };

                _context.WebAuthnChallenges.Add(challenge);
                await _context.SaveChangesAsync();

                _logger.LogInformation(
                    "WebAuthn login options created for user {Email} from {IpAddress}",
                    email, ipAddress);

                return new WebAuthnOptionsResponseDto
                {
                    Success = true,
                    OptionsJson = options.ToJson()
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating WebAuthn login options for {Email}", email);
                return new WebAuthnOptionsResponseDto
                {
                    Success = false,
                    Message = "WebAuthn doğrulama seçenekleri oluşturulamadı."
                };
            }
        }

        /// <summary>
        /// Authentication tamamlar - assertion doğrular ve JWT token döndürür
        /// </summary>
        public async Task<WebAuthnResultDto> CompleteLoginAsync(
            string email, string assertionResponseJson, string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null)
        {
            try
            {
                var user = await _context.Users
                    .Include(u => u.Faculty)
                    .Include(u => u.Department)
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == email.ToLower());

                if (user == null)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Kullanıcı bulunamadı."
                    };
                }

                if (!user.IsActive)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Hesabınız aktif değil."
                    };
                }

                // Sadece öğrenciler için WebAuthn login desteklenir
                if (user.UserType != UserRoles.Student)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "WebAuthn doğrulama sadece öğrenciler için kullanılabilir."
                    };
                }

                // Challenge ID'sini al (sıralama ile en son)
                var authChallengeId = await _context.WebAuthnChallenges
                    .Where(c => c.UserId == user.Id
                        && c.ChallengeType == "authentication"
                        && !c.IsUsed
                        && c.ExpiresAt > DateTime.UtcNow)
                    .OrderByDescending(c => c.CreatedAt)
                    .Select(c => c.Id)
                    .FirstOrDefaultAsync();

                if (authChallengeId == 0)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Doğrulama oturumu bulunamadı veya süresi dolmuş. Lütfen tekrar deneyin."
                    };
                }

                // Atomik işaret: race condition engelleme
                var authMarkedCount = await _context.WebAuthnChallenges
                    .Where(c => c.Id == authChallengeId && !c.IsUsed)
                    .ExecuteUpdateAsync(s => s.SetProperty(c => c.IsUsed, true));

                if (authMarkedCount == 0)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Bu doğrulama oturumu zaten kullanılmış. Lütfen tekrar deneyin."
                    };
                }

                var storedChallenge = await _context.WebAuthnChallenges.FindAsync(authChallengeId);
                if (storedChallenge == null)
                {
                    return new WebAuthnResultDto { Success = false, Message = "Doğrulama oturumu bulunamadı." };
                }

                // Original options'ı deserialize et
                var originalOptions = AssertionOptions.FromJson(storedChallenge.ChallengeJson);

                // Assertion response'u parse et
                var assertionResponse = JsonSerializer.Deserialize<AuthenticatorAssertionRawResponse>(assertionResponseJson);
                if (assertionResponse == null)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Geçersiz doğrulama yanıtı."
                    };
                }

                // Credential'ı veritabanından bul (Base64Url string → byte[] dönüşümü)
                var assertionCredentialIdBytes = Base64UrlEncoder.DecodeBytes(assertionResponse.Id);
                var storedCredential = await _context.WebAuthnCredentials
                    .FirstOrDefaultAsync(c => c.IsActive && c.CredentialId.SequenceEqual(assertionCredentialIdBytes));

                if (storedCredential == null)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Kayıtlı credential bulunamadı."
                    };
                }

                // Credential'ın bu kullanıcıya ait olduğunu doğrula
                if (storedCredential.UserId != user.Id)
                {
                    _logger.LogWarning(
                        "WebAuthn credential ownership mismatch. CredentialUser: {CredUser}, RequestUser: {ReqUser}",
                        storedCredential.UserId, user.Id);
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Credential doğrulanamadı."
                    };
                }

                // Fido2 assertion doğrulama
                IsUserHandleOwnerOfCredentialIdAsync isUserHandle = async (args, cancellationToken) =>
                {
                    var credId = args.CredentialId;
                    var cred = await _context.WebAuthnCredentials
                        .FirstOrDefaultAsync(c => c.IsActive && c.CredentialId.SequenceEqual(credId), cancellationToken);
                    if (cred == null) return false;

                    var userIdBytes = Encoding.UTF8.GetBytes(cred.UserId.ToString());
                    return args.UserHandle.SequenceEqual(userIdBytes);
                };

                var assertionResult = await _fido2.MakeAssertionAsync(new MakeAssertionParams
                {
                    AssertionResponse = assertionResponse,
                    OriginalOptions = originalOptions,
                    StoredPublicKey = storedCredential.PublicKey,
                    StoredSignatureCounter = storedCredential.SignCount,
                    IsUserHandleOwnerOfCredentialIdCallback = isUserHandle
                });

                if (assertionResult == null)
                {
                    await _deviceService.LogAuditAsync(
                        "WEBAUTHN_LOGIN_FAILED",
                        user.Id,
                        "Assertion doğrulama başarısız",
                        ipAddress,
                        userAgent,
                        "/api/webauthn/login/complete",
                        false);

                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Biyometrik doğrulama başarısız."
                    };
                }

                // SignCount güncelle (clone detection)
                storedCredential.SignCount = assertionResult.SignCount;
                storedCredential.LastUsedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();

                // JWT token oluştur — webAuthnCredentialId claim ile
                var token = GenerateJwtToken(user, storedCredential.Id, dpopKeyThumbprint);

                // Audit log
                await _deviceService.LogAuditAsync(
                    "WEBAUTHN_LOGIN_SUCCESS",
                    user.Id,
                    "WebAuthn biyometrik doğrulama ile giriş yapıldı",
                    ipAddress,
                    userAgent,
                    "/api/webauthn/login/complete",
                    true);

                _logger.LogInformation(
                    "WebAuthn login successful for user {UserId} from {IpAddress}",
                    user.Id, ipAddress);

                return new WebAuthnResultDto
                {
                    Success = true,
                    Message = "Biyometrik doğrulama başarılı.",
                    Token = token,
                    User = MapToUserDto(user)
                };
            }
            catch (Fido2VerificationException ex)
            {
                _logger.LogWarning(ex, "WebAuthn assertion verification failed for {Email}", email);
                return new WebAuthnResultDto
                {
                    Success = false,
                    Message = "Biyometrik doğrulama başarısız oldu."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error completing WebAuthn login for {Email}", email);
                return new WebAuthnResultDto
                {
                    Success = false,
                    Message = "Giriş sırasında bir hata oluştu."
                };
            }
        }

        #endregion

        #region Credential Management

        /// <summary>
        /// Kullanıcının WebAuthn credential'larını listeler
        /// </summary>
        public async Task<WebAuthnCredentialListDto> GetUserCredentialsAsync(int userId)
        {
            var credentials = await _context.WebAuthnCredentials
                .Where(c => c.UserId == userId && c.IsActive)
                .OrderByDescending(c => c.RegisteredAt)
                .ToListAsync();

            return new WebAuthnCredentialListDto
            {
                Credentials = credentials.Select(MapToCredentialDto).ToList(),
                TotalCount = credentials.Count,
                HasWebAuthn = credentials.Any()
            };
        }

        /// <summary>
        /// Admin tarafından credential reset — aktif credential'ı deaktive eder.
        /// TokenVersion artırılır, eski JWT'ler geçersiz olur.
        /// Öğrenci bir sonraki girişte yeni cihaz kaydeder.
        /// </summary>
        public async Task<bool> ResetCredentialAsync(int userId, int adminUserId, string? reason)
        {
            var activeCredential = await _context.WebAuthnCredentials
                .FirstOrDefaultAsync(c => c.UserId == userId && c.IsActive);

            if (activeCredential == null)
            {
                _logger.LogWarning("Reset credential attempt for user {UserId} but no active credential found", userId);
                return false;
            }

            // Credential'ı deaktive et
            activeCredential.IsActive = false;

            // TokenVersion artır — tüm JWT'ler geçersiz
            var user = await _context.Users.FindAsync(userId);
            if (user != null)
            {
                user.TokenVersion++;
                user.LastTokenVersionUpdate = DateTime.UtcNow;
                user.UpdatedDate = DateTime.UtcNow;
            }

            await _context.SaveChangesAsync();

            // Audit log
            await _deviceService.LogAuditAsync(
                "WEBAUTHN_CREDENTIAL_RESET",
                adminUserId,
                $"Admin credential reset. Öğrenci: {userId}, Sebep: {reason ?? "Belirtilmedi"}",
                null, null,
                $"/api/admin/devices/students/{userId}/reset-credential",
                true);

            _logger.LogInformation(
                "WebAuthn credential reset for user {UserId} by admin {AdminUserId}. Reason: {Reason}",
                userId, adminUserId, reason);

            return true;
        }

        /// <summary>
        /// Credential siler (deactivate)
        /// </summary>
        public async Task<bool> DeleteCredentialAsync(int credentialId, int userId)
        {
            var credential = await _context.WebAuthnCredentials
                .FirstOrDefaultAsync(c => c.Id == credentialId && c.UserId == userId && c.IsActive);

            if (credential == null) return false;

            credential.IsActive = false;
            await _context.SaveChangesAsync();

            await _deviceService.LogAuditAsync(
                "WEBAUTHN_CREDENTIAL_DELETED",
                userId,
                $"WebAuthn credential silindi. Device: {credential.DeviceName}",
                null, null,
                $"/api/webauthn/credentials/{credentialId}",
                true);

            _logger.LogInformation(
                "WebAuthn credential {CredentialId} deleted for user {UserId}",
                credentialId, userId);

            return true;
        }

        /// <summary>
        /// Kullanıcının aktif WebAuthn credential'ı var mı?
        /// </summary>
        public async Task<bool> HasActiveCredentialAsync(int userId)
        {
            return await _context.WebAuthnCredentials
                .AnyAsync(c => c.UserId == userId && c.IsActive);
        }

        #endregion

        #region Cleanup

        /// <summary>
        /// Süresi dolmuş challenge'ları temizler
        /// </summary>
        public async Task<int> CleanupExpiredChallengesAsync()
        {
            var expiredChallenges = await _context.WebAuthnChallenges
                .Where(c => c.ExpiresAt < DateTime.UtcNow || c.IsUsed)
                .ToListAsync();

            if (expiredChallenges.Any())
            {
                _context.WebAuthnChallenges.RemoveRange(expiredChallenges);
                await _context.SaveChangesAsync();
            }

            return expiredChallenges.Count;
        }

        #endregion

        #region Private Helpers

        /// <summary>
        /// JWT token oluşturur (AuthService ile aynı mantık)
        /// webAuthnCredentialId: WebAuthn credential DB ID'si
        /// dpopKeyThumbprint: DPoP public key thumbprint (sender-constrained token için)
        /// </summary>
        private string GenerateJwtToken(User user, int? webAuthnCredentialId, string? dpopKeyThumbprint = null)
        {
            var tokenHandler = new JwtSecurityTokenHandler();
            var key = Encoding.ASCII.GetBytes(_configuration["JwtSettings:Secret"]
                ?? throw new InvalidOperationException("JWT Secret not found"));

            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim(ClaimTypes.Name, $"{user.FirstName} {user.LastName}"),
                new Claim(ClaimTypes.Role, user.UserType),
                new Claim("tokenVersion", user.TokenVersion.ToString())
            };

            if (!string.IsNullOrEmpty(user.StudentNumber))
                claims.Add(new Claim("StudentNumber", user.StudentNumber));

            if (user.DepartmentId.HasValue)
                claims.Add(new Claim("DepartmentId", user.DepartmentId.Value.ToString()));

            if (user.FacultyId.HasValue)
                claims.Add(new Claim("FacultyId", user.FacultyId.Value.ToString()));

            // WebAuthn credential ID claim'i
            if (webAuthnCredentialId.HasValue)
            {
                claims.Add(new Claim("webAuthnCredentialId", webAuthnCredentialId.Value.ToString()));
                claims.Add(new Claim("authMethod", "webauthn"));
            }

            // DPoP sender-constrained token: cnf.jkt claim'i ile key binding
            if (!string.IsNullOrEmpty(dpopKeyThumbprint))
            {
                var cnfValue = JsonSerializer.Serialize(new { jkt = dpopKeyThumbprint });
                claims.Add(new Claim("cnf", cnfValue, ClaimValueTypes.String));
            }

            var expiryMinutes = int.Parse(_configuration["JwtSettings:ExpiryMinutes"] ?? "15");

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(claims),
                Expires = DateTime.UtcNow.AddMinutes(expiryMinutes),
                Issuer = _configuration["JwtSettings:Issuer"],
                Audience = _configuration["JwtSettings:Audience"],
                SigningCredentials = new SigningCredentials(
                    new SymmetricSecurityKey(key),
                    SecurityAlgorithms.HmacSha256Signature)
            };

            var token = tokenHandler.CreateToken(tokenDescriptor);
            return tokenHandler.WriteToken(token);
        }

        /// <summary>
        /// User → UserDto mapping
        /// </summary>
        private static UserDto MapToUserDto(User user)
        {
            return new UserDto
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
            };
        }

        /// <summary>
        /// Credential → DTO mapping
        /// </summary>
        private static WebAuthnCredentialDto MapToCredentialDto(StudentWebAuthnCredential credential)
        {
            return new WebAuthnCredentialDto
            {
                Id = credential.Id,
                CredentialIdBase64 = Convert.ToBase64String(credential.CredentialId),
                DeviceName = credential.DeviceName,
                CredentialType = credential.CredentialType,
                Transports = credential.Transports,
                IsActive = credential.IsActive,
                RegisteredAt = credential.RegisteredAt,
                LastUsedAt = credential.LastUsedAt,
                AaGuid = credential.AaGuid
            };
        }

        #endregion
    }
}
