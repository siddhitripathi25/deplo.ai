/**
 * src/controllers/auth.controller.ts
 *
 * HTTP handlers for registration, login, token refresh, and logout. Password
 * values and raw tokens are passed only into services and never echoed back.
 */

import { Request, Response } from 'express';

import {
  loginUser,
  logoutAllUserSessions,
  logoutUser,
  refreshUserSession,
  registerUser,
} from '../services/user.service';
import { sendSuccess } from '../utils/apiResponse';

function stringBody(req: Request): Record<string, string | undefined> {
  return (req.body ?? {}) as Record<string, string | undefined>;
}

export async function register(_req: Request, res: Response): Promise<void> {
  const body = stringBody(_req);
  const result = await registerUser({
    name: body.name ?? '',
    email: body.email ?? '',
    password: body.password ?? '',
  });

  sendSuccess(res, result, 'Account created successfully', 201);
}

export async function login(req: Request, res: Response): Promise<void> {
  const body = stringBody(req);
  const result = await loginUser({
    email: body.email ?? '',
    password: body.password ?? '',
  });

  sendSuccess(res, result, 'Signed in successfully');
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const body = stringBody(req);
  const result = await refreshUserSession(body.refreshToken ?? '');

  sendSuccess(res, result, 'Access token refreshed');
}

export async function logout(req: Request, res: Response): Promise<void> {
  await logoutUser(stringBody(req).refreshToken);

  // The access token remains valid until its short expiry. Only the refresh
  // session is revoked; use /auth/logout-all to invalidate access tokens too.
  sendSuccess(res, { refreshSessionRevoked: true }, 'Signed out successfully');
}

export async function logoutAll(req: Request, res: Response): Promise<void> {
  await logoutAllUserSessions(req.authUser!.id);

  sendSuccess(
    res,
    { refreshSessionsRevoked: true, accessTokensInvalidated: true },
    'All sessions signed out successfully'
  );
}
