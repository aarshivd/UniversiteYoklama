using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UniversiteYoklamaAPI.Data;
using UniversiteYoklamaAPI.Services;

namespace UniversiteYoklamaAPI.Controllers
{
    /// <summary>
    /// Health check endpoint for load balancers and monitoring
    /// </summary>
    [ApiController]
    [Route("[controller]")]
    public class HealthController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<HealthController> _logger;
        private readonly ISystemTimeService _timeService;

        public HealthController(ApplicationDbContext context, ILogger<HealthController> logger, ISystemTimeService timeService)
        {
            _context = context;
            _logger = logger;
            _timeService = timeService;
        }

        /// <summary>
        /// Basic health check - returns system status
        /// </summary>
        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> Get()
        {
            var health = new HealthResponse
            {
                Status = "Healthy",
                Timestamp = DateTime.UtcNow,
                Version = GetType().Assembly.GetName().Version?.ToString() ?? "1.0.0",
                Environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") ?? "Production"
            };

            try
            {
                // Check database connection
                var canConnect = await _context.Database.CanConnectAsync();
                health.Database = canConnect ? "Connected" : "Disconnected";

                if (!canConnect)
                {
                    health.Status = "Degraded";
                    _logger.LogWarning("Health check: Database connection failed");
                    return StatusCode(503, health);
                }

                return Ok(health);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Health check failed");
                health.Status = "Unhealthy";
                health.Database = "Error";
                health.Error = ex.Message;
                return StatusCode(503, health);
            }
        }

        /// <summary>
        /// Detailed health check - includes more system info
        /// </summary>
        [HttpGet("detailed")]
        [Authorize(Roles = "AlfaAdmin,SuperAdmin")]
        public async Task<IActionResult> GetDetailed()
        {
            var health = new DetailedHealthResponse
            {
                Status = "Healthy",
                Timestamp = DateTime.UtcNow,
                Version = GetType().Assembly.GetName().Version?.ToString() ?? "1.0.0",
                Environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") ?? "Production"
            };

            try
            {
                // Database check
                health.Database = await _context.Database.CanConnectAsync() ? "Connected" : "Disconnected";

                // Get some basic stats
                health.Stats = new SystemStats
                {
                    TotalUsers = await _context.Users.CountAsync(),
                    ActiveSessions = await _context.AttendanceSessions
                        .CountAsync(s => s.IsActive),
                    TodayAttendanceRecords = await _context.AttendanceRecords
                        .CountAsync(r => r.Timestamp.Date == _timeService.GetNow().Date)
                };

                // Memory info
                var process = System.Diagnostics.Process.GetCurrentProcess();
                health.Memory = new MemoryInfo
                {
                    WorkingSetMB = process.WorkingSet64 / 1024 / 1024,
                    PrivateMemoryMB = process.PrivateMemorySize64 / 1024 / 1024
                };

                health.Uptime = DateTime.UtcNow - process.StartTime.ToUniversalTime();

                return Ok(health);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Detailed health check failed");
                health.Status = "Unhealthy";
                health.Error = ex.Message;
                return StatusCode(503, health);
            }
        }
    }

    // Response DTOs
    public class HealthResponse
    {
        public string Status { get; set; } = "Healthy";
        public DateTime Timestamp { get; set; }
        public string Version { get; set; } = "1.0.0";
        public string Environment { get; set; } = "Production";
        public string Database { get; set; } = "Unknown";
        public string? Error { get; set; }
    }

    public class DetailedHealthResponse : HealthResponse
    {
        public SystemStats? Stats { get; set; }
        public MemoryInfo? Memory { get; set; }
        public TimeSpan Uptime { get; set; }
    }

    public class SystemStats
    {
        public int TotalUsers { get; set; }
        public int ActiveSessions { get; set; }
        public int TodayAttendanceRecords { get; set; }
    }

    public class MemoryInfo
    {
        public long WorkingSetMB { get; set; }
        public long PrivateMemoryMB { get; set; }
    }
}
