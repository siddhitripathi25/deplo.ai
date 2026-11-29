/**
 * src/services/oauthState.service.ts
 *
 * Manages secure random OAuth state tokens with expiration and single-use consumption.
 * Defends against CSRF and state replay attacks.
 */

import { randomBytes } from 'crypto';

import { prisma } from '../config/prisma';
import { ApiError } from '../utils/ApiError';

const STATE_TTL_MINUTES = 10;

export async function createOAuthState(
  userId: string,
  provider: 'github' | 'vercel'
): Promise<string> {
  // Generate high-entropy cryptographically secure random token
  const state = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + STATE_TTL_MINUTES * 60 * 1000);

  // Clean up any stale states for this user and provider
  await prisma.oAuthState.deleteMany({
    where: {
      userId,
      provider,
    },
  });

  await prisma.oAuthState.create({
    data: {
      userId,
      provider,
      state,
      expiresAt,
    },
  });

  return state;
}

export async function consumeOAuthState(
  state: string,
  provider: 'github' | 'vercel'
): Promise<string> {
  const record = await prisma.oAuthState.findUnique({
    where: { state },
  });

  if (!record || record.provider !== provider) {
    throw new ApiError(400, 'Invalid or expired OAuth state parameter', 'INVALID_OAUTH_STATE');
  }

  // Delete immediately so state cannot be reused (single-use)
  await prisma.oAuthState.delete({
    where: { id: record.id },
  });

  if (record.expiresAt.getTime() < Date.now()) {
    throw new ApiError(
      400,
      'OAuth authorization session expired. Please try again.',
      'OAUTH_STATE_EXPIRED'
    );
  }

  return record.userId;
}
