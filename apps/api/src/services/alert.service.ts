/**
 * src/services/alert.service.ts
 *
 * Reusable in-app alert generation and user-scoped alert queries. Alerts are
 * stored in PostgreSQL only; no push provider is contacted in this phase.
 * This module imports no other feature service, so callers (deployments and
 * monitoring) can import it without creating a dependency cycle.
 */

import {
  AlertCategory as PrismaAlertCategory,
  AlertSeverity as PrismaAlertSeverity,
  Prisma,
} from '@prisma/client';

import { prisma } from '../config/prisma';
import type {
  AlertCategoryValue,
  AlertEventInput,
  AlertResponse,
  AlertSeverityValue,
  ListAlertsQuery,
} from '../types/alert.types';
import { ApiError } from '../utils/ApiError';
import { buildPagination, parsePagination } from '../utils/pagination';
import { getOrCreatePreferences } from './notificationPreferences.service';

const DEDUPLICATION_WINDOW_MS = 15 * 60 * 1000;

const alertSelect = {
  id: true,
  title: true,
  message: true,
  category: true,
  severity: true,
  isRead: true,
  createdAt: true,
  projectId: true,
  deploymentId: true,
  incidentId: true,
  project: { select: { name: true } },
  incident: {
    select: {
      monitoredWebsite: { select: { id: true, url: true } },
    },
  },
} as const;

type AlertRecord = Prisma.AlertGetPayload<{ select: typeof alertSelect }>;

function toAlertResponse(alert: AlertRecord): AlertResponse {
  return {
    id: alert.id,
    title: alert.title,
    message: alert.message,
    category: alert.category,
    severity: alert.severity,
    isRead: alert.isRead,
    createdAt: alert.createdAt.toISOString(),
    projectId: alert.projectId,
    projectName: alert.project?.name ?? null,
    deploymentId: alert.deploymentId,
    incidentId: alert.incidentId,
    websiteId: alert.incident?.monitoredWebsite?.id ?? null,
    targetUrl: alert.incident?.monitoredWebsite?.url ?? null,
  };
}

function preferenceForCategory(
  category: AlertCategoryValue
): 'deploymentSuccess' | 'deploymentFailure' | 'websiteDown' | 'websiteRecovered' | null {
  switch (category) {
    case 'deployment_success':
      return 'deploymentSuccess';
    case 'deployment_failure':
    case 'deployments':
      return 'deploymentFailure';
    case 'website_down':
    case 'monitoring':
      return 'websiteDown';
    case 'website_recovered':
      return 'websiteRecovered';
    default:
      return null;
  }
}

/**
 * Creates an in-app alert if the user's preferences allow it and an equivalent
 * alert was not already created recently. Returns null when suppressed.
 */
export async function createAlertForEvent(input: AlertEventInput): Promise<AlertResponse | null> {
  const preferences = await getOrCreatePreferences(input.userId);
  if (!preferences.pushEnabled) {
    return null;
  }
  const categoryPreference = preferenceForCategory(input.category);
  if (categoryPreference && !preferences[categoryPreference]) {
    return null;
  }

  const since = new Date(Date.now() - DEDUPLICATION_WINDOW_MS);
  const created = await prisma.$transaction(async (tx) => {
    const duplicate = await tx.alert.findFirst({
      where: {
        userId: input.userId,
        category: input.category as PrismaAlertCategory,
        title: input.title,
        projectId: input.projectId ?? null,
        deploymentId: input.deploymentId ?? null,
        incidentId: input.incidentId ?? null,
        createdAt: { gte: since },
      },
      select: { id: true },
    });
    if (duplicate) {
      return null;
    }

    return tx.alert.create({
      data: {
        userId: input.userId,
        category: input.category as PrismaAlertCategory,
        severity: input.severity as PrismaAlertSeverity,
        title: input.title,
        message: input.message,
        ...(input.projectId ? { projectId: input.projectId } : {}),
        ...(input.deploymentId ? { deploymentId: input.deploymentId } : {}),
        ...(input.incidentId ? { incidentId: input.incidentId } : {}),
      },
      select: alertSelect,
    });
  });

  return created ? toAlertResponse(created) : null;
}

export async function listAlerts(
  userId: string,
  query: ListAlertsQuery
): Promise<{
  alerts: AlertResponse[];
  pagination: ReturnType<typeof buildPagination>;
  unreadCount: number;
}> {
  const { page, limit, skip } = parsePagination(query, 10);
  let categoryFilter: Prisma.AlertWhereInput = {};
  if (query.category === 'deployments') {
    categoryFilter = {
      category: {
        in: ['deployments', 'deployment_success', 'deployment_failure'] as PrismaAlertCategory[],
      },
    };
  } else if (query.category === 'monitoring') {
    categoryFilter = {
      category: {
        in: ['monitoring', 'website_down', 'website_recovered'] as PrismaAlertCategory[],
      },
    };
  } else if (query.category) {
    categoryFilter = { category: query.category as PrismaAlertCategory };
  }

  const where: Prisma.AlertWhereInput = {
    userId,
    ...categoryFilter,
    ...(query.severity ? { severity: query.severity as PrismaAlertSeverity } : {}),
    ...(query.isRead !== undefined ? { isRead: query.isRead } : {}),
  };

  const [alerts, total, unreadCount] = await Promise.all([
    prisma.alert.findMany({
      where,
      select: alertSelect,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.alert.count({ where }),
    prisma.alert.count({ where: { userId, isRead: false } }),
  ]);

  return {
    alerts: alerts.map(toAlertResponse),
    pagination: buildPagination(total, page, limit),
    unreadCount,
  };
}

export async function getUnreadAlertCount(userId: string): Promise<number> {
  return prisma.alert.count({ where: { userId, isRead: false } });
}

export async function markAlertAsRead(
  userId: string,
  alertId: string
): Promise<{ alertId: string; unreadCount: number }> {
  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.alert.updateMany({
      where: { id: alertId, userId },
      data: { isRead: true },
    });
    if (updated.count === 0) {
      throw ApiError.notFound('Alert not found');
    }
    return tx.alert.count({ where: { userId, isRead: false } });
  });
  return { alertId, unreadCount: result };
}

export async function markAllAlertsAsRead(
  userId: string
): Promise<{ updated: number; unreadCount: number }> {
  const updated = await prisma.alert.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  return { updated: updated.count, unreadCount: 0 };
}
