/**
 * apps/mobile/services/authService.ts
 *
 * Reusable API calls for registration, login, refresh, logout, and the
 * current-user endpoints. This module never stores tokens itself; the auth
 * context owns token state and calls the SecureStore adapter.
 */

import { ApiError as ApiClientError, apiRequest } from './apiClient';
import {
  AuthSession,
  ApiEnvelope,
  ChangePasswordInput,
  LoginInput,
  LogoutResult,
  RegisterInput,
  UpdateProfileInput,
  AuthUser,
} from '../types/auth';

function unwrap<T>(envelope: ApiEnvelope<T>): T {
  if (!envelope || envelope.success !== true || envelope.data === undefined) {
    throw new Error(envelope?.message || 'The API returned an unexpected response.');
  }
  return envelope.data;
}

/** Converts API failures into short, user-safe messages. */
export function authErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    const body = error.responseBody as { message?: unknown; code?: unknown } | undefined;
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    return (message || error.message || 'The request could not be completed.').slice(0, 240);
  }
  if (error instanceof Error) {
    return error.message.slice(0, 240);
  }
  return 'The request could not be completed.';
}

export const authService = {
  async register(input: RegisterInput): Promise<AuthSession> {
    const response = await apiRequest<ApiEnvelope<AuthSession>>('/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return unwrap(response);
  },

  async login(input: LoginInput): Promise<AuthSession> {
    const response = await apiRequest<ApiEnvelope<AuthSession>>('/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return unwrap(response);
  },

  async refresh(refreshToken: string): Promise<AuthSession> {
    const response = await apiRequest<ApiEnvelope<AuthSession>>('/v1/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
    return unwrap(response);
  },

  async logout(refreshToken: string): Promise<LogoutResult> {
    const response = await apiRequest<ApiEnvelope<LogoutResult>>('/v1/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
    return unwrap(response);
  },

  async logoutAll(accessToken: string): Promise<LogoutResult> {
    const response = await apiRequest<ApiEnvelope<LogoutResult>>('/v1/auth/logout-all', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return unwrap(response);
  },

  async getCurrentUser(accessToken: string): Promise<AuthUser> {
    const response = await apiRequest<ApiEnvelope<AuthUser>>('/v1/users/me', {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return unwrap(response);
  },

  async updateProfile(accessToken: string, input: UpdateProfileInput): Promise<AuthUser> {
    const response = await apiRequest<ApiEnvelope<AuthUser>>('/v1/users/me', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify(input),
    });
    return unwrap(response);
  },

  async changePassword(accessToken: string, input: ChangePasswordInput): Promise<AuthSession> {
    const response = await apiRequest<ApiEnvelope<AuthSession>>('/v1/users/me/password', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify(input),
    });
    return unwrap(response);
  },
};
