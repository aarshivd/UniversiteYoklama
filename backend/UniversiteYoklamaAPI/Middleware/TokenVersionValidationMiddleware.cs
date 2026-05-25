using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Middleware
{
    /// <summary>
    /// âœ… SECURITY FIX #6: Token version validation middleware
    /// Validates that the token version in JWT claims matches the user's current token version.
    /// This allows immediate invalidation of all tokens when user changes password or tokens are revoked.
    /// </summary>
    public class TokenVersionValidationMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<TokenVersionValidationMiddleware> _logger;

        public TokenVersionValidationMiddleware(
            RequestDelegate next,
            ILogger<TokenVersionValidationMiddleware> logger)
        {
            _next = next;
            _logger = logger;
        }

        public async Task InvokeAsync(HttpContext context, ApplicationDbContext dbContext)
        {
            // Only validate if user is authenticated
            if (context.User.Identity?.IsAuthenticated == true)
            {
                var userIdClaim = context.User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                var tokenVersionClaim = context.User.FindFirst("TokenVersion")?.Value;

                if (!string.IsNullOrEmpty(userIdClaim) && int.TryParse(userIdClaim, out int userId))
                {
                    // Get user's current token version from database
                    var user = await dbContext.Users
                        .AsNoTracking()
                        .Where(u => u.Id == userId)
                        .Select(u => new { u.TokenVersion, u.IsActive })
                        .FirstOrDefaultAsync();

                    if (user == null)
                    {
                        _logger.LogWarning("Token validation failed: User {UserId} not found", userId);

                        // Log audit event
                        await LogAuditAsync(dbContext, userId, context, "User not found");

                        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                        await context.Response.WriteAsJsonAsync(new
                        {
                            message = "Invalid token: User not found"
                        });
                        return;
                    }

                    // Check if user is active
                    if (!user.IsActive)
                    {
                        _logger.LogWarning("Token validation failed: User {UserId} is inactive", userId);

                        await LogAuditAsync(dbContext, userId, context, "User inactive");

                        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                        await context.Response.WriteAsJsonAsync(new
                        {
                            message = "Account is inactive"
                        });
                        return;
                    }

                    // Validate token version
                    if (!string.IsNullOrEmpty(tokenVersionClaim) &&
                        int.TryParse(tokenVersionClaim, out int tokenVersion))
                    {
                        if (tokenVersion != user.TokenVersion)
                        {
                            _logger.LogWarning(
                                "Token version mismatch for user {UserId}. Token version: {TokenVersion}, Current: {CurrentVersion}",
                                userId, tokenVersion, user.TokenVersion);

                            // Log audit event
                            await LogAuditAsync(dbContext, userId, context,
                                $"Token version mismatch (token: {tokenVersion}, current: {user.TokenVersion})");

                            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                            await context.Response.WriteAsJsonAsync(new
                            {
                                message = "Token has been revoked. Please login again."
                            });
                            return;
                        }
                    }
                }
            }

            await _next(context);
        }

        private async Task LogAuditAsync(
            ApplicationDbContext dbContext,
            int userId,
            HttpContext context,
            string reason)
        {
            try
            {
                var auditLog = new AuditLog
                {
                    UserId = userId,
                    Action = AuditActions.MiddlewareTokenVersionMismatch,
                    Details = reason,
                    IpAddress = context.Connection.RemoteIpAddress?.ToString(),
                    UserAgent = context.Request.Headers.UserAgent.ToString(),
                    Endpoint = context.Request.Path,
                    HttpMethod = context.Request.Method,
                    IsSuccess = false,
                    ErrorMessage = "Token version validation failed",
                    CreatedAt = UniversiteYoklamaAPI.Helpers.TimeHelper.Now
                };

                dbContext.AuditLogs.Add(auditLog);
                await dbContext.SaveChangesAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to log audit event for token version validation failure");
            }
        }
    }
}
