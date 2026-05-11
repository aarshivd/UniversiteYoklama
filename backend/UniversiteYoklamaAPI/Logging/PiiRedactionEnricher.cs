using System.Text.RegularExpressions;
using Serilog.Core;
using Serilog.Events;

namespace UniversiteYoklamaAPI.Logging
{
    /// <summary>
    /// KVKK Madde 6 ve GDPR Art. 32 uyumu için Serilog enricher.
    /// Log property'lerinde PII (email, IP) tespit edip mask uygular.
    /// </summary>
    public class PiiRedactionEnricher : ILogEventEnricher
    {
        private static readonly Regex EmailPattern = new(
            @"([a-zA-Z0-9._%+-]+)(@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})",
            RegexOptions.Compiled);

        private static readonly Regex IpPattern = new(
            @"\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b",
            RegexOptions.Compiled);

        public void Enrich(LogEvent logEvent, ILogEventPropertyFactory propertyFactory)
        {
            foreach (var prop in logEvent.Properties.ToList())
            {
                if (prop.Value is ScalarValue sv && sv.Value is string str)
                {
                    var redacted = RedactPii(str);
                    if (redacted != str)
                    {
                        logEvent.AddOrUpdateProperty(propertyFactory.CreateProperty(prop.Key, redacted));
                    }
                }
            }

            if (logEvent.MessageTemplate != null)
            {
                var renderedRedacted = RedactPii(logEvent.RenderMessage());
                if (!string.IsNullOrEmpty(renderedRedacted))
                {
                    logEvent.AddOrUpdateProperty(propertyFactory.CreateProperty("RedactedMessage", renderedRedacted));
                }
            }
        }

        private static string RedactPii(string input)
        {
            if (string.IsNullOrEmpty(input)) return input;

            var result = EmailPattern.Replace(input, m =>
            {
                var local = m.Groups[1].Value;
                var domain = m.Groups[2].Value;
                var masked = local.Length > 2
                    ? local[0] + "***" + local[^1]
                    : "***";
                return masked + domain;
            });

            result = IpPattern.Replace(result, m =>
                $"{m.Groups[1].Value}.{m.Groups[2].Value}.x.x");

            return result;
        }
    }
}
