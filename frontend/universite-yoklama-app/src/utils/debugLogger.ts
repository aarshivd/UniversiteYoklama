// Debug logger that persists logs to sessionStorage

interface LogEntry {
  timestamp: string;
  level: 'log' | 'error' | 'warn' | 'info';
  message: string;
  data?: any;
}

const MAX_LOGS = 100;
const STORAGE_KEY = 'debug_logs';

class DebugLogger {
  private logs: LogEntry[] = [];

  constructor() {
    this.loadLogs();
  }

  private loadLogs() {
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.logs = JSON.parse(stored);
      }
    } catch (error) {
      console.error('Failed to load debug logs:', error);
    }
  }

  private saveLogs() {
    try {
      // Keep only last MAX_LOGS entries
      if (this.logs.length > MAX_LOGS) {
        this.logs = this.logs.slice(-MAX_LOGS);
      }
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.logs));
    } catch (error) {
      console.error('Failed to save debug logs:', error);
    }
  }

  private addLog(level: LogEntry['level'], message: string, data?: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      data,
    };

    this.logs.push(entry);
    this.saveLogs();

    // Also log to console
    const consoleMethod = level === 'error' ? console.error :
                         level === 'warn' ? console.warn :
                         level === 'info' ? console.info : console.log;

    if (data !== undefined) {
      consoleMethod(message, data);
    } else {
      consoleMethod(message);
    }
  }

  log(message: string, data?: any) {
    this.addLog('log', message, data);
  }

  error(message: string, data?: any) {
    this.addLog('error', message, data);
  }

  warn(message: string, data?: any) {
    this.addLog('warn', message, data);
  }

  info(message: string, data?: any) {
    this.addLog('info', message, data);
  }

  getLogs(): LogEntry[] {
    return [...this.logs];
  }

  clear() {
    this.logs = [];
    sessionStorage.removeItem(STORAGE_KEY);
  }

  printLogs() {
    console.group('📋 Debug Logs');
    this.logs.forEach(log => {
      const emoji = log.level === 'error' ? '❌' :
                   log.level === 'warn' ? '⚠️' :
                   log.level === 'info' ? 'ℹ️' : '📝';
      console.log(`${emoji} [${log.timestamp}] ${log.message}`, log.data || '');
    });
    console.groupEnd();
  }
}

export const debugLogger = new DebugLogger();

// Add to window for easy access in console
if (typeof window !== 'undefined') {
  (window as any).debugLogger = debugLogger;
}
