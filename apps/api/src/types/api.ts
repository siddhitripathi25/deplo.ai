/** Shared API response and health-check types. */

export type DatabaseStatus = 'connected' | 'unavailable';
export type ApiEnvironment = 'development' | 'production' | 'test';

export interface HealthData {
  api: 'available';
  environment: ApiEnvironment;
  database: DatabaseStatus;
  timestamp: string;
}

/** Public user fields. Password hashes, token versions, and sessions never appear here. */
export interface SafeUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Identity attached to authenticated requests by the auth middleware. */
export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
}

export interface AuthResult {
  user: SafeUser;
  tokens: AuthTokens;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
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
