/**
 * src/config/env.ts
 *
 * Centralized Environment Configuration and Validation Module for deplo.ai API.
 *
 * Responsibilities:
 *  1. Loads environment variables via dotenv.
 *  2. Validates required variables and applies sensible development defaults.
 *  3. Exposes a strongly-typed, immutable `env` configuration object.
 *  4. Fails fast with descriptive error messages when required production configuration is missing.
 *  5. Safeguards against logging sensitive credentials (passwords, tokens).
 */

import dotenv from 'dotenv';

// Load .env variables into process.env before validation
dotenv.config();

export type NodeEnvironment = 'development' | 'production' | 'test';

export interface AppConfig {
  /** Server HTTP listening port */
  readonly port: number;

  /** Runtime environment */
  readonly nodeEnv: NodeEnvironment;

  /** Convenience flags for runtime environment checks */
  readonly isDevelopment: boolean;
  readonly isProduction: boolean;
  readonly isTest: boolean;

  /** PostgreSQL connection string for Prisma */
  readonly databaseUrl: string;

  /** Optional future integration placeholders (Phase 2+) */
  readonly auth: {
    readonly jwtSecret?: string;
  };
  readonly integrations: {
    readonly githubClientId?: string;
    readonly githubClientSecret?: string;
    readonly vercelClientId?: string;
    readonly vercelClientSecret?: string;
  };
}

/**
 * Validates the raw environment variables and returns a frozen AppConfig.
 * Throws a descriptive error if critical configuration is missing or invalid.
 */
function validateAndLoadConfig(): AppConfig {
  const errors: string[] = [];

  // 1. Validate NODE_ENV
  const rawNodeEnv = process.env.NODE_ENV?.toLowerCase() || 'development';
  const validEnvironments: NodeEnvironment[] = ['development', 'production', 'test'];
  const nodeEnv: NodeEnvironment = validEnvironments.includes(rawNodeEnv as NodeEnvironment)
    ? (rawNodeEnv as NodeEnvironment)
    : 'development';

  const isDevelopment = nodeEnv === 'development';
  const isProduction = nodeEnv === 'production';
  const isTest = nodeEnv === 'test';

  // 2. Validate API_PORT
  const rawPort = process.env.API_PORT ?? '5000';
  const port = parseInt(rawPort, 10);
  if (isNaN(port) || port < 1 || port > 65535) {
    errors.push(`Invalid API_PORT "${rawPort}". Must be a valid port number between 1 and 65535.`);
  }

  // 3. Validate DATABASE_URL
  const databaseUrl = process.env.DATABASE_URL?.trim() || '';
  if (!databaseUrl) {
    if (isProduction) {
      errors.push('DATABASE_URL is required in production environment.');
    } else {
      console.warn(
        '⚠️  [Config Warning] DATABASE_URL is not set. Database operations will fail until configured.'
      );
    }
  } else if (!databaseUrl.startsWith('postgresql://') && !databaseUrl.startsWith('postgres://')) {
    errors.push('Invalid DATABASE_URL format. Must begin with "postgresql://" or "postgres://".');
  }

  // If validation errors occurred, fail fast with a clear message
  if (errors.length > 0) {
    const message = [
      '❌ [Config Error] Environment validation failed:',
      ...errors.map((e) => `   - ${e}`),
      'Please check your .env file or deployment environment variables.',
    ].join('\n');
    throw new Error(message);
  }

  return Object.freeze({
    port,
    nodeEnv,
    isDevelopment,
    isProduction,
    isTest,
    databaseUrl,
    auth: {
      jwtSecret: process.env.JWT_SECRET,
    },
    integrations: {
      githubClientId: process.env.GITHUB_CLIENT_ID,
      githubClientSecret: process.env.GITHUB_CLIENT_SECRET,
      vercelClientId: process.env.VERCEL_CLIENT_ID,
      vercelClientSecret: process.env.VERCEL_CLIENT_SECRET,
    },
  });
}

/**
 * Returns a safe representation of the database URL with the password redacted.
 * Safe for debug logs or startup banners.
 */
export function getMaskedDatabaseUrl(rawUrl: string): string {
  if (!rawUrl) return '(not configured)';
  try {
    const url = new URL(rawUrl);
    if (url.password) {
      url.password = '****';
    }
    return url.toString();
  } catch {
    return '(invalid url format)';
  }
}

// Export the singleton validated environment configuration
export const env = validateAndLoadConfig();
