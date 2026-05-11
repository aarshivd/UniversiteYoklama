using System.ComponentModel.DataAnnotations;

namespace UniversiteYoklamaAPI.DTOs
{


    public class WebAuthnRegisterOptionsRequestDto
    {
        [StringLength(200)]
        public string? DeviceName { get; set; }
    }

    public class WebAuthnRegisterCompleteDto
    {
        [Required]
        public required string AttestationResponseJson { get; set; }

        [StringLength(200)]
        public string? DeviceName { get; set; }
    }


    public class WebAuthnLoginOptionsRequestDto
    {
        [Required]
        [EmailAddress]
        public required string Email { get; set; }
    }

    public class WebAuthnLoginCompleteDto
    {
        [Required]
        [EmailAddress]
        public required string Email { get; set; }

        [Required]
        public required string AssertionResponseJson { get; set; }
    }


    public class WebAuthnCredentialDto
    {
        public int Id { get; set; }
        public string CredentialIdBase64 { get; set; } = string.Empty;
        public string? DeviceName { get; set; }
        public string CredentialType { get; set; } = "public-key";
        public string? Transports { get; set; }
        public bool IsActive { get; set; }
        public DateTime RegisteredAt { get; set; }
        public DateTime LastUsedAt { get; set; }
        public Guid AaGuid { get; set; }
    }

    public class WebAuthnCredentialListDto
    {
        public List<WebAuthnCredentialDto> Credentials { get; set; } = new();
        public int TotalCount { get; set; }
        public bool HasWebAuthn { get; set; }
    }


    public class WebAuthnOptionsResponseDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }

        public string? OptionsJson { get; set; }
    }

    public class WebAuthnResultDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }

        public string? Token { get; set; }

        public UserDto? User { get; set; }

        public WebAuthnCredentialDto? Credential { get; set; }
    }
}
