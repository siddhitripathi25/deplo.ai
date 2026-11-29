/**
 * src/controllers/alert.controller.ts
 *
 * HTTP handlers for user-scoped in-app alerts.
 */

import { Request, Response } from 'express';

import {
  getUnreadAlertCount,
  listAlerts,
  markAlertAsRead,
  markAllAlertsAsRead,
} from '../services/alert.service';
import type { AlertCategoryValue, AlertSeverityValue } from '../types/alert.types';
import { sendSuccess } from '../utils/apiResponse';

function queryString(value: unknown): string | undefined {
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === 'string' && value[0].length > 0) {
    return value[0];
  }
  return undefined;
}

function queryInteger(value: unknown, fallback: number): number {
  const raw = queryString(value);
  if (!raw) {
    return fallback;
  }
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function pathParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

export async function listAlertsController(req: Request, res: Response): Promise<void> {
  const query = (req.query ?? {}) as Record<string, unknown>;
  const isRead = queryString(query.isRead);
  const result = await listAlerts(req.authUser!.id, {
    page: queryInteger(query.page, 1),
    limit: queryInteger(query.limit, 10),
    category: queryString(query.category) as AlertCategoryValue | undefined,
    severity: queryString(query.severity) as AlertSeverityValue | undefined,
    ...(isRead === 'true' || isRead === 'false' ? { isRead: isRead === 'true' } : {}),
  });
  sendSuccess(res, result, 'Alerts retrieved successfully');
}

export async function getUnreadCountController(req: Request, res: Response): Promise<void> {
  const count = await getUnreadAlertCount(req.authUser!.id);
  sendSuccess(res, { count }, 'Unread alert count retrieved successfully');
}

export async function markAlertReadController(req: Request, res: Response): Promise<void> {
  const result = await markAlertAsRead(req.authUser!.id, pathParam(req.params.alertId));
  sendSuccess(res, result, 'Alert marked as read');
}

export async function markAllAlertsReadController(req: Request, res: Response): Promise<void> {
  const result = await markAllAlertsAsRead(req.authUser!.id);
  sendSuccess(res, result, 'All alerts marked as read');
}
