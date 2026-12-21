/*
 * One JSON line per event, so `wrangler tail` and Workers Logs can filter on fields.
 *
 * Privacy rule (the /privacy page promises it): never pass a visitor's name, email address, message,
 * IP address or a secret URL as a field. Fields are limited to primitives so an inquiry object cannot
 * be logged whole by accident. test/unit/log.test.ts checks the contact flow against this.
 */
export type LogLevel = 'info' | 'warn' | 'error';
export type LogFields = Record<string, string | number | boolean | undefined>;

const METHOD = { info: 'log', warn: 'warn', error: 'error' } as const;

export function log(level: LogLevel, event: string, fields: LogFields = {}): void {
  const entry: Record<string, unknown> = { level, event };
  for (const [key, value] of Object.entries(fields)) if (value !== undefined) entry[key] = value;
  // Looked up per call, so a test (or the runtime) that replaces console.* is honoured.
  console[METHOD[level]](JSON.stringify(entry));
}
