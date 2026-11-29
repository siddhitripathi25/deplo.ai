/**
 * src/services/monitoring.service.ts
 *
 * User-scoped monitored-website configuration and read APIs plus the internal
 * check recorder. The recorder is the only place that writes check results or
 * changes incident state; it is not exposed as an ordinary user endpoint.
 */

import {
  IncidentStatus as PrismaIncidentStatus,
  MonitoringStatus as PrismaMonitoringStatus,
  Prisma,
} from '@prisma/client';

import { prisma } from '../config/prisma';
import type {
  IncidentResponse,
  IncidentStatusValue,
  ListChecksQuery,
  ListIncidentsQuery,
  ListWebsitesQuery,
  MonitoringCheckResponse,
  MonitoringCheckStatus,
  MonitoringStatusValue,
  RecordMonitoringCheckInput,
  RecordMonitoringCheckResult,
  WebsiteDetailResponse,
  WebsiteSummaryResponse,
} from '../types/monitoring.types';
import { ApiError } from '../utils/ApiError';
import { buildPagination, parsePagination } from '../utils/pagination';
import { createAlertForEvent } from './alert.service';

const checkSelect = {
  id: true,
  monitoredWebsiteId: true,
  status: true,
  responseTime: true,
  statusCode: true,
  errorMessage: true,
  checkedAt: true,
} as const;

type CheckRecord = Prisma.MonitoringCheckGetPayload<{ select: typeof checkSelect }>;

