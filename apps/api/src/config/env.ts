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

import { randomBytes } from 'crypto';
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

  /** Explicit browser origins allowed by CORS */
  readonly corsOrigin: readonly string[];

  /** JWT signing configuration. Secrets are never logged or returned by the API. */
  readonly auth: {
    readonly jwtSecret: string;
    readonly jwtRefreshSecret: string;
    readonly jwtAccessExpiresIn: string;
    readonly jwtRefreshExpiresIn: string;
  };
  readonly integrations: {
    readonly githubClientId?: string;
    readonly githubClientSecret?: string;
    readonly githubCallbackUrl?: string;
    readonly vercelClientId?: string;
    readonly vercelClientSecret?: string;
    readonly vercelCallbackUrl?: string;
    readonly encryptionKey?: string;
    readonly mobileScheme: string;
  };
}

const DEVELOPMENT_CORS_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:19006',
  'http://127.0.0.1:3000',
];

const MIN_JWT_SECRET_LENGTH = 32;
const TOKEN_EXPIRY_PATTERN = /^\d+[smhdwy]$/i;

/**
 * Production requires explicitly configured, strong, distinct secrets. In
 * development/test, missing secrets are generated in memory so no secret is
 * hardcoded and a restart simply rotates the local signing keys.
 */
function resolveJwtSecrets(
  isProduction: boolean,
  errors: string[]
): { access: string; refresh: string } {
  const configuredAccess = process.env.JWT_SECRET?.trim();
  const configuredRefresh = process.env.JWT_REFRESH_SECRET?.trim();

  if (isProduction) {
    if (!configuredAccess || configuredAccess.length < MIN_JWT_SECRET_LENGTH) {
      errors.push(
        `JWT_SECRET is required in production and must be at least ${MIN_JWT_SECRET_LENGTH} characters.`
      );
    }
    if (!configuredRefresh || configuredRefresh.length < MIN_JWT_SECRET_LENGTH) {
      errors.push(
        `JWT_REFRESH_SECRET is required in production and must be at least ${MIN_JWT_SECRET_LENGTH} characters.`
      );
    }
    if (configuredAccess && configuredRefresh && configuredAccess === configuredRefresh) {
      errors.push('JWT_SECRET and JWT_REFRESH_SECRET must be different values.');
    }

    return {
      access: configuredAccess ?? '',
      refresh: configuredRefresh ?? '',
    };
  }

  const generatedAccess = randomBytes(32).toString('hex');
  const generatedRefresh = randomBytes(32).toString('hex');

  const access = configuredAccess || generatedAccess;
  const refresh =
    configuredRefresh && configuredRefresh !== configuredAccess
      ? configuredRefresh
      : generatedRefresh;

  return { access, refresh };
}

/**
 * Parses CORS_ORIGIN into an explicit allow-list. Wildcards are never accepted
 * in production, so production deployments must configure this variable.
 */
function parseCorsOrigins(
  rawValue: string | undefined,
  isProduction: boolean,
  errors: string[]
): string[] {
  const value = rawValue?.trim();

  if (!value) {
    if (isProduction) {
      errors.push('CORS_ORIGIN is required in production environment.');
      return [];
    }
    return [...DEVELOPMENT_CORS_ORIGINS];
  }

  const origins = value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    errors.push('CORS_ORIGIN must contain at least one origin.');
    return [];
  }

  for (const origin of origins) {
    if (origin === '*' || origin.includes('*')) {
      if (isProduction) {
        errors.push('CORS_ORIGIN cannot use wildcards in production. Provide explicit origins.');
      }
      continue;
    }

    try {
      const parsed = new URL(origin);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.push(`Invalid CORS_ORIGIN "${origin}". Only http(s) origins are supported.`);
      }
    } catch {
      errors.push(
        `Invalid CORS_ORIGIN "${origin}". Use a full origin such as https://app.example.com.`
      );
    }
  }

  return origins;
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

  // 2. Validate port — Railway sets PORT; local dev uses API_PORT; fallback 5000
  const rawPort = process.env.PORT ?? process.env.API_PORT ?? '5000';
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

  // 4. Validate CORS_ORIGIN
  const corsOrigin = parseCorsOrigins(process.env.CORS_ORIGIN, isProduction, errors);

  // 5. Validate JWT configuration
  const jwtSecrets = resolveJwtSecrets(isProduction, errors);
  const jwtAccessExpiresIn = process.env.JWT_ACCESS_EXPIRES_IN?.trim() || '15m';
  const jwtRefreshExpiresIn = process.env.JWT_REFRESH_EXPIRES_IN?.trim() || '7d';

  if (!TOKEN_EXPIRY_PATTERN.test(jwtAccessExpiresIn)) {
    errors.push(
      `Invalid JWT_ACCESS_EXPIRES_IN "${jwtAccessExpiresIn}". Use a value such as 15m, 1h, or 7d.`
    );
  }
  if (!TOKEN_EXPIRY_PATTERN.test(jwtRefreshExpiresIn)) {
    errors.push(
      `Invalid JWT_REFRESH_EXPIRES_IN "${jwtRefreshExpiresIn}". Use a value such as 15m, 1h, or 7d.`
    );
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
    corsOrigin: Object.freeze(corsOrigin),
    auth: Object.freeze({
      jwtSecret: jwtSecrets.access,
      jwtRefreshSecret: jwtSecrets.refresh,
      jwtAccessExpiresIn,
      jwtRefreshExpiresIn,
    }),
    integrations: Object.freeze({
      githubClientId: process.env.GITHUB_CLIENT_ID?.trim(),
      githubClientSecret: process.env.GITHUB_CLIENT_SECRET?.trim(),
      githubCallbackUrl:
        process.env.GITHUB_CALLBACK_URL?.trim() ||
        `http://localhost:${port}/api/v1/integrations/github/callback`,
      vercelClientId: process.env.VERCEL_CLIENT_ID?.trim(),
      vercelClientSecret: process.env.VERCEL_CLIENT_SECRET?.trim(),
      vercelCallbackUrl:
        process.env.VERCEL_CALLBACK_URL?.trim() ||
        `http://localhost:${port}/api/v1/integrations/vercel/callback`,
      encryptionKey: process.env.ENCRYPTION_KEY?.trim(),
      mobileScheme: process.env.MOBILE_DEEP_LINK_SCHEME?.trim() || 'deploai://',
    }),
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
