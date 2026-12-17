export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export const LEVEL_ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

export interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  context?: Record<string, unknown>;
  fields?: Record<string, unknown>;
}

export interface LoggerOptions {
  level?: LogLevel;
  context?: Record<string, unknown>;
  redactKeys?: string[];
  sink?: (line: string, entry: LogEntry) => void;
  now?: () => Date;
  pretty?: boolean;
}

function redact(value: unknown, keys: string[]): unknown {
  if (Array.isArray(value)) return value.map((v) => redact(v, keys));
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = keys.includes(k.toLowerCase()) ? '[REDACTED]' : redact(v, keys);
    }
    return out;
  }
  return value;
}

export class Logger {
  private level: LogLevel;
  private context: Record<string, unknown>;
  private redactKeys: string[];
  private sink: (line: string, entry: LogEntry) => void;
  private nowFn: () => Date;
  private pretty: boolean;

  constructor(options: LoggerOptions = {}) {
    this.level = options.level ?? 'info';
    this.context = options.context ?? {};
    this.redactKeys = (options.redactKeys ?? ['password', 'token', 'secret']).map((k) => k.toLowerCase());
    this.sink = options.sink ?? ((line) => { console.log(line); });
    this.nowFn = options.now ?? (() => new Date());
    this.pretty = options.pretty ?? false;
  }

  child(context: Record<string, unknown>): Logger {
    return new Logger({
      level: this.level,
      context: { ...this.context, ...context },
      redactKeys: this.redactKeys,
      sink: this.sink,
      now: this.nowFn,
      pretty: this.pretty,
    });
  }

  private emit(level: LogLevel, message: string, fields?: Record<string, unknown>): void {
    if (LEVEL_ORDER[level] < LEVEL_ORDER[this.level]) return;
    const cleanFields = fields ? (redact(fields, this.redactKeys) as Record<string, unknown>) : undefined;
    const entry: LogEntry = {
      level,
      message,
      timestamp: this.nowFn().toISOString(),
      context: { ...this.context },
      ...(cleanFields ? { fields: cleanFields } : {}),
    };
    const line = this.pretty
      ? `${entry.timestamp} ${level.toUpperCase()} ${message} ${JSON.stringify(cleanFields ?? {})}`
      : JSON.stringify(entry);
    this.sink(line, entry);
  }

  debug(message: string, fields?: Record<string, unknown>): void { this.emit('debug', message, fields); }
  info(message: string, fields?: Record<string, unknown>): void { this.emit('info', message, fields); }
  warn(message: string, fields?: Record<string, unknown>): void { this.emit('warn', message, fields); }
  error(message: string, fields?: Record<string, unknown>): void { this.emit('error', message, fields); }
}

export function createMemoryLogger(options: LoggerOptions = {}): { logger: Logger; lines: string[]; entries: LogEntry[] } {
  const lines: string[] = [];
  const entries: LogEntry[] = [];
  const logger = new Logger({
    ...options,
    sink: (line, entry) => { lines.push(line); entries.push(entry); },
  });
  return { logger, lines, entries };
}
