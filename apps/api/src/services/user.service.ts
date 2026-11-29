/**
 * src/services/user.service.ts
 *
 * Authentication and user-management business logic. Only explicitly selected
 * public fields are returned; password hashes, token versions, and refresh
 * sessions never leave this layer.
 */

import { Prisma, User } from '@prisma/client';

import { prisma } from '../config/prisma';
import {
  AuthResult,
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  SafeUser,
  UpdateProfileInput,
} from '../types/api';
import { ApiError } from '../utils/ApiError';
import { hashPassword, verifyPassword } from './password.service';
import {
  getRefreshTokenTtlMs,
  hashRefreshToken,
  issueAuthTokens,
  verifyRefreshToken,
} from './token.service';

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
} as const;

type SafeUserRecord = Pick<User, keyof typeof safeUserSelect>;

interface IssuedSession {
  tokenHash: string;
  expiresAt: Date;
  tokens: AuthResult['tokens'];
}

function toSafeUser(user: SafeUserRecord): SafeUser {
  return {
    id: user.id,
    name: user.name ?? '',
    email: user.email,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function issueSession(userId: string, tokenVersion: number): IssuedSession {
  const tokens = issueAuthTokens(userId, tokenVersion);
  return {
    tokens,
    tokenHash: hashRefreshToken(tokens.refreshToken),
    expiresAt: new Date(Date.now() + getRefreshTokenTtlMs()),
  };
}

async function persistSession(
  tx: Prisma.TransactionClient,
  userId: string,
  session: IssuedSession
): Promise<void> {
  await tx.refreshSession.create({
    data: {
      userId,
      tokenHash: session.tokenHash,
      expiresAt: session.expiresAt,
    },
  });
}

function isUniqueEmailError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const email = normalizeEmail(input.email);
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    throw ApiError.conflict('An account with that email already exists');
  }

  const passwordHash = await hashPassword(input.password);

  try {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: input.name.trim(),
          email,
          passwordHash,
        },
        select: safeUserSelect,
      });

      const session = issueSession(user.id, 0);
      await persistSession(tx, user.id, session);
      await tx.notificationPreference.create({ data: { userId: user.id } });

      return { user: toSafeUser(user), tokens: session.tokens };
    });
  } catch (error) {
    if (isUniqueEmailError(error)) {
      throw ApiError.conflict('An account with that email already exists');
    }
    throw error;
  }
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const email = normalizeEmail(input.email);
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      ...safeUserSelect,
      passwordHash: true,
      tokenVersion: true,
    },
  });

  const passwordMatches = await verifyPassword(input.password, user?.passwordHash ?? null);
  if (!user || !passwordMatches) {
    throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const session = issueSession(user.id, user.tokenVersion);
  await prisma.refreshSession.create({
    data: {
      userId: user.id,
      tokenHash: session.tokenHash,
      expiresAt: session.expiresAt,
    },
  });

  return { user: toSafeUser(user), tokens: session.tokens };
}

export async function refreshUserSession(refreshToken: string): Promise<AuthResult> {
  const payload = verifyRefreshToken(refreshToken);
  const tokenHash = hashRefreshToken(refreshToken);
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const session = await tx.refreshSession.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        revokedAt: true,
        user: {
          select: { ...safeUserSelect, tokenVersion: true },
        },
      },
    });

    const isUsable =
      session !== null &&
      session.revokedAt === null &&
      session.expiresAt > now &&
      session.userId === payload.sub &&
      session.user.tokenVersion === payload.ver;

    if (!session || !isUsable) {
      throw new ApiError(401, 'Refresh session is no longer valid', 'REFRESH_SESSION_INVALID');
    }

    // Conditional update makes rotation safe when two clients race with the
    // same refresh token: only one can replace it.
    const revoked = await tx.refreshSession.updateMany({
      where: { id: session.id, revokedAt: null },
      data: { revokedAt: now },
    });
    if (revoked.count !== 1) {
      throw new ApiError(401, 'Refresh session is no longer valid', 'REFRESH_SESSION_INVALID');
    }

    const nextSession = issueSession(session.userId, session.user.tokenVersion);
    await persistSession(tx, session.userId, nextSession);

    return { user: toSafeUser(session.user), tokens: nextSession.tokens };
  });
}

/**
 * Revokes the refresh session represented by the supplied token. An absent or
 * malformed token is ignored so logout is idempotent and never leaks whether a
 * token existed.
 */
export async function logoutUser(refreshToken?: string): Promise<void> {
  if (!refreshToken || refreshToken.trim().length === 0) {
    return;
  }

  await prisma.refreshSession.updateMany({
    where: {
      tokenHash: hashRefreshToken(refreshToken),
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });
}

/** Revokes every refresh session and invalidates all existing access tokens. */
export async function logoutAllUserSessions(userId: string): Promise<void> {
  const now = new Date();
  await prisma.$transaction([
    prisma.refreshSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
      select: { id: true },
    }),
  ]);
}

export async function getCurrentUser(userId: string): Promise<SafeUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: safeUserSelect,
  });

  if (!user) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  return toSafeUser(user);
}

export async function updateUserProfile(
  userId: string,
  input: UpdateProfileInput
): Promise<SafeUser> {
  const data: Prisma.UserUpdateInput = {};
  if (input.name !== undefined) {
    data.name = input.name.trim();
  }
  if (input.avatarUrl !== undefined) {
    data.avatarUrl = input.avatarUrl === null ? null : input.avatarUrl.trim();
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: safeUserSelect,
  });

  return toSafeUser(user);
}

export async function changeUserPassword(
  userId: string,
  input: ChangePasswordInput
): Promise<AuthResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...safeUserSelect,
      passwordHash: true,
      tokenVersion: true,
    },
  });

  if (!user) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const currentPasswordMatches = await verifyPassword(input.currentPassword, user.passwordHash);
  if (!currentPasswordMatches) {
    throw new ApiError(400, 'Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
  }

  const passwordHash = await hashPassword(input.newPassword);
  const nextTokenVersion = user.tokenVersion + 1;

  return prisma.$transaction(async (tx) => {
    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: { passwordHash, tokenVersion: nextTokenVersion },
      select: safeUserSelect,
    });

    await tx.refreshSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    const nextSession = issueSession(userId, nextTokenVersion);
    await persistSession(tx, userId, nextSession);

    return { user: toSafeUser(updatedUser), tokens: nextSession.tokens };
  });
}
