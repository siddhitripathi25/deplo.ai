/**
 * src/controllers/user.controller.ts
 *
 * Authenticated current-user handlers. All data comes from services that use
 * explicit public-field selections.
 */

import { Request, Response } from 'express';

import {
  changeUserPassword,
  getCurrentUser,
  updateUserProfile,
} from '../services/user.service';
import { sendSuccess } from '../utils/apiResponse';

export async function getCurrentUserController(req: Request, res: Response): Promise<void> {
  const user = await getCurrentUser(req.authUser!.id);
  sendSuccess(res, user, 'Current user loaded');
}

export async function updateCurrentUser(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as { name?: string; avatarUrl?: string | null };
  const user = await updateUserProfile(req.authUser!.id, {
    name: body.name,
    avatarUrl: body.avatarUrl,
  });

  sendSuccess(res, user, 'Profile updated successfully');
}

export async function changeCurrentUserPassword(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as { currentPassword?: string; newPassword?: string };
  const result = await changeUserPassword(req.authUser!.id, {
    currentPassword: body.currentPassword ?? '',
    newPassword: body.newPassword ?? '',
  });

  sendSuccess(res, result, 'Password changed successfully');
}
