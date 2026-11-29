/**
 * src/controllers/notificationPreferences.controller.ts
 *
 * HTTP handlers for the authenticated user's notification preferences.
 */

import { Request, Response } from 'express';

import {
  getOrCreatePreferences,
  updatePreferences,
} from '../services/notificationPreferences.service';
import type { NotificationPreferencesInput } from '../types/alert.types';
import { sendSuccess } from '../utils/apiResponse';

export async function getPreferencesController(req: Request, res: Response): Promise<void> {
  const preferences = await getOrCreatePreferences(req.authUser!.id);
  sendSuccess(res, preferences, 'Notification preferences retrieved successfully');
}

export async function updatePreferencesController(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const input: NotificationPreferencesInput = {};
  for (const field of [
    'pushEnabled',
    'deploymentSuccess',
    'deploymentFailure',
    'websiteDown',
    'websiteRecovered',
  ] as const) {
    if (typeof body[field] === 'boolean') {
      input[field] = body[field] as boolean;
    }
  }
  const preferences = await updatePreferences(req.authUser!.id, input);
  sendSuccess(res, preferences, 'Notification preferences saved successfully');
}
