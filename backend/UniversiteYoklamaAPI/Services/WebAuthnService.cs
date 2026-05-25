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
    public class WebAuthnService : IWebAuthnService
    {
        private readonly IFido2 _fido2;
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly IDeviceService _deviceService;
        private readonly ILogger<WebAuthnService> _logger;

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

        public async Task<WebAuthnOptionsResponseDto> GetRegistrationOptionsAsync(
            int userId, string? deviceName, string? ipAddress, string? userAgent, DevicePlatform platform = DevicePlatform.Web)
        {
            try
            {
                var user = await _context.Users.FindAsync(userId);
                if (user == null)
                {
                    return new WebAuthnOptionsResponseDto
                    {
                        Success = false,
                        Message = "KullanÄ±cÄ± bulunamadÄ±."
                    };
                }

                if (user.UserType != UserRoles.Student)
                {
                    return new WebAuthnOptionsResponseDto
                    {
                        Success = false,
                        Message = "WebAuthn kaydÄ± sadece Ã¶ÄŸrenciler iÃ§in kullanÄ±labilir."
                    };
                }

                var existingCredentials = await _context.WebAuthnCredentials
                    .Where(c => c.IsActive && c.UserId == userId && c.Platform == platform)
                    .Select(c => new PublicKeyCredentialDescriptor(c.CredentialId))
                    .ToListAsync();

                var fido2User = new Fido2User
                {
                    Id = Encoding.UTF8.GetBytes(userId.ToString()),
                    Name = user.Email,
                    DisplayName = $"{user.FirstName} {user.LastName}"
                };

                var authenticatorSelection = new AuthenticatorSelection
                {
                    AuthenticatorAttachment = AuthenticatorAttachment.Platform,
                    UserVerification = UserVerificationRequirement.Required,
                    ResidentKey = ResidentKeyRequirement.Required
                };

                var options = _fido2.RequestNewCredential(new RequestNewCredentialParams
                {
                    User = fido2User,
                    ExcludeCredentials = existingCredentials,
                    AuthenticatorSelection = authenticatorSelection,
                    AttestationPreference = AttestationConveyancePreference.Direct
                });

                var challenge = new WebAuthnChallenge
                {
                    UserId = userId,
                    ChallengeType = "registration",
                    ChallengeJson = options.ToJson(),
                    CreatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    ExpiresAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddMinutes(CHALLENGE_EXPIRY_MINUTES),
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
                    Message = "WebAuthn kayÄ±t seÃ§enekleri oluÅŸturulamadÄ±."
                };
            }
        }

        public async Task<WebAuthnResultDto> CompleteRegistrationAsync(
            int userId, string attestationResponseJson, string? deviceName, string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null, DevicePlatform platform = DevicePlatform.Web, WebAuthnDeviceMetadata? metadata = null)
        {
            try
            {
                var challengeId = await _context.WebAuthnChallenges
                    .Where(c => c.UserId == userId
                        && c.ChallengeType == "registration"
                        && !c.IsUsed
                        && c.ExpiresAt > UniversiteYoklamaAPI.Helpers.TimeHelper.Now)
                    .OrderByDescending(c => c.CreatedAt)
                    .Select(c => c.Id)
                    .FirstOrDefaultAsync();

                if (challengeId == 0)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "KayÄ±t oturumu bulunamadÄ± veya sÃ¼resi dolmuÅŸ. LÃ¼tfen tekrar deneyin."
                    };
                }

                var markedCount = await _context.WebAuthnChallenges
                    .Where(c => c.Id == challengeId && !c.IsUsed)
                    .ExecuteUpdateAsync(s => s.SetProperty(c => c.IsUsed, true));

                if (markedCount == 0)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Bu kayÄ±t oturumu zaten kullanÄ±lmÄ±ÅŸ. LÃ¼tfen tekrar deneyin."
                    };
                }

                var storedChallenge = await _context.WebAuthnChallenges.FindAsync(challengeId);
                if (storedChallenge == null)
                {
                    return new WebAuthnResultDto { Success = false, Message = "KayÄ±t oturumu bulunamadÄ±." };
                }

                var registerUser = await _context.Users.FindAsync(userId);
                if (registerUser == null || registerUser.UserType != UserRoles.Student)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "WebAuthn kaydÄ± sadece Ã¶ÄŸrenciler iÃ§in kullanÄ±labilir."
                    };
                }

                var originalOptions = CredentialCreateOptions.FromJson(storedChallenge.ChallengeJson);

                var attestationResponse = JsonSerializer.Deserialize<AuthenticatorAttestationRawResponse>(attestationResponseJson);
                if (attestationResponse == null)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "GeÃ§ersiz attestation yanÄ±tÄ±."
                    };
                }

                IsCredentialIdUniqueToUserAsyncDelegate isCredentialUnique = async (args, cancellationToken) =>
                {
                    var credId = args.CredentialId;
                    var exists = await _context.WebAuthnCredentials
                        .AnyAsync(c => c.IsActive && c.CredentialId.SequenceEqual(credId), cancellationToken);
                    return !exists;
                };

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
                        Message = "WebAuthn credential doÄŸrulanamadÄ±."
                    };
                }

                bool backupEligible = false;
                bool backupState = false;
                string? attestationFormat = null;

                try
                {
                    (backupEligible, backupState, attestationFormat) =
                        ParseAttestationCbor(attestationResponse.Response.AttestationObject);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Attestation CBOR okunamadÄ± (BE/BS/fmt), default deÄŸerler kullanÄ±lÄ±yor");
                }

                var rejectSynced = _configuration.GetValue<bool>("Fido2:RejectSyncedPasskeys", false);
                if (rejectSynced && backupEligible)
                {
                    _logger.LogWarning(
                        "Synced passkey reddedildi (RejectSyncedPasskeys=true). UserId: {UserId}, Platform: {Platform}, BE: {BE}, BS: {BS}",
                        userId, platform, backupEligible, backupState);

                    await _deviceService.LogAuditAsync(
                        "WEBAUTHN_SYNCED_REJECTED",
                        userId,
                        "Senkronize passkey reddedildi (RejectSyncedPasskeys aktif).",
                        ipAddress,
                        userAgent,
                        "/api/webauthn/register/complete",
                        false);

                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Senkronize kimlik bilgileri (synced passkey) bu sistem konfigÃ¼rasyonunda kabul edilmiyor."
                    };
                }

                _logger.LogInformation(
                    "WebAuthn passkey kabul edildi. UserId: {UserId}, Platform: {Platform}, BE: {BE}, BS: {BS}",
                    userId, platform, backupEligible, backupState);

                if (!string.IsNullOrEmpty(dpopKeyThumbprint))
                {
                    var existingCredentialWithSameDevice = await _context.WebAuthnCredentials
                        .AnyAsync(c => c.IsActive && c.DPoPKeyThumbprint == dpopKeyThumbprint && c.UserId != userId);

                    if (existingCredentialWithSameDevice)
                    {
                        _logger.LogWarning(
                            "DPoP cihaz Ã§akÄ±ÅŸmasÄ±: UserId {UserId} baÅŸka Ã¶ÄŸrenciye kayÄ±tlÄ± cihazdan kayÄ±t denemesi. Thumbprint: {Thumbprint}",
                            userId, dpopKeyThumbprint);

                        return new WebAuthnResultDto
                        {
                            Success = false,
                            Message = "Bu cihaz baÅŸka bir Ã¶ÄŸrenciye kayÄ±tlÄ±. Cihaz deÄŸiÅŸiklik talebi oluÅŸturmanÄ±z gerekiyor."
                        };
                    }
                }

                var aaGuid = credential.AaGuid;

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
                    RegisteredAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    LastUsedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    RegisteredFromIp = ipAddress,
                    UserAgent = userAgent,
                    DPoPKeyThumbprint = dpopKeyThumbprint,
                    Platform = platform,
                    DeviceModel = metadata?.DeviceModel,
                    OsVersion = metadata?.OsVersion,
                    Brand = metadata?.Brand,
                    IsHardwareBacked = metadata?.IsHardwareBacked,
                    SecurityLevel = metadata?.SecurityLevel,
                    AttestationFormat = attestationFormat
                };

                if (credential.Transports != null)
                {
                    webAuthnCredential.Transports = JsonSerializer.Serialize(
                        credential.Transports.Select(t => t.ToString()).ToArray());
                }

                _context.WebAuthnCredentials.Add(webAuthnCredential);
                await _context.SaveChangesAsync();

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
                    Message = "Biyometrik cihaz baÅŸarÄ±yla kaydedildi.",
                    Credential = MapToCredentialDto(webAuthnCredential)
                };
            }
            catch (Fido2VerificationException ex)
            {
                _logger.LogWarning(ex, "WebAuthn attestation verification failed for user {UserId}", userId);
                return new WebAuthnResultDto
                {
                    Success = false,
                    Message = "Biyometrik doÄŸrulama baÅŸarÄ±sÄ±z oldu. LÃ¼tfen tekrar deneyin."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error completing WebAuthn registration for user {UserId}", userId);
                return new WebAuthnResultDto
                {
                    Success = false,
                    Message = "WebAuthn kaydÄ± tamamlanamadÄ±."
                };
            }
        }

        #endregion

        #region Registration (Login AkÄ±ÅŸÄ± â€” Unauthenticated)

        public async Task<WebAuthnOptionsResponseDto> GetRegistrationOptionsForLoginAsync(
            int userId, string email, string? ipAddress, string? userAgent, DevicePlatform platform = DevicePlatform.Web)
        {
            try
            {
                var user = await _context.Users.FindAsync(userId);
                if (user == null)
                {
                    return new WebAuthnOptionsResponseDto
                    {
                        Success = false,
                        Message = "KullanÄ±cÄ± bulunamadÄ±."
                    };
                }

                if (user.UserType != UserRoles.Student)
                {
                    return new WebAuthnOptionsResponseDto
                    {
                        Success = false,
                        Message = "WebAuthn kaydÄ± sadece Ã¶ÄŸrenciler iÃ§in kullanÄ±labilir."
                    };
                }

                var fido2User = new Fido2User
                {
                    Id = Encoding.UTF8.GetBytes(userId.ToString()),
                    Name = email,
                    DisplayName = $"{user.FirstName} {user.LastName}"
                };

                var authenticatorSelection = new AuthenticatorSelection
                {
                    AuthenticatorAttachment = AuthenticatorAttachment.Platform,
                    UserVerification = UserVerificationRequirement.Required,
                    ResidentKey = ResidentKeyRequirement.Required
                };

                var allActiveCredentials = await _context.WebAuthnCredentials
                    .Where(c => c.IsActive && c.UserId == userId)
                    .Select(c => new PublicKeyCredentialDescriptor(c.CredentialId))
                    .ToListAsync();

                var options = _fido2.RequestNewCredential(new RequestNewCredentialParams
                {
                    User = fido2User,
                    ExcludeCredentials = allActiveCredentials,
                    AuthenticatorSelection = authenticatorSelection,
                    AttestationPreference = AttestationConveyancePreference.Direct
                });

                var challenge = new WebAuthnChallenge
                {
                    UserId = userId,
                    ChallengeType = "registration",
                    ChallengeJson = options.ToJson(),
                    CreatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    ExpiresAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddMinutes(CHALLENGE_EXPIRY_MINUTES),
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
                    Message = "WebAuthn kayÄ±t seÃ§enekleri oluÅŸturulamadÄ±."
                };
            }
        }

        public async Task<WebAuthnResultDto> CompleteRegistrationFromLoginAsync(
            string email, string attestationResponseJson, string? deviceName,
            string? ipAddress, string? userAgent, string? dpopKeyThumbprint = null,
            DevicePlatform platform = DevicePlatform.Web,
            WebAuthnDeviceMetadata? metadata = null)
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
                        Message = "KullanÄ±cÄ± bulunamadÄ±."
                    };
                }

                if (user.UserType != UserRoles.Student)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "WebAuthn kaydÄ± sadece Ã¶ÄŸrenciler iÃ§in kullanÄ±labilir."
                    };
                }

                var regChallengeId = await _context.WebAuthnChallenges
                    .Where(c => c.UserId == user.Id
                        && c.ChallengeType == "registration"
                        && !c.IsUsed
                        && c.ExpiresAt > UniversiteYoklamaAPI.Helpers.TimeHelper.Now)
                    .OrderByDescending(c => c.CreatedAt)
                    .Select(c => c.Id)
                    .FirstOrDefaultAsync();

                if (regChallengeId == 0)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "KayÄ±t oturumu bulunamadÄ± veya sÃ¼resi dolmuÅŸ. LÃ¼tfen tekrar giriÅŸ yapÄ±n."
                    };
                }

                var regMarkedCount = await _context.WebAuthnChallenges
                    .Where(c => c.Id == regChallengeId && !c.IsUsed)
                    .ExecuteUpdateAsync(s => s.SetProperty(c => c.IsUsed, true));

                if (regMarkedCount == 0)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Bu kayÄ±t oturumu zaten kullanÄ±lmÄ±ÅŸ. LÃ¼tfen tekrar deneyin."
                    };
                }

                var storedChallenge = await _context.WebAuthnChallenges.FindAsync(regChallengeId);
                if (storedChallenge == null)
                {
                    return new WebAuthnResultDto { Success = false, Message = "KayÄ±t oturumu bulunamadÄ±." };
                }

                var originalOptions = CredentialCreateOptions.FromJson(storedChallenge.ChallengeJson);

                var attestationResponse = JsonSerializer.Deserialize<AuthenticatorAttestationRawResponse>(attestationResponseJson);
                if (attestationResponse == null)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "GeÃ§ersiz attestation yanÄ±tÄ±."
                    };
                }

                IsCredentialIdUniqueToUserAsyncDelegate isCredentialUnique = async (args, cancellationToken) =>
                {
                    var credId = args.CredentialId;
                    var exists = await _context.WebAuthnCredentials
                        .AnyAsync(c => c.IsActive && c.CredentialId.SequenceEqual(credId), cancellationToken);
                    return !exists;
                };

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
                        Message = "WebAuthn credential doÄŸrulanamadÄ±."
                    };
                }

                bool backupEligible = false;
                bool backupState = false;
                string? attestationFormat = null;

                try
                {
                    (backupEligible, backupState, attestationFormat) =
                        ParseAttestationCbor(attestationResponse.Response.AttestationObject);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Attestation CBOR okunamadÄ± (BE/BS/fmt), default deÄŸerler kullanÄ±lÄ±yor");
                }

                var rejectSynced = _configuration.GetValue<bool>("Fido2:RejectSyncedPasskeys", false);
                if (rejectSynced && backupEligible)
                {
                    _logger.LogWarning(
                        "Synced passkey reddedildi (login flow, RejectSyncedPasskeys=true). UserId: {UserId}, Platform: {Platform}, BE: {BE}, BS: {BS}",
                        user.Id, platform, backupEligible, backupState);

                    await _deviceService.LogAuditAsync(
                        "WEBAUTHN_SYNCED_REJECTED",
                        user.Id,
                        "Senkronize passkey reddedildi (RejectSyncedPasskeys aktif).",
                        ipAddress,
                        userAgent,
                        "/api/auth/register-device",
                        false);

                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Senkronize kimlik bilgileri (synced passkey) bu sistem konfigÃ¼rasyonunda kabul edilmiyor."
                    };
                }

                _logger.LogInformation(
                    "WebAuthn passkey kabul edildi (login flow). UserId: {UserId}, Platform: {Platform}, BE: {BE}, BS: {BS}",
                    user.Id, platform, backupEligible, backupState);

                if (!string.IsNullOrEmpty(dpopKeyThumbprint))
                {
                    var existingCredentialWithSameDevice = await _context.WebAuthnCredentials
                        .AnyAsync(c => c.IsActive && c.DPoPKeyThumbprint == dpopKeyThumbprint && c.UserId != user.Id);

                    if (existingCredentialWithSameDevice)
                    {
                        _logger.LogWarning(
                            "DPoP cihaz Ã§akÄ±ÅŸmasÄ±: UserId {UserId} baÅŸka Ã¶ÄŸrenciye kayÄ±tlÄ± cihazdan kayÄ±t denemesi. Thumbprint: {Thumbprint}",
                            user.Id, dpopKeyThumbprint);

                        await _deviceService.LogAuditAsync(
                            "WEBAUTHN_DEVICE_CONFLICT",
                            user.Id,
                            $"BaÅŸka Ã¶ÄŸrenciye kayÄ±tlÄ± cihazdan kayÄ±t denemesi reddedildi. DPoP: {dpopKeyThumbprint[..Math.Min(8, dpopKeyThumbprint.Length)]}...",
                            ipAddress,
                            userAgent,
                            "/api/auth/register-device",
                            false);

                        return new WebAuthnResultDto
                        {
                            Success = false,
                            Message = "Bu cihaz baÅŸka bir Ã¶ÄŸrenciye kayÄ±tlÄ±. Cihaz deÄŸiÅŸiklik talebi oluÅŸturmanÄ±z gerekiyor."
                        };
                    }
                }

                var aaGuid = credential.AaGuid;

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
                    RegisteredAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    LastUsedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    RegisteredFromIp = ipAddress,
                    UserAgent = userAgent,
                    DPoPKeyThumbprint = dpopKeyThumbprint,
                    Platform = platform,
                    DeviceModel = metadata?.DeviceModel,
                    OsVersion = metadata?.OsVersion,
                    Brand = metadata?.Brand,
                    IsHardwareBacked = metadata?.IsHardwareBacked,
                    SecurityLevel = metadata?.SecurityLevel,
                    AttestationFormat = attestationFormat
                };

                if (credential.Transports != null)
                {
                    webAuthnCredential.Transports = JsonSerializer.Serialize(
                        credential.Transports.Select(t => t.ToString()).ToArray());
                }

                _context.WebAuthnCredentials.Add(webAuthnCredential);

                storedChallenge.IsUsed = true;

                user.TokenVersion++;
                user.LastTokenVersionUpdate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                user.UpdatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;

                await _context.SaveChangesAsync();

                var token = GenerateJwtToken(user, webAuthnCredential.Id, dpopKeyThumbprint);

                await _deviceService.LogAuditAsync(
                    "WEBAUTHN_REGISTERED",
                    user.Id,
                    $"WebAuthn credential kaydedildi (login akÄ±ÅŸÄ±). Device: {deviceName}",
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
                    Message = "Cihaz baÅŸarÄ±yla kaydedildi.",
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
                    Message = "Biyometrik doÄŸrulama baÅŸarÄ±sÄ±z oldu. LÃ¼tfen tekrar deneyin."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error completing WebAuthn login-registration for {Email}", email);
                return new WebAuthnResultDto
                {
                    Success = false,
                    Message = "Cihaz kaydÄ± tamamlanamadÄ±."
                };
            }
        }

        #endregion

        #region Authentication (Login)

        public async Task<WebAuthnOptionsResponseDto> GetLoginOptionsAsync(
            string email, string? ipAddress, string? userAgent)
        {
            try
            {
                var user = await _context.Users
                    .FirstOrDefaultAsync(u => u.Email.ToLower() == email.ToLower());

                if (user == null)
                {
                    return new WebAuthnOptionsResponseDto
                    {
                        Success = false,
                        Message = "WebAuthn doÄŸrulama baÅŸlatÄ±lamadÄ±."
                    };
                }

                if (user.UserType != UserRoles.Student)
                {
                    return new WebAuthnOptionsResponseDto
                    {
                        Success = false,
                        Message = "WebAuthn doÄŸrulama sadece Ã¶ÄŸrenciler iÃ§in kullanÄ±labilir."
                    };
                }

                var existingCredentials = await _context.WebAuthnCredentials
                    .Where(c => c.UserId == user.Id && c.IsActive)
                    .ToListAsync();

                if (!existingCredentials.Any())
                {
                    return new WebAuthnOptionsResponseDto
                    {
                        Success = false,
                        Message = "Bu hesapta kayÄ±tlÄ± biyometrik cihaz bulunamadÄ±."
                    };
                }

                var allowedCredentials = existingCredentials
                    .Select(c => new PublicKeyCredentialDescriptor(c.CredentialId))
                    .ToList();

                var options = _fido2.GetAssertionOptions(new GetAssertionOptionsParams
                {
                    AllowedCredentials = allowedCredentials,
                    UserVerification = UserVerificationRequirement.Required
                });

                var challenge = new WebAuthnChallenge
                {
                    UserId = user.Id,
                    ChallengeType = "authentication",
                    ChallengeJson = options.ToJson(),
                    CreatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now,
                    ExpiresAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddMinutes(CHALLENGE_EXPIRY_MINUTES),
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
                    Message = "WebAuthn doÄŸrulama seÃ§enekleri oluÅŸturulamadÄ±."
                };
            }
        }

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
                        Message = "KullanÄ±cÄ± bulunamadÄ±."
                    };
                }

                if (!user.IsActive)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "HesabÄ±nÄ±z aktif deÄŸil."
                    };
                }

                if (user.UserType != UserRoles.Student)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "WebAuthn doÄŸrulama sadece Ã¶ÄŸrenciler iÃ§in kullanÄ±labilir."
                    };
                }

                var authChallengeId = await _context.WebAuthnChallenges
                    .Where(c => c.UserId == user.Id
                        && c.ChallengeType == "authentication"
                        && !c.IsUsed
                        && c.ExpiresAt > UniversiteYoklamaAPI.Helpers.TimeHelper.Now)
                    .OrderByDescending(c => c.CreatedAt)
                    .Select(c => c.Id)
                    .FirstOrDefaultAsync();

                if (authChallengeId == 0)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "DoÄŸrulama oturumu bulunamadÄ± veya sÃ¼resi dolmuÅŸ. LÃ¼tfen tekrar deneyin."
                    };
                }

                var authMarkedCount = await _context.WebAuthnChallenges
                    .Where(c => c.Id == authChallengeId && !c.IsUsed)
                    .ExecuteUpdateAsync(s => s.SetProperty(c => c.IsUsed, true));

                if (authMarkedCount == 0)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Bu doÄŸrulama oturumu zaten kullanÄ±lmÄ±ÅŸ. LÃ¼tfen tekrar deneyin."
                    };
                }

                var storedChallenge = await _context.WebAuthnChallenges.FindAsync(authChallengeId);
                if (storedChallenge == null)
                {
                    return new WebAuthnResultDto { Success = false, Message = "DoÄŸrulama oturumu bulunamadÄ±." };
                }

                var originalOptions = AssertionOptions.FromJson(storedChallenge.ChallengeJson);

                var assertionResponse = JsonSerializer.Deserialize<AuthenticatorAssertionRawResponse>(assertionResponseJson);
                if (assertionResponse == null)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "GeÃ§ersiz doÄŸrulama yanÄ±tÄ±."
                    };
                }

                var assertionCredentialIdBytes = Base64UrlEncoder.DecodeBytes(assertionResponse.Id);
                var storedCredential = await _context.WebAuthnCredentials
                    .FirstOrDefaultAsync(c => c.IsActive && c.CredentialId.SequenceEqual(assertionCredentialIdBytes));

                if (storedCredential == null)
                {
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "KayÄ±tlÄ± credential bulunamadÄ±."
                    };
                }

                if (storedCredential.UserId != user.Id)
                {
                    _logger.LogWarning(
                        "WebAuthn credential ownership mismatch. CredentialUser: {CredUser}, RequestUser: {ReqUser}",
                        storedCredential.UserId, user.Id);
                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Credential doÄŸrulanamadÄ±."
                    };
                }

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
                        "Assertion doÄŸrulama baÅŸarÄ±sÄ±z",
                        ipAddress,
                        userAgent,
                        "/api/webauthn/login/complete",
                        false);

                    return new WebAuthnResultDto
                    {
                        Success = false,
                        Message = "Biyometrik doÄŸrulama baÅŸarÄ±sÄ±z."
                    };
                }

                storedCredential.SignCount = assertionResult.SignCount;
                storedCredential.LastUsedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                await _context.SaveChangesAsync();

                var token = GenerateJwtToken(user, storedCredential.Id, dpopKeyThumbprint);

                await _deviceService.LogAuditAsync(
                    "WEBAUTHN_LOGIN_SUCCESS",
                    user.Id,
                    "WebAuthn biyometrik doÄŸrulama ile giriÅŸ yapÄ±ldÄ±",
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
                    Message = "Biyometrik doÄŸrulama baÅŸarÄ±lÄ±.",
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
                    Message = "Biyometrik doÄŸrulama baÅŸarÄ±sÄ±z oldu."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error completing WebAuthn login for {Email}", email);
                return new WebAuthnResultDto
                {
                    Success = false,
                    Message = "GiriÅŸ sÄ±rasÄ±nda bir hata oluÅŸtu."
                };
            }
        }

        #endregion

        #region Credential Management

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

        public async Task<bool> ResetCredentialAsync(int userId, int adminUserId, string? reason)
        {
            var activeCredential = await _context.WebAuthnCredentials
                .FirstOrDefaultAsync(c => c.UserId == userId && c.IsActive);

            if (activeCredential == null)
            {
                _logger.LogWarning("Reset credential attempt for user {UserId} but no active credential found", userId);
                return false;
            }

            activeCredential.IsActive = false;

            var user = await _context.Users.FindAsync(userId);
            if (user != null)
            {
                user.TokenVersion++;
                user.LastTokenVersionUpdate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
                user.UpdatedDate = UniversiteYoklamaAPI.Helpers.TimeHelper.Now;
            }

            await _context.SaveChangesAsync();

            await _deviceService.LogAuditAsync(
                "WEBAUTHN_CREDENTIAL_RESET",
                adminUserId,
                $"Admin credential reset. Ã–ÄŸrenci: {userId}, Sebep: {reason ?? "Belirtilmedi"}",
                null, null,
                $"/api/admin/devices/students/{userId}/reset-credential",
                true);

            _logger.LogInformation(
                "WebAuthn credential reset for user {UserId} by admin {AdminUserId}. Reason: {Reason}",
                userId, adminUserId, reason);

            return true;
        }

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

        public async Task<bool> HasActiveCredentialAsync(int userId)
        {
            return await _context.WebAuthnCredentials
                .AnyAsync(c => c.UserId == userId && c.IsActive);
        }

        #endregion

        #region Cleanup

        public async Task<int> CleanupExpiredChallengesAsync()
        {
            var expiredChallenges = await _context.WebAuthnChallenges
                .Where(c => c.ExpiresAt < UniversiteYoklamaAPI.Helpers.TimeHelper.Now || c.IsUsed)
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

        private static (bool BackupEligible, bool BackupState, string? Fmt) ParseAttestationCbor(byte[] attestationObject)
        {
            var cborReader = new CborReader(attestationObject);
            cborReader.ReadStartMap();
            byte[]? authDataBytes = null;
            string? fmt = null;

            while (cborReader.PeekState() != CborReaderState.EndMap)
            {
                var key = cborReader.ReadTextString();
                if (key == "authData")
                {
                    authDataBytes = cborReader.ReadByteString();
                }
                else if (key == "fmt")
                {
                    fmt = cborReader.ReadTextString();
                }
                else
                {
                    cborReader.SkipValue();
                }
            }

            bool be = false, bs = false;
            if (authDataBytes != null && authDataBytes.Length >= 33)
            {
                var flags = authDataBytes[32];
                be = (flags & 0x08) != 0;
                bs = (flags & 0x10) != 0;
            }

            return (be, bs, fmt);
        }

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

            if (webAuthnCredentialId.HasValue)
            {
                claims.Add(new Claim("webAuthnCredentialId", webAuthnCredentialId.Value.ToString()));
                claims.Add(new Claim("authMethod", "webauthn"));
            }

            if (!string.IsNullOrEmpty(dpopKeyThumbprint))
            {
                var cnfValue = JsonSerializer.Serialize(new { jkt = dpopKeyThumbprint });
                claims.Add(new Claim("cnf", cnfValue, ClaimValueTypes.String));
            }

            var expiryMinutes = int.Parse(_configuration["JwtSettings:ExpiryMinutes"] ?? "15");

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(claims),
                Expires = UniversiteYoklamaAPI.Helpers.TimeHelper.Now.AddMinutes(expiryMinutes),
                Issuer = _configuration["JwtSettings:Issuer"],
                Audience = _configuration["JwtSettings:Audience"],
                SigningCredentials = new SigningCredentials(
                    new SymmetricSecurityKey(key),
                    SecurityAlgorithms.HmacSha256Signature)
            };

            var token = tokenHandler.CreateToken(tokenDescriptor);
            return tokenHandler.WriteToken(token);
        }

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
                DepartmentName = user.Department?.Name,
                ProfilePhotoUpdatedAt = user.ProfilePhotoUpdatedAt
            };
        }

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
