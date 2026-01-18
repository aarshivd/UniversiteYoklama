// ═══════════════════════════════════════════════════════════════
// DEBUG LOGGER
// MTÜ Yoklama Sistemi - Geliştirme ve Hata Ayıklama Logger'ı
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export type LogLevel = 'debug' | 'log' | 'info' | 'warn' | 'error';

export type LogNamespace =
  | 'api'
  | 'auth'
  | 'attendance'
  | 'device'
  | 'location'
  | 'qr'
  | 'general';

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  namespace: LogNamespace;
  message: string;
  data?: unknown;
}

export interface DebugLoggerConfig {
  /** Logger aktif mi */
  enabled: boolean;
  /** Konsola yazdır */
  consoleOutput: boolean;
  /** SessionStorage'a kaydet */
  persistLogs: boolean;
  /** Minimum log seviyesi */
  minLevel: LogLevel;
  /** Aktif namespace'ler (boş = hepsi) */
  namespaces: LogNamespace[];
}

// ═══════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════

const MAX_LOGS = 200;
const STORAGE_KEY = 'mtu_debug_logs';
const CONFIG_KEY = 'mtu_debug_config';

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  log: 1,
  info: 2,
  warn: 3,
  error: 4,
};

const LOG_LEVEL_EMOJI: Record<LogLevel, string> = {
  debug: '🔍',
  log: '📝',
  info: 'ℹ️',
  warn: '⚠️',
  error: '❌',
};

const NAMESPACE_EMOJI: Record<LogNamespace, string> = {
  api: '🌐',
  auth: '🔐',
  attendance: '📋',
  device: '📱',
  location: '📍',
  qr: '📷',
  general: '📌',
};

const DEFAULT_CONFIG: DebugLoggerConfig = {
  enabled: import.meta.env.DEV,
  consoleOutput: true,
  persistLogs: true,
  minLevel: 'debug',
  namespaces: [],
};

// ═══════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════

function generateLogId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function shouldLog(
  level: LogLevel,
  namespace: LogNamespace,
  config: DebugLoggerConfig
): boolean {
  if (!config.enabled) return false;

  const levelPriority = LOG_LEVEL_PRIORITY[level];
  const minPriority = LOG_LEVEL_PRIORITY[config.minLevel];

  if (levelPriority < minPriority) return false;

  if (config.namespaces.length > 0 && !config.namespaces.includes(namespace)) {
    return false;
  }

  return true;
}

// ═══════════════════════════════════════════════════════════════
// DEBUG LOGGER CLASS
// ═══════════════════════════════════════════════════════════════

class DebugLogger {
  private logs: LogEntry[] = [];
  private config: DebugLoggerConfig;

  constructor() {
    this.config = this.loadConfig();
    this.loadLogs();
  }

  // ─────────────────────────────────────────────────────────────
  // CONFIGURATION
  // ─────────────────────────────────────────────────────────────

  private loadConfig(): DebugLoggerConfig {
    if (typeof window === 'undefined') return DEFAULT_CONFIG;

    try {
      const stored = sessionStorage.getItem(CONFIG_KEY);
      if (stored) {
        return { ...DEFAULT_CONFIG, ...JSON.parse(stored) };
      }
    } catch {
      // Ignore parse errors
    }
    return DEFAULT_CONFIG;
  }

  private saveConfig(): void {
    if (typeof window === 'undefined') return;

    try {
      sessionStorage.setItem(CONFIG_KEY, JSON.stringify(this.config));
    } catch {
      // Ignore storage errors
    }
  }

  /** Logger yapılandırmasını günceller */
  configure(options: Partial<DebugLoggerConfig>): void {
    this.config = { ...this.config, ...options };
    this.saveConfig();
  }

  /** Mevcut yapılandırmayı döndürür */
  getConfig(): DebugLoggerConfig {
    return { ...this.config };
  }

  /** Logger'ı etkinleştirir */
  enable(): void {
    this.configure({ enabled: true });
  }

  /** Logger'ı devre dışı bırakır */
  disable(): void {
    this.configure({ enabled: false });
  }

