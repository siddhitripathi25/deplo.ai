/**
 * apps/mobile/types/auth.ts
 *
 * Types for the authenticated deplo.ai API. These mirror only the public
 * fields returned by the backend; password hashes and refresh sessions are
 * never transported to the client.
 */

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
}

export interface AuthSession {
  user: AuthUser;
  tokens: AuthTokens;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  code?: string;
  data?: T;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface UpdateProfileInput {
  name?: string;
  avatarUrl?: string | null;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface LogoutResult {
  refreshSessionRevoked?: boolean;
  refreshSessionsRevoked?: boolean;
  accessTokensInvalidated?: boolean;
}
