using System;
using System.Text.Json;
using System.Text.Json.Serialization;
using UniversiteYoklamaAPI.Helpers;

namespace UniversiteYoklamaAPI.Json;

public sealed class TurkeyDateTimeConverter : JsonConverter<DateTime>
{
    public override DateTime Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        var date = reader.GetDateTime();
        return TimeHelper.ConvertToTurkeyTime(date);
    }

    public override void Write(Utf8JsonWriter writer, DateTime value, JsonSerializerOptions options)
    {
        var trt = value.Kind == DateTimeKind.Utc ? TimeHelper.ConvertToTurkeyTime(value) : value;
        writer.WriteStringValue(trt.ToString("yyyy-MM-ddTHH:mm:ss.fffzzz", new System.Globalization.CultureInfo("tr-TR")).Replace("+00:00", "+03:00").Replace("-00:00", "+03:00"));
    }
}

public sealed class TurkeyNullableDateTimeConverter : JsonConverter<DateTime?>
{
    public override DateTime? Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        if (reader.TokenType == JsonTokenType.Null) return null;
        var date = reader.GetDateTime();
        return TimeHelper.ConvertToTurkeyTime(date);
    }

    public override void Write(Utf8JsonWriter writer, DateTime? value, JsonSerializerOptions options)
    {
        if (value is null) { writer.WriteNullValue(); return; }
        var d = value.Value;
        var trt = d.Kind == DateTimeKind.Utc ? TimeHelper.ConvertToTurkeyTime(d) : d;
        writer.WriteStringValue(trt.ToString("yyyy-MM-ddTHH:mm:ss.fffzzz", new System.Globalization.CultureInfo("tr-TR")).Replace("+00:00", "+03:00").Replace("-00:00", "+03:00"));
    }
}
