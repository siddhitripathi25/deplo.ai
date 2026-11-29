/**
 * src/services/token.service.ts
 *
 * JWT signing, verification, and refresh-token fingerprinting. Tokens are
 * signed with separate secrets and include a token version so the API can
 * invalidate all access tokens after a password change or logout-all.
 */

import { createHash, randomUUID } from 'crypto';
import jwt, { JsonWebTokenError, NotBeforeError, SignOptions, TokenExpiredError } from 'jsonwebtoken';

import { env } from '../config/env';
import { AuthTokens } from '../types/api';
import { ApiError } from '../utils/ApiError';

type TokenType = 'access' | 'refresh';

interface VerifiedTokenPayload {
  sub: string;
  type: TokenType;
  ver: number;
  jti: string;
}

function signToken(
  userId: string,
  tokenVersion: number,
  type: TokenType,
  secret: string,
  expiresIn: string
): string {
  const payload = {
    sub: userId,
    type,
    ver: tokenVersion,
    jti: randomUUID(),
  };

  return jwt.sign(payload, secret, {
    expiresIn: expiresIn as SignOptions['expiresIn'],
    issuer: 'deplo-ai-api',
    audience: 'deplo-ai-mobile',
  });
}

function verifyToken(token: string, secret: string, expectedType: TokenType): VerifiedTokenPayload {
  try {
    const decoded = jwt.verify(token, secret, {
      issuer: 'deplo-ai-api',
      audience: 'deplo-ai-mobile',
    });

    if (
      typeof decoded === 'string' ||
      typeof decoded.sub !== 'string' ||
      decoded.type !== expectedType ||
      typeof decoded.ver !== 'number' ||
      typeof decoded.jti !== 'string'
    ) {
      throw new ApiError(401, 'Invalid or expired token', 'INVALID_TOKEN');
    }

    return {
      sub: decoded.sub,
      type: expectedType,
      ver: decoded.ver,
      jti: decoded.jti,
    };
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof TokenExpiredError || error instanceof NotBeforeError) {
      throw new ApiError(401, 'Token has expired', 'TOKEN_EXPIRED');
    }
    if (error instanceof JsonWebTokenError) {
      throw new ApiError(401, 'Invalid or expired token', 'INVALID_TOKEN');
    }
    throw error;
  }
}

export function signAccessToken(userId: string, tokenVersion: number): string {
  return signToken(
    userId,
    tokenVersion,
    'access',
    env.auth.jwtSecret,
    env.auth.jwtAccessExpiresIn
  );
}

export function signRefreshToken(userId: string, tokenVersion: number): string {
  return signToken(
    userId,
    tokenVersion,
    'refresh',
    env.auth.jwtRefreshSecret,
    env.auth.jwtRefreshExpiresIn
  );
}

export function verifyAccessToken(token: string): VerifiedTokenPayload {
  return verifyToken(token, env.auth.jwtSecret, 'access');
}

export function verifyRefreshToken(token: string): VerifiedTokenPayload {
  return verifyToken(token, env.auth.jwtRefreshSecret, 'refresh');
}

/** SHA-256 fingerprint stored in RefreshSession. Raw tokens are never persisted. */
export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function issueAuthTokens(userId: string, tokenVersion: number): AuthTokens {
  return {
    accessToken: signAccessToken(userId, tokenVersion),
    refreshToken: signRefreshToken(userId, tokenVersion),
    tokenType: 'Bearer',
  };
}

/** Returns refresh-token lifetime in milliseconds for the session expiry column. */
export function getRefreshTokenTtlMs(): number {
  const match = env.auth.jwtRefreshExpiresIn.match(/^(\d+)([smhdwy])?$/i);
  if (!match) {
    return 7 * 24 * 60 * 60 * 1000;
  }

  const amount = Number(match[1]);
  const unit = (match[2] ?? 's').toLowerCase();
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
    w: 7 * 24 * 60 * 60 * 1000,
    y: 365 * 24 * 60 * 60 * 1000,
  };

  return amount * multipliers[unit];
}
