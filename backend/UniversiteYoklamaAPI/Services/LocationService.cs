using System;

namespace UniversiteYoklamaAPI.Services
{
    /// <summary>
    /// Konum hesaplama servisi - Haversine formülü ile mesafe hesaplama
    /// </summary>
    public interface ILocationService
    {
        double CalculateDistance(double lat1, double lon1, double lat2, double lon2);
        bool IsWithinTolerance(double lat1, double lon1, double lat2, double lon2, double tolerance);
    }

    public class LocationService : ILocationService
    {
        private const double EarthRadiusMeters = 6371000; // Dünya yarıçapı (metre)

        /// <summary>
        /// İki koordinat arasındaki mesafeyi hesapla (Haversine formülü)
        /// </summary>
        /// <param name="lat1">İlk nokta enlem</param>
        /// <param name="lon1">İlk nokta boylam</param>
        /// <param name="lat2">İkinci nokta enlem</param>
        /// <param name="lon2">İkinci nokta boylam</param>
        /// <returns>Metre cinsinden mesafe</returns>
        public double CalculateDistance(double lat1, double lon1, double lat2, double lon2)
        {
            // Dereceyi radyana çevir
            var lat1Rad = DegreesToRadians(lat1);
            var lat2Rad = DegreesToRadians(lat2);
            var deltaLat = DegreesToRadians(lat2 - lat1);
            var deltaLon = DegreesToRadians(lon2 - lon1);

            // Haversine formülü
            var a = Math.Sin(deltaLat / 2) * Math.Sin(deltaLat / 2) +
                    Math.Cos(lat1Rad) * Math.Cos(lat2Rad) *
                    Math.Sin(deltaLon / 2) * Math.Sin(deltaLon / 2);
            
            var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
            
            // Metre cinsinden mesafe
            return EarthRadiusMeters * c;
        }

        /// <summary>
        /// Konum tolerans içinde mi kontrol et
        /// </summary>
        /// <param name="lat1">Öğrenci enlem</param>
        /// <param name="lon1">Öğrenci boylam</param>
        /// <param name="lat2">Sınıf enlem</param>
        /// <param name="lon2">Sınıf boylam</param>
        /// <param name="tolerance">Tolerans mesafesi (metre)</param>
        /// <returns>Tolerans içinde ise true</returns>
        public bool IsWithinTolerance(double lat1, double lon1, double lat2, double lon2, double tolerance)
        {
            var distance = CalculateDistance(lat1, lon1, lat2, lon2);
            return distance <= tolerance;
        }

        /// <summary>
        /// Dereceyi radyana çevir
        /// </summary>
        private double DegreesToRadians(double degrees)
        {
            return degrees * (Math.PI / 180);
        }

        /// <summary>
        /// Radyanı dereceye çevir (isteğe bağlı - gelecekte kullanılabilir)
        /// </summary>
        private double RadiansToDegrees(double radians)
        {
            return radians * (180 / Math.PI);
        }
    }
}