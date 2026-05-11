using System.Text.RegularExpressions;
using UniversiteYoklamaAPI.Models;

namespace UniversiteYoklamaAPI.Services
{
    public static class PlatformDetector
    {
        private static readonly Regex MobileUserAgentRegex = new(
            @"Mobile|Android|iPhone|iPad|iPod|webOS|Opera Mini|BlackBerry|IEMobile|Windows Phone",
            RegexOptions.Compiled | RegexOptions.IgnoreCase);

        public static DevicePlatform DetectPlatform(HttpRequest request)
        {
            if (request == null) return DevicePlatform.Web;

            var explicitPlatform = request.Headers["X-Client-Platform"].FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(explicitPlatform))
            {
                var normalized = explicitPlatform.Trim().ToLowerInvariant();
                switch (normalized)
                {
                    case "ios":
                    case "android":
                    case "mobile":
                    case "native":
                        return DevicePlatform.Mobile;
                    case "mobileweb":
                    case "mobile-web":
                    case "mobile_web":
                        return DevicePlatform.MobileWeb;
                    case "web":
                    case "desktop":
                        return DevicePlatform.Web;
                }
            }

            var userAgent = request.Headers["User-Agent"].FirstOrDefault() ?? string.Empty;
            if (!string.IsNullOrEmpty(userAgent) && MobileUserAgentRegex.IsMatch(userAgent))
            {
                return DevicePlatform.MobileWeb;
            }

            return DevicePlatform.Web;
        }

        public static DevicePlatform DetectPlatform(HttpContext? context)
        {
            return context?.Request != null
                ? DetectPlatform(context.Request)
                : DevicePlatform.Web;
        }

        public static bool IsMobileApp(DevicePlatform platform) => platform == DevicePlatform.Mobile;

        public static bool IsBrowserBased(DevicePlatform platform)
            => platform == DevicePlatform.Web || platform == DevicePlatform.MobileWeb;

        public static string GetDisplayName(DevicePlatform platform) => platform switch
        {
            DevicePlatform.Web => "Masaüstü Tarayıcı",
            DevicePlatform.MobileWeb => "Mobil Tarayıcı",
            DevicePlatform.Mobile => "Mobil Uygulama",
            _ => "Bilinmiyor"
        };
    }
}
