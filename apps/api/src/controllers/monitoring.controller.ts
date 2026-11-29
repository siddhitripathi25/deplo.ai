/**
 * src/controllers/monitoring.controller.ts
 *
 * HTTP handlers for monitored websites, check history, incidents, and the
 * secret-protected internal check recorder.
 */

import { Request, Response } from 'express';

import {
  deleteWebsite,
  getWebsiteDetails,
  listChecks,
  listIncidents,
  listWebsites,
  recordMonitoringCheck,
  registerWebsite,
  updateWebsite,
} from '../services/monitoring.service';
import type {
  IncidentStatusValue,
  MonitoringStatusValue,
  RecordMonitoringCheckInput,
} from '../types/monitoring.types';
import { sendSuccess } from '../utils/apiResponse';
import { parseSortOrder } from '../utils/pagination';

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

function queryBoolean(value: unknown): boolean | undefined {
  const raw = queryString(value);
  return raw === 'true' ? true : raw === 'false' ? false : undefined;
}

function pathParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

export async function registerWebsiteController(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const website = await registerWebsite(req.authUser!.id, pathParam(req.params.projectId), {
    url: String(body.url),
    ...(typeof body.displayName === 'string' ? { displayName: body.displayName } : {}),
    ...(body.checkIntervalSeconds !== undefined
      ? { checkIntervalSeconds: Number(body.checkIntervalSeconds) }
      : {}),
  });
  sendSuccess(res, website, 'Website registered for monitoring (no checks recorded yet)', 201);
}

export async function listWebsitesController(req: Request, res: Response): Promise<void> {
  const query = (req.query ?? {}) as Record<string, unknown>;
  const result = await listWebsites(req.authUser!.id, {
    page: queryInteger(query.page, 1),
    limit: queryInteger(query.limit, 10),
    search: queryString(query.search)?.trim(),
    status: queryString(query.status) as MonitoringStatusValue | undefined,
    isEnabled: queryBoolean(query.isEnabled),
    projectId: queryString(query.projectId),
    sortOrder: parseSortOrder(query.sortOrder),
  });
  sendSuccess(res, result, 'Monitored websites retrieved successfully');
}

export async function getWebsiteController(req: Request, res: Response): Promise<void> {
  const website = await getWebsiteDetails(req.authUser!.id, pathParam(req.params.websiteId));
  sendSuccess(res, website, 'Monitored website retrieved successfully');
}

export async function updateWebsiteController(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const website = await updateWebsite(req.authUser!.id, pathParam(req.params.websiteId), {
    ...(typeof body.url === 'string' ? { url: body.url } : {}),
    ...(typeof body.displayName === 'string' ? { displayName: body.displayName } : {}),
    ...(typeof body.isEnabled === 'boolean' ? { isEnabled: body.isEnabled } : {}),
    ...(body.checkIntervalSeconds !== undefined
      ? { checkIntervalSeconds: Number(body.checkIntervalSeconds) }
      : {}),
  });
  sendSuccess(res, website, 'Monitoring configuration updated successfully');
}

export async function deleteWebsiteController(req: Request, res: Response): Promise<void> {
  const result = await deleteWebsite(req.authUser!.id, pathParam(req.params.websiteId));
  sendSuccess(res, result, 'Monitored website deleted successfully');
}

export async function listChecksController(req: Request, res: Response): Promise<void> {
  const query = (req.query ?? {}) as Record<string, unknown>;
  const result = await listChecks(req.authUser!.id, pathParam(req.params.websiteId), {
    page: queryInteger(query.page, 1),
    limit: queryInteger(query.limit, 20),
    status: queryString(query.status) as MonitoringStatusValue | undefined,
    from: queryString(query.from),
    to: queryString(query.to),
  });
  sendSuccess(res, result, 'Monitoring checks retrieved successfully');
}

export async function listIncidentsController(req: Request, res: Response): Promise<void> {
  const query = (req.query ?? {}) as Record<string, unknown>;
  const result = await listIncidents(req.authUser!.id, pathParam(req.params.websiteId), {
    page: queryInteger(query.page, 1),
    limit: queryInteger(query.limit, 10),
    status: queryString(query.status) as IncidentStatusValue | undefined,
  });
  sendSuccess(res, result, 'Incidents retrieved successfully');
}

export async function recordCheckController(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const input: RecordMonitoringCheckInput = {
    websiteId: String(body.websiteId),
    status: body.status as RecordMonitoringCheckInput['status'],
    ...(body.statusCode !== undefined ? { statusCode: Number(body.statusCode) } : {}),
    ...(body.responseTimeMs !== undefined ? { responseTimeMs: Number(body.responseTimeMs) } : {}),
    ...(typeof body.errorMessage === 'string' ? { errorMessage: body.errorMessage } : {}),
    ...(typeof body.checkedAt === 'string' ? { checkedAt: body.checkedAt } : {}),
  };
  const result = await recordMonitoringCheck(input);
  sendSuccess(res, result, 'Monitoring check recorded (internal ingestion endpoint)', 201);
}
