using System.Diagnostics;
using System.Diagnostics.Metrics;

namespace UniversiteYoklamaAPI.Telemetry;

public sealed class AppMetrics : IDisposable
{
    public const string MeterName = "MtuYoklama.Api";
    public const string ActivitySourceName = "MtuYoklama.Api";

    private readonly Meter _meter;

    public readonly Histogram<double> AttendanceSubmitDuration;
    public readonly Histogram<double> DPoPValidationDuration;
    public readonly Histogram<double> QrGenerateDuration;
    public readonly Counter<long> AttendanceSubmitTotal;
    public readonly Counter<long> DPoPReplayDetected;
    public readonly Counter<long> OfflineQueueFlushTotal;

    public static readonly ActivitySource ActivitySource = new(ActivitySourceName);

    public AppMetrics()
    {
        _meter = new Meter(MeterName, "1.0");

        AttendanceSubmitDuration = _meter.CreateHistogram<double>(
            "attendance.submit.duration_ms",
            unit: "ms",
            description: "QR yoklama submit süresi (ms)");

        DPoPValidationDuration = _meter.CreateHistogram<double>(
            "dpop.validation.duration_ms",
            unit: "ms",
            description: "DPoP proof doğrulama süresi (ms)");

        QrGenerateDuration = _meter.CreateHistogram<double>(
            "qr.generate.duration_ms",
            unit: "ms",
            description: "QR kod üretim süresi (ms)");

        AttendanceSubmitTotal = _meter.CreateCounter<long>(
            "attendance.submit.total",
            description: "Toplam yoklama submit sayısı");

        DPoPReplayDetected = _meter.CreateCounter<long>(
            "dpop.replay.detected",
            description: "DPoP replay saldırısı tespit sayısı");

        OfflineQueueFlushTotal = _meter.CreateCounter<long>(
            "offline_queue.flush.total",
            description: "Offline kuyruk flush başarı sayısı");
    }

    public void Dispose() => _meter.Dispose();
}
