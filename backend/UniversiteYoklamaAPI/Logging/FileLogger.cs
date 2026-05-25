using System;
using System.IO;
using System.Text;
using Microsoft.Extensions.Logging;

namespace UniversiteYoklamaAPI.Logging
{
    /// <summary>
    /// Very small file logger implementation used to write backend logs to a file so
    /// developers can inspect errors when running locally or on a server.
    /// Not a replacement for Serilog/NLog in production, but purposely dependency-free.
    /// </summary>
    public class FileLogger : ILogger
    {
        private readonly string _categoryName;
        private readonly FileLoggerProvider _provider;

        public FileLogger(string categoryName, FileLoggerProvider provider)
        {
            _categoryName = categoryName;
            _provider = provider;
        }

        public IDisposable? BeginScope<TState>(TState state) where TState : notnull
        {
            return null;
        }

        public bool IsEnabled(LogLevel logLevel)
        {
            return logLevel >= _provider.MinimumLevel;
        }

        public void Log<TState>(LogLevel logLevel, EventId eventId,
            TState state, Exception? exception, Func<TState, Exception?, string> formatter)
        {
            if (!IsEnabled(logLevel))
                return;

            var message = formatter(state, exception);
            var sb = new StringBuilder();
            sb.Append(UniversiteYoklamaAPI.Helpers.TimeHelper.Now.ToString("yyyy-MM-dd HH:mm:ss.fff"));
            sb.Append(" [");
            sb.Append(logLevel.ToString());
            sb.Append("] ");
            sb.Append(_categoryName);
            sb.Append(" - ");
            sb.AppendLine(message);

            if (exception != null)
            {
                sb.AppendLine(exception.ToString());
            }

            try
            {
                lock (_provider.FileLock)
                {
                    File.AppendAllText(_provider.FilePath, sb.ToString());
                }
            }
            catch
            {
                // Swallow exceptions to avoid crashing the app when logging fails.
            }
        }
    }

    public class FileLoggerProvider : ILoggerProvider
    {
        public readonly object FileLock = new object();
        public string FilePath { get; }
        public LogLevel MinimumLevel { get; }

        public FileLoggerProvider(string filePath, LogLevel minimumLevel = LogLevel.Information)
        {
            FilePath = filePath ?? throw new ArgumentNullException(nameof(filePath));
            MinimumLevel = minimumLevel;

            try
            {
                var dir = Path.GetDirectoryName(FilePath);
                if (!string.IsNullOrEmpty(dir) && !Directory.Exists(dir))
                {
                    Directory.CreateDirectory(dir);
                }

                // Ensure file exists
                if (!File.Exists(FilePath))
                {
                    File.WriteAllText(FilePath, $"Log created: {UniversiteYoklamaAPI.Helpers.TimeHelper.Now:yyyy-MM-dd HH:mm:ss}\n");
                }
            }
            catch
            {
                // ignore create errors
            }
        }

        public ILogger CreateLogger(string categoryName)
        {
            return new FileLogger(categoryName, this);
        }

        public void Dispose()
        {
            // nothing to dispose
        }
    }
}
