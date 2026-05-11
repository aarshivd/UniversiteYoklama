namespace UniversiteYoklamaAPI.Middleware
{
    /// <summary>
    /// ✅ SECURITY FIX #8: Security headers middleware
    /// Adds essential security headers to protect against common web vulnerabilities:
    /// - XSS (Cross-Site Scripting)
    /// - Clickjacking
    /// - MIME sniffing
    /// - Information disclosure
    /// </summary>
    public class SecurityHeadersMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly IWebHostEnvironment _env;

        public SecurityHeadersMiddleware(RequestDelegate next, IWebHostEnvironment env)
        {
            _next = next;
            _env = env;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            // X-Content-Type-Options: Prevents MIME sniffing
            context.Response.Headers.Append("X-Content-Type-Options", "nosniff");

            // X-Frame-Options: Prevents clickjacking attacks
            context.Response.Headers.Append("X-Frame-Options", "DENY");

            // X-XSS-Protection: Legacy XSS protection (still useful for older browsers)
            context.Response.Headers.Append("X-XSS-Protection", "1; mode=block");

            // Strict-Transport-Security: Forces HTTPS (only add in production with HTTPS)
            if (context.Request.IsHttps)
            {
                context.Response.Headers.Append("Strict-Transport-Security",
                    "max-age=31536000; includeSubDomains; preload");
            }

            // Content-Security-Policy: Restricts resource loading to prevent XSS
            // script-src: 'unsafe-inline' ve 'unsafe-eval' kaldırıldı (Vite build'i gerektirmez)
            // style-src: 'unsafe-inline' CSS-in-JS için gerekli
            var connectSrc = _env.IsDevelopment()
                ? "connect-src 'self' http://localhost:* https://localhost:* ws://localhost:* wss://localhost:*; "
                : "connect-src 'self'; ";

            context.Response.Headers.Append("Content-Security-Policy",
                "default-src 'self'; " +
                "script-src 'self'; " +
                "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
                "img-src 'self' data: blob: https:; " +
                "font-src 'self' data: https://fonts.gstatic.com; " +
                connectSrc +
                "frame-ancestors 'none'; " +
                "base-uri 'self'; " +
                "form-action 'self'");

            // Referrer-Policy: Controls referrer information
            context.Response.Headers.Append("Referrer-Policy", "strict-origin-when-cross-origin");

            // Permissions-Policy: Controls browser features
            context.Response.Headers.Append("Permissions-Policy",
                "geolocation=(), " +
                "microphone=(), " +
                "camera=(), " +
                "payment=(), " +
                "usb=(), " +
                "magnetometer=(), " +
                "gyroscope=(), " +
                "accelerometer=()");

            // Remove server header to prevent information disclosure
            context.Response.Headers.Remove("Server");
            context.Response.Headers.Remove("X-Powered-By");
            context.Response.Headers.Remove("X-AspNet-Version");
            context.Response.Headers.Remove("X-AspNetMvc-Version");

            await _next(context);
        }
    }
}