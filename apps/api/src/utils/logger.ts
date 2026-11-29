/**
 * src/utils/logger.ts
 *
 * Small logging helpers that keep credentials and connection strings out of
 * server logs. The API intentionally avoids verbose request/body logging.
 */

const SENSITIVE_VALUE_PATTERN =
  /(password|passwd|pwd|token|secret|api[_-]?key|authorization|database_url)\s*[:=]\s*['"]?[^'"\s,;]+/gi;
const DATABASE_CREDENTIALS_PATTERN = /(postgres(?:ql)?:\/\/)[^:@\s]+:[^@\s]+@/gi;

/** Removes obvious secrets from an unknown log value. */
export function sanitizeLogValue(value: unknown): string {
  const text = value instanceof Error ? value.message : String(value);
  return text
    .replace(DATABASE_CREDENTIALS_PATTERN, '$1***:***@')
    .replace(SENSITIVE_VALUE_PATTERN, '$1=***')
    .slice(0, 1000);
}

export function logInfo(context: string, message: string): void {
  console.log(`[${context}] ${message}`);
}

export function logError(context: string, message: string, error?: unknown): void {
  if (error === undefined) {
    console.error(`[${context}] ${message}`);
    return;
  }
  console.error(`[${context}] ${message} —`, sanitizeLogValue(error));
}
