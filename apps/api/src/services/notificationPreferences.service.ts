/**
 * src/services/notificationPreferences.service.ts
 *
 * Per-user notification preferences. A default row is created for users who
 * do not have one yet, including users registered before this phase.
 */

import { Prisma } from '@prisma/client';

import { prisma } from '../config/prisma';
import type {
  NotificationPreferencesInput,
  NotificationPreferencesResponse,
} from '../types/alert.types';

function toResponse(preferences: {
  userId: string;
  pushEnabled: boolean;
  deploymentSuccess: boolean;
  deploymentFailure: boolean;
  websiteDown: boolean;
  websiteRecovered: boolean;
  createdAt: Date;
  updatedAt: Date;
}): NotificationPreferencesResponse {
  return {
    userId: preferences.userId,
    pushEnabled: preferences.pushEnabled,
    deploymentSuccess: preferences.deploymentSuccess,
    deploymentFailure: preferences.deploymentFailure,
    websiteDown: preferences.websiteDown,
    websiteRecovered: preferences.websiteRecovered,
    createdAt: preferences.createdAt.toISOString(),
    updatedAt: preferences.updatedAt.toISOString(),
  };
}

export async function getOrCreatePreferences(
  userId: string
): Promise<NotificationPreferencesResponse> {
  const existing = await prisma.notificationPreference.findUnique({ where: { userId } });
  if (existing) {
    return toResponse(existing);
  }

  try {
    const created = await prisma.notificationPreference.create({ data: { userId } });
    return toResponse(created);
  } catch (error) {
    // Concurrent first reads can race on the unique userId constraint.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const raced = await prisma.notificationPreference.findUnique({ where: { userId } });
      if (raced) {
        return toResponse(raced);
      }
    }
    throw error;
  }
}

export async function updatePreferences(
  userId: string,
  input: NotificationPreferencesInput
): Promise<NotificationPreferencesResponse> {
  await getOrCreatePreferences(userId);
  const updated = await prisma.notificationPreference.update({
    where: { userId },
    data: {
      ...(input.pushEnabled !== undefined ? { pushEnabled: input.pushEnabled } : {}),
      ...(input.deploymentSuccess !== undefined
        ? { deploymentSuccess: input.deploymentSuccess }
        : {}),
      ...(input.deploymentFailure !== undefined
        ? { deploymentFailure: input.deploymentFailure }
        : {}),
      ...(input.websiteDown !== undefined ? { websiteDown: input.websiteDown } : {}),
      ...(input.websiteRecovered !== undefined ? { websiteRecovered: input.websiteRecovered } : {}),
    },
  });
  return toResponse(updated);
}
