using System;

namespace UniversiteYoklamaAPI.Services
{
    public interface ILocationService
    {
        double CalculateDistance(double lat1, double lon1, double lat2, double lon2);
        bool IsWithinTolerance(double lat1, double lon1, double lat2, double lon2, double tolerance);
    }

    public class LocationService : ILocationService
    {
        private const double EarthRadiusMeters = 6371000;

        public double CalculateDistance(double lat1, double lon1, double lat2, double lon2)
        {
            var lat1Rad = DegreesToRadians(lat1);
            var lat2Rad = DegreesToRadians(lat2);
            var deltaLat = DegreesToRadians(lat2 - lat1);
            var deltaLon = DegreesToRadians(lon2 - lon1);

            var a = Math.Sin(deltaLat / 2) * Math.Sin(deltaLat / 2) +
                    Math.Cos(lat1Rad) * Math.Cos(lat2Rad) *
                    Math.Sin(deltaLon / 2) * Math.Sin(deltaLon / 2);
            
            var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
            
            return EarthRadiusMeters * c;
        }

        public bool IsWithinTolerance(double lat1, double lon1, double lat2, double lon2, double tolerance)
        {
            var distance = CalculateDistance(lat1, lon1, lat2, lon2);
            return distance <= tolerance;
        }

        private double DegreesToRadians(double degrees)
        {
            return degrees * (Math.PI / 180);
        }

        private double RadiansToDegrees(double radians)
        {
            return radians * (180 / Math.PI);
        }
    }
}