function iso(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

function toCheckResponse(check: CheckRecord): MonitoringCheckResponse {
  return {
    id: check.id,
    monitoredWebsiteId: check.monitoredWebsiteId,
    status: check.status,
    responseTimeMs: check.responseTime,
    statusCode: check.statusCode,
    errorMessage: check.errorMessage,
    checkedAt: check.checkedAt.toISOString(),
  };
}

const websiteSelect = {
  id: true,
  projectId: true,
  url: true,
  displayName: true,
  status: true,
  isEnabled: true,
  checkIntervalSeconds: true,
  lastCheckedAt: true,
  createdAt: true,
  updatedAt: true,
  project: { select: { id: true, name: true } },
  checks: { orderBy: { checkedAt: 'desc' }, take: 1, select: checkSelect },
  incidents: {
    where: { status: PrismaIncidentStatus.open },
    select: { id: true },
  },
  _count: { select: { checks: true } },
} as const;

type WebsiteRecord = Prisma.MonitoredWebsiteGetPayload<{ select: typeof websiteSelect }>;

interface CheckGroup {
  monitoredWebsiteId: string;
  status: MonitoringStatusValue;
  count: number;
  averageResponseTime: number | null;
}

async function getCheckGroups(websiteIds: string[]): Promise<Map<string, CheckGroup[]>> {
  const grouped = await prisma.monitoringCheck.groupBy({
    by: ['monitoredWebsiteId', 'status'],
    where: { monitoredWebsiteId: { in: websiteIds } },
    _count: { _all: true },
    _avg: { responseTime: true },
  });

  const result = new Map<string, CheckGroup[]>();
  for (const group of grouped) {
    const entry: CheckGroup = {
      monitoredWebsiteId: group.monitoredWebsiteId,
      status: group.status,
      count: group._count._all,
      averageResponseTime: group._avg.responseTime,
    };
    result.set(entry.monitoredWebsiteId, [...(result.get(entry.monitoredWebsiteId) ?? []), entry]);
  }
  return result;
}

function toWebsiteSummary(
  website: WebsiteRecord,
  groups: CheckGroup[] | undefined
): WebsiteSummaryResponse {
  let successful = 0;
  let failed = 0;
  let weightedResponseTime = 0;
  let responseTimeSamples = 0;

  for (const group of groups ?? []) {
    if (group.status === 'up' || group.status === 'operational') {
      successful += group.count;
    } else if (group.status === 'down' || group.status === 'degraded') {
      failed += group.count;
    }
    if (group.averageResponseTime !== null) {
      weightedResponseTime += group.averageResponseTime * group.count;
      responseTimeSamples += group.count;
    }
  }

  const recorded = successful + failed;
  return {
    id: website.id,
    projectId: website.projectId,
    projectName: website.project.name,
    url: website.url,
    displayName: website.displayName ?? website.project.name,
    status: website.status,
    isEnabled: website.isEnabled,
    checkIntervalSeconds: website.checkIntervalSeconds,
    totalChecks: website._count.checks,
    upChecks: successful,
    downChecks: failed,
    uptimePercentage: recorded > 0 ? Math.round((successful / recorded) * 10000) / 100 : null,
    averageResponseTimeMs:
      responseTimeSamples > 0 ? Math.round(weightedResponseTime / responseTimeSamples) : null,
    lastCheckedAt: iso(website.lastCheckedAt),
    latestCheck: website.checks.length > 0 ? toCheckResponse(website.checks[0]) : null,
    openIncidentCount: website.incidents.length,
    createdAt: website.createdAt.toISOString(),
    updatedAt: website.updatedAt.toISOString(),
  };
}

async function assertWebsiteOwnership(userId: string, websiteId: string): Promise<void> {
  const website = await prisma.monitoredWebsite.findFirst({
    where: { id: websiteId, project: { userId } },
    select: { id: true },
  });
  if (!website) {
    throw ApiError.notFound('Monitored website not found');
  }
}

function buildWebsiteWhere(
  userId: string,
  query: ListWebsitesQuery
): Prisma.MonitoredWebsiteWhereInput {
  const search = query.search?.trim();
  return {
    project: { userId },
    ...(query.projectId ? { projectId: query.projectId } : {}),
    ...(query.status ? { status: query.status as PrismaMonitoringStatus } : {}),
    ...(query.isEnabled !== undefined ? { isEnabled: query.isEnabled } : {}),
    ...(search
      ? {
          OR: [
            { url: { contains: search, mode: 'insensitive' } },
            { displayName: { contains: search, mode: 'insensitive' } },
            { project: { name: { contains: search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };
}

export interface RegisterWebsiteInput {
  url: string;
  displayName?: string;
  checkIntervalSeconds?: number;
}

export interface UpdateWebsiteInput extends Partial<RegisterWebsiteInput> {
  isEnabled?: boolean;
}

export async function registerWebsite(
  userId: string,
  projectId: string,
  input: RegisterWebsiteInput
): Promise<WebsiteSummaryResponse> {
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
    select: { id: true },
  });
  if (!project) {
    throw ApiError.notFound('Project not found');
  }

  const url = new URL(input.url.trim()).toString();
  const existing = await prisma.monitoredWebsite.findFirst({
    where: { projectId, url },
    select: { id: true },
  });
  if (existing) {
    throw ApiError.conflict('This URL is already monitored for the project');
  }

  const created = await prisma.monitoredWebsite.create({
    data: {
      projectId,
      url,
      displayName: input.displayName?.trim() || new URL(url).hostname,
      status: PrismaMonitoringStatus.unknown,
      isEnabled: true,
      checkIntervalSeconds: input.checkIntervalSeconds ?? 300,
    },
    select: websiteSelect,
  });

  return toWebsiteSummary(created, []);
}

export async function listWebsites(
  userId: string,
  query: ListWebsitesQuery
): Promise<{
  websites: WebsiteSummaryResponse[];
  pagination: ReturnType<typeof buildPagination>;
}> {
  const { page, limit, skip } = parsePagination(query, 10);
  const where = buildWebsiteWhere(userId, query);
  const orderBy: Prisma.MonitoredWebsiteOrderByWithRelationInput[] = [
    { createdAt: query.sortOrder === 'asc' ? 'asc' : 'desc' },
    { id: 'asc' },
  ];

  const [websites, total] = await Promise.all([
    prisma.monitoredWebsite.findMany({ where, select: websiteSelect, orderBy, skip, take: limit }),
    prisma.monitoredWebsite.count({ where }),
  ]);
  const groups = await getCheckGroups(websites.map((website) => website.id));

  return {
    websites: websites.map((website) => toWebsiteSummary(website, groups.get(website.id))),
    pagination: buildPagination(total, page, limit),
  };
}

export async function getWebsiteDetails(
  userId: string,
  websiteId: string
): Promise<WebsiteDetailResponse> {
  await assertWebsiteOwnership(userId, websiteId);
  const website = await prisma.monitoredWebsite.findUnique({
    where: { id: websiteId },
    select: websiteSelect,
  });
  if (!website) {
    throw ApiError.notFound('Monitored website not found');
  }
  const groups = await getCheckGroups([websiteId]);
  return toWebsiteSummary(website, groups.get(websiteId));
}

export async function updateWebsite(
  userId: string,
  websiteId: string,
  input: UpdateWebsiteInput
): Promise<WebsiteSummaryResponse> {
  await assertWebsiteOwnership(userId, websiteId);

  if (input.url) {
    const url = new URL(input.url.trim()).toString();
    const existing = await prisma.monitoredWebsite.findFirst({
      where: { projectId: await getWebsiteProjectId(websiteId), url, id: { not: websiteId } },
      select: { id: true },
    });
    if (existing) {
      throw ApiError.conflict('This URL is already monitored for the project');
    }
    input.url = url;
  }

  const updated = await prisma.monitoredWebsite.update({
    where: { id: websiteId },
    data: {
      ...(input.url !== undefined ? { url: input.url } : {}),
      ...(input.displayName !== undefined ? { displayName: input.displayName.trim() } : {}),
      ...(input.isEnabled !== undefined ? { isEnabled: input.isEnabled } : {}),
      ...(input.checkIntervalSeconds !== undefined
        ? { checkIntervalSeconds: input.checkIntervalSeconds }
        : {}),
    },
    select: websiteSelect,
  });
  const groups = await getCheckGroups([websiteId]);
  return toWebsiteSummary(updated, groups.get(websiteId));
}

async function getWebsiteProjectId(websiteId: string): Promise<string> {
  const website = await prisma.monitoredWebsite.findUnique({
    where: { id: websiteId },
    select: { projectId: true },
  });
  if (!website) {
    throw ApiError.notFound('Monitored website not found');
  }
  return website.projectId;
}

export async function deleteWebsite(
  userId: string,
  websiteId: string
): Promise<{ websiteId: string }> {
  await assertWebsiteOwnership(userId, websiteId);
  await prisma.monitoredWebsite.delete({ where: { id: websiteId } });
  return { websiteId };
}

export async function listChecks(
  userId: string,
  websiteId: string,
  query: ListChecksQuery
): Promise<{
  checks: MonitoringCheckResponse[];
  pagination: ReturnType<typeof buildPagination>;
}> {
  await assertWebsiteOwnership(userId, websiteId);
  const { page, limit, skip } = parsePagination(query, 20);
  const where: Prisma.MonitoringCheckWhereInput = {
    monitoredWebsiteId: websiteId,
    ...(query.status ? { status: query.status as PrismaMonitoringStatus } : {}),
    ...(query.from || query.to
      ? {
          checkedAt: {
            ...(query.from ? { gte: new Date(query.from) } : {}),
            ...(query.to ? { lte: new Date(query.to) } : {}),
          },
        }
      : {}),
  };

  const [checks, total] = await Promise.all([
    prisma.monitoringCheck.findMany({
      where,
      select: checkSelect,
      orderBy: [{ checkedAt: 'desc' }, { id: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.monitoringCheck.count({ where }),
  ]);

  return {
    checks: checks.map(toCheckResponse),
    pagination: buildPagination(total, page, limit),
  };
}

function toIncidentResponse(incident: {
  id: string;
  monitoredWebsiteId: string;
  title: string;
  description: string | null;
  reason: string | null;
  status: IncidentStatusValue;
  startedAt: Date;
  resolvedAt: Date | null;
  durationSeconds: number | null;
  createdAt: Date;
}): IncidentResponse {
  return {
    id: incident.id,
    monitoredWebsiteId: incident.monitoredWebsiteId,
    title: incident.title,
    description: incident.description,
    reason: incident.reason,
    status: incident.status,
    startedAt: incident.startedAt.toISOString(),
    resolvedAt: iso(incident.resolvedAt),
    durationSeconds: incident.durationSeconds,
    createdAt: incident.createdAt.toISOString(),
  };
}

export async function listIncidents(
  userId: string,
  websiteId: string,
  query: ListIncidentsQuery
): Promise<{
  incidents: IncidentResponse[];
  pagination: ReturnType<typeof buildPagination>;
}> {
  await assertWebsiteOwnership(userId, websiteId);
  const { page, limit, skip } = parsePagination(query, 10);
  const where: Prisma.IncidentWhereInput = {
    monitoredWebsiteId: websiteId,
    ...(query.status ? { status: query.status as PrismaIncidentStatus } : {}),
  };

  const [incidents, total] = await Promise.all([
    prisma.incident.findMany({
      where,
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.incident.count({ where }),
  ]);

  return {
    incidents: incidents.map(toIncidentResponse),
    pagination: buildPagination(total, page, limit),
  };
}

/**
 * Internal-only recorder. It accepts a verified website ID, never a user ID,
 * and atomically stores the check, refreshes website status, and manages the
 * open incident. Alerts are generated after the transaction commits.
 */
export async function recordMonitoringCheck(
  input: RecordMonitoringCheckInput
): Promise<RecordMonitoringCheckResult> {
  const website = await prisma.monitoredWebsite.findUnique({
    where: { id: input.websiteId },
    select: {
      id: true,
      projectId: true,
      url: true,
      displayName: true,
      isEnabled: true,
      project: { select: { userId: true, name: true } },
    },
  });
  if (!website) {
    throw ApiError.notFound('Monitored website not found');
  }

  const checkedAt = input.checkedAt ? new Date(input.checkedAt) : new Date();
  const status: PrismaMonitoringStatus =
    input.status === 'up' ? PrismaMonitoringStatus.up : PrismaMonitoringStatus.down;
  const errorMessage = input.errorMessage?.trim() || null;

  const result = await prisma.$transaction(async (tx) => {
    const check = await tx.monitoringCheck.create({
      data: {
        monitoredWebsiteId: website.id,
        status,
        ...(input.statusCode !== undefined ? { statusCode: input.statusCode } : {}),
        ...(input.responseTimeMs !== undefined ? { responseTime: input.responseTimeMs } : {}),
        ...(errorMessage ? { errorMessage } : {}),
        checkedAt,
      },
      select: checkSelect,
    });

    await tx.monitoredWebsite.update({
      where: { id: website.id },
      data: { status, lastCheckedAt: checkedAt },
    });

    let incidentAction: RecordMonitoringCheckResult['incidentAction'] = 'none';
    let incidentId: string | null = null;

    if (input.status === 'down') {
      const open = await tx.incident.findFirst({
        where: { monitoredWebsiteId: website.id, status: PrismaIncidentStatus.open },
        orderBy: { startedAt: 'desc' },
        select: { id: true, description: true, reason: true },
      });
      if (open) {
        incidentId = open.id;
        if (errorMessage && open.reason !== errorMessage) {
          const description = `${website.url} is failing: ${errorMessage}`;
          await tx.incident.update({
            where: { id: open.id },
            data: { reason: errorMessage, description },
          });
        }
      } else {
        const description = errorMessage
          ? `${website.url} is failing: ${errorMessage}`
          : `${website.url} failed a monitoring check`;
        const incident = await tx.incident.create({
          data: {
            monitoredWebsiteId: website.id,
            title: `${website.displayName ?? website.project.name} is down`,
            description,
            reason: errorMessage,
            status: PrismaIncidentStatus.open,
            startedAt: checkedAt,
          },
          select: { id: true },
        });
        incidentId = incident.id;
        incidentAction = 'opened';
      }
    } else {
      const openIncidents = await tx.incident.findMany({
        where: { monitoredWebsiteId: website.id, status: PrismaIncidentStatus.open },
        select: { id: true, startedAt: true },
      });
      for (const incident of openIncidents) {
        const durationSeconds = Math.max(
          0,
          Math.round((checkedAt.getTime() - incident.startedAt.getTime()) / 1000)
        );
        await tx.incident.update({
          where: { id: incident.id },
          data: {
            status: PrismaIncidentStatus.resolved,
            resolvedAt: checkedAt,
            durationSeconds,
          },
        });
      }
      if (openIncidents.length > 0) {
        incidentId = openIncidents[0].id;
        incidentAction = 'resolved';
      }
    }

    return { check, incidentAction, incidentId };
  });

  let alertCreated = false;
  if (website.isEnabled) {
    const userId = website.project.userId;
    if (input.status === 'down' && result.incidentAction === 'opened') {
      alertCreated =
        (await createAlertForEvent({
          userId,
          category: 'website_down',
          severity: 'critical',
          title: 'Website is down',
          message: `${website.url} failed a monitoring check. ${errorMessage ?? 'No error detail was provided.'}`,
          projectId: website.projectId,
          incidentId: result.incidentId,
        })) !== null;
    } else if (input.status === 'up' && result.incidentAction === 'resolved') {
      alertCreated =
        (await createAlertForEvent({
          userId,
          category: 'website_recovered',
          severity: 'success',
          title: 'Website recovered',
          message: `${website.url} is responding again after a recorded outage.`,
          projectId: website.projectId,
          incidentId: result.incidentId,
        })) !== null;
    }
  }

  return {
    check: toCheckResponse(result.check),
    websiteStatus: status,
    incidentAction: result.incidentAction,
    incidentId: result.incidentId,
    alertCreated,
  };
}
