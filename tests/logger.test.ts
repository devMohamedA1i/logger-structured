import { describe, expect, it } from 'vitest';
import { createMemoryLogger, Logger } from '../src/index';

describe('Logger', () => {
  it('filters by level and emits JSON entries', () => {
    const { logger, entries } = createMemoryLogger({ level: 'warn', now: () => new Date('2026-01-01T00:00:00Z') });
    logger.info('hidden');
    logger.warn('shown', { code: 42 });
    expect(entries).toHaveLength(1);
    expect(entries[0].timestamp).toBe('2026-01-01T00:00:00.000Z');
    expect(entries[0].fields).toEqual({ code: 42 });
  });

  it('child loggers inherit and extend context with redaction', () => {
    const { logger, entries } = createMemoryLogger({});
    logger.child({ requestId: 'r-1' }).error('failed', { token: 'abc', nested: { password: 'x' } });
    const fields = entries[0].fields as Record<string, unknown>;
    expect(entries[0].context).toEqual({ requestId: 'r-1' });
    expect(fields.token).toBe('[REDACTED]');
    expect((fields.nested as Record<string, unknown>).password).toBe('[REDACTED]');
  });

  it('pretty mode formats readable lines', () => {
    const lines: string[] = [];
    const logger = new Logger({ pretty: true, sink: (line) => { lines.push(line); } });
    logger.info('hello', { a: 1 });
    expect(lines[0]).toContain('INFO hello');
  });
});