  // ─────────────────────────────────────────────────────────────
  // STORAGE
  // ─────────────────────────────────────────────────────────────

  private loadLogs(): void {
    if (typeof window === 'undefined') return;

    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.logs = JSON.parse(stored);
      }
    } catch {
      this.logs = [];
    }
  }

  private saveLogs(): void {
    if (typeof window === 'undefined' || !this.config.persistLogs) return;

    try {
      if (this.logs.length > MAX_LOGS) {
        this.logs = this.logs.slice(-MAX_LOGS);
      }
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.logs));
    } catch {
      // Ignore storage errors
    }
  }

  // ─────────────────────────────────────────────────────────────
  // LOGGING METHODS
  // ─────────────────────────────────────────────────────────────

  private addLog(
    level: LogLevel,
    namespace: LogNamespace,
    message: string,
    data?: unknown
  ): void {
    if (!shouldLog(level, namespace, this.config)) return;

    const entry: LogEntry = {
      id: generateLogId(),
      timestamp: new Date().toISOString(),
      level,
      namespace,
      message,
      data,
    };

    this.logs.push(entry);
    this.saveLogs();

    if (this.config.consoleOutput) {
      this.outputToConsole(entry);
    }
  }

  private outputToConsole(entry: LogEntry): void {
    const prefix = `[${NAMESPACE_EMOJI[entry.namespace]} ${entry.namespace.toUpperCase()}]`;
    const consoleMethod =
      entry.level === 'error'
        ? console.error
        : entry.level === 'warn'
          ? console.warn
          : entry.level === 'info'
            ? console.info
            : entry.level === 'debug'
              ? console.debug
              : console.log;

    if (entry.data !== undefined) {
      consoleMethod(prefix, entry.message, entry.data);
    } else {
      consoleMethod(prefix, entry.message);
    }
  }

  // Genel log metodları
  debug(message: string, data?: unknown): void {
    this.addLog('debug', 'general', message, data);
  }

  log(message: string, data?: unknown): void {
    this.addLog('log', 'general', message, data);
  }

  info(message: string, data?: unknown): void {
    this.addLog('info', 'general', message, data);
  }

  warn(message: string, data?: unknown): void {
    this.addLog('warn', 'general', message, data);
  }

  error(message: string, data?: unknown): void {
    this.addLog('error', 'general', message, data);
  }

  // Namespace'li log metodları
  api = {
    debug: (message: string, data?: unknown) =>
      this.addLog('debug', 'api', message, data),
    log: (message: string, data?: unknown) =>
      this.addLog('log', 'api', message, data),
    info: (message: string, data?: unknown) =>
      this.addLog('info', 'api', message, data),
    warn: (message: string, data?: unknown) =>
      this.addLog('warn', 'api', message, data),
    error: (message: string, data?: unknown) =>
      this.addLog('error', 'api', message, data),
  };

  auth = {
    debug: (message: string, data?: unknown) =>
      this.addLog('debug', 'auth', message, data),
    log: (message: string, data?: unknown) =>
      this.addLog('log', 'auth', message, data),
    info: (message: string, data?: unknown) =>
      this.addLog('info', 'auth', message, data),
    warn: (message: string, data?: unknown) =>
      this.addLog('warn', 'auth', message, data),
    error: (message: string, data?: unknown) =>
      this.addLog('error', 'auth', message, data),
  };

  attendance = {
    debug: (message: string, data?: unknown) =>
      this.addLog('debug', 'attendance', message, data),
    log: (message: string, data?: unknown) =>
      this.addLog('log', 'attendance', message, data),
    info: (message: string, data?: unknown) =>
      this.addLog('info', 'attendance', message, data),
    warn: (message: string, data?: unknown) =>
      this.addLog('warn', 'attendance', message, data),
    error: (message: string, data?: unknown) =>
      this.addLog('error', 'attendance', message, data),
  };

  device = {
    debug: (message: string, data?: unknown) =>
      this.addLog('debug', 'device', message, data),
    log: (message: string, data?: unknown) =>
      this.addLog('log', 'device', message, data),
    info: (message: string, data?: unknown) =>
      this.addLog('info', 'device', message, data),
    warn: (message: string, data?: unknown) =>
      this.addLog('warn', 'device', message, data),
    error: (message: string, data?: unknown) =>
      this.addLog('error', 'device', message, data),
  };

  location = {
    debug: (message: string, data?: unknown) =>
      this.addLog('debug', 'location', message, data),
    log: (message: string, data?: unknown) =>
      this.addLog('log', 'location', message, data),
    info: (message: string, data?: unknown) =>
      this.addLog('info', 'location', message, data),
    warn: (message: string, data?: unknown) =>
      this.addLog('warn', 'location', message, data),
    error: (message: string, data?: unknown) =>
      this.addLog('error', 'location', message, data),
  };

  qr = {
    debug: (message: string, data?: unknown) =>
      this.addLog('debug', 'qr', message, data),
    log: (message: string, data?: unknown) =>
      this.addLog('log', 'qr', message, data),
    info: (message: string, data?: unknown) =>
      this.addLog('info', 'qr', message, data),
    warn: (message: string, data?: unknown) =>
      this.addLog('warn', 'qr', message, data),
    error: (message: string, data?: unknown) =>
      this.addLog('error', 'qr', message, data),
  };

  // ─────────────────────────────────────────────────────────────
  // LOG RETRIEVAL & FILTERING
  // ─────────────────────────────────────────────────────────────

  /** Tüm logları döndürür */
  getLogs(): LogEntry[] {
    return [...this.logs];
  }

  /** Belirli seviyedeki logları döndürür */
  getLogsByLevel(level: LogLevel): LogEntry[] {
    return this.logs.filter((log) => log.level === level);
  }

  /** Belirli namespace'deki logları döndürür */
  getLogsByNamespace(namespace: LogNamespace): LogEntry[] {
    return this.logs.filter((log) => log.namespace === namespace);
  }

  /** Sadece hataları döndürür */
  getErrors(): LogEntry[] {
    return this.getLogsByLevel('error');
  }

  /** Son N logu döndürür */
  getRecentLogs(count: number): LogEntry[] {
    return this.logs.slice(-count);
  }

  // ─────────────────────────────────────────────────────────────
  // UTILITY METHODS
  // ─────────────────────────────────────────────────────────────

  /** Tüm logları temizler */
  clear(): void {
    this.logs = [];
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }

  /** Log sayısını döndürür */
  count(): number {
    return this.logs.length;
  }

  /** Logları konsola formatlı yazdırır */
  printLogs(filter?: { level?: LogLevel; namespace?: LogNamespace }): void {
    let filteredLogs = this.logs;

    if (filter?.level) {
      filteredLogs = filteredLogs.filter((log) => log.level === filter.level);
    }
    if (filter?.namespace) {
      filteredLogs = filteredLogs.filter(
        (log) => log.namespace === filter.namespace
      );
    }

    console.group(`📋 Debug Logs (${filteredLogs.length} entries)`);
    filteredLogs.forEach((log) => {
      const emoji = LOG_LEVEL_EMOJI[log.level];
      const nsEmoji = NAMESPACE_EMOJI[log.namespace];
      console.log(
        `${emoji} ${nsEmoji} [${log.timestamp}] [${log.namespace}] ${log.message}`,
        log.data || ''
      );
    });
    console.groupEnd();
  }

  /** Logları JSON olarak export eder */
  exportAsJson(): string {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        config: this.config,
        logs: this.logs,
      },
      null,
      2
    );
  }

  /** JSON dosyası olarak indirir */
  downloadLogs(): void {
    if (typeof window === 'undefined') return;

    const data = this.exportAsJson();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `debug-logs-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

// ═══════════════════════════════════════════════════════════════
// EXPORT & GLOBAL ACCESS
// ═══════════════════════════════════════════════════════════════

export const debugLogger = new DebugLogger();

// Window'a type-safe ekleme
declare global {
  interface Window {
    debugLogger: DebugLogger;
  }
}

if (typeof window !== 'undefined') {
  window.debugLogger = debugLogger;
}
