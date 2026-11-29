/**
 * apps/mobile/services/monitoringService.ts
 *
 * Authenticated monitoring API calls plus converters into the existing mobile
 * UI shapes. Nothing here invents checks, uptime, latency, or incidents.
 */

import type { ApiEnvelope } from '../types/auth';
import type {
  IncidentRecord,
  MonitoringCheckRecord,
  WebsiteDetail,
  WebsiteListData,
  WebsiteSummary,
  WebsiteUpdates,
  CheckListData,
  IncidentListData,
  ApiMonitoringStatus,
} from '../types/resources';
import type { MonitoringIncident, UptimeCheckPoint, WebsiteMonitor } from '../types/monitoring';
import { timeAgo } from '../utils';
import { apiRequest } from './apiClient';
import { apiErrorMessage, toQueryString, unwrapEnvelope } from './apiHelpers';

export interface WebsiteListResult {
  websites: WebsiteMonitor[];
  apiWebsites: WebsiteSummary[];
  pagination: WebsiteListData['pagination'];
}

export interface WebsiteDetailResult {
  detail: WebsiteDetail;
  monitor: WebsiteMonitor;
}

export interface MonitoringListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: ApiMonitoringStatus;
  isEnabled?: boolean;
  projectId?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CheckListParams {
  page?: number;
  limit?: number;
  status?: ApiMonitoringStatus;
  from?: string;
  to?: string;
}

export interface IncidentListParams {
  page?: number;
  limit?: number;
  status?: IncidentRecord['status'];
}

export interface RegisterWebsiteInput {
  url: string;
  displayName?: string;
  checkIntervalSeconds?: number;
}

function authHeaders(accessToken: string): Record<string, string> {
  return { Authorization: `Bearer ${accessToken}` };
}

/** API "up" is displayed with the existing "operational" UI status. */
export function toMonitorStatus(status: ApiMonitoringStatus): WebsiteMonitor['status'] {
  return status === 'up' ? 'operational' : status;
}

export function toUiWebsite(website: WebsiteSummary): WebsiteMonitor {
  const hasChecks = website.totalChecks > 0;
  const latestResponseTime = website.latestCheck?.responseTimeMs;
  const averageResponseTime = website.averageResponseTimeMs;
  return {
    id: website.id,
    projectId: website.projectId,
    name: website.displayName,
    url: website.url,
    status: toMonitorStatus(website.status),
    isEnabled: website.isEnabled,
    uptimePercentage: website.uptimePercentage ?? 0,
    currentResponseTimeMs: latestResponseTime ?? 0,
    averageResponseTimeMs: averageResponseTime ?? 0,
    lastChecked: website.lastCheckedAt ? timeAgo(website.lastCheckedAt) : 'Never checked',
    ...(website.latestCheck?.errorMessage
      ? { statusMessage: website.latestCheck.errorMessage }
      : {}),
    checkIntervalSeconds: website.checkIntervalSeconds,
    hasChecks,
    uptimeHistory: [],
    responseTimeHistory: [],
    incidents: [],
  };
}

export function toCheckPoint(check: MonitoringCheckRecord): UptimeCheckPoint {
  return {
    timestamp: check.checkedAt,
    status: toMonitorStatus(check.status),
    responseTimeMs: check.responseTimeMs ?? 0,
  };
}

export function toUiIncident(incident: IncidentRecord, websiteUrl?: string): MonitoringIncident {
  const durationSeconds = incident.durationSeconds;
  return {
    id: incident.id,
    title: incident.title,
    description: incident.reason ?? incident.description ?? 'No error detail was recorded.',
    status: incident.status,
    severity: incident.status === 'open' ? 'critical' : 'info',
    startedAt: incident.startedAt,
    ...(incident.resolvedAt ? { resolvedAt: incident.resolvedAt } : {}),
    ...(durationSeconds !== null
      ? {
          duration:
            durationSeconds >= 60 ? `${Math.round(durationSeconds / 60)}m` : `${durationSeconds}s`,
        }
      : {}),
    affectedComponent: websiteUrl ?? 'Monitored website',
  };
}

export const monitoringService = {
  async register(
    accessToken: string,
    projectId: string,
    input: RegisterWebsiteInput
  ): Promise<WebsiteSummary> {
    const response = await apiRequest<ApiEnvelope<WebsiteSummary>>(
      `/v1/projects/${projectId}/monitoring`,
      { method: 'POST', headers: authHeaders(accessToken), body: JSON.stringify(input) }
    );
    return unwrapEnvelope(response);
  },

  async list(accessToken: string, params: MonitoringListParams = {}): Promise<WebsiteListResult> {
    const query = toQueryString({
      page: params.page,
      limit: params.limit,
      search: params.search?.trim(),
      status: params.status,
      isEnabled: params.isEnabled,
      projectId: params.projectId,
      sortOrder: params.sortOrder,
    });
    const response = await apiRequest<ApiEnvelope<WebsiteListData>>(
      `/v1/monitoring/websites${query}`,
      {
        method: 'GET',
        headers: authHeaders(accessToken),
      }
    );
    const data = unwrapEnvelope(response);
    return {
      websites: data.websites.map(toUiWebsite),
      apiWebsites: data.websites,
      pagination: data.pagination,
    };
  },

  async getDetails(accessToken: string, websiteId: string): Promise<WebsiteDetailResult> {
    const response = await apiRequest<ApiEnvelope<WebsiteDetail>>(
      `/v1/monitoring/websites/${websiteId}`,
      { method: 'GET', headers: authHeaders(accessToken) }
    );
    const detail = unwrapEnvelope(response);
    return { detail, monitor: toUiWebsite(detail) };
  },

  async update(
    accessToken: string,
    websiteId: string,
    input: WebsiteUpdates
  ): Promise<WebsiteSummary> {
    const response = await apiRequest<ApiEnvelope<WebsiteSummary>>(
      `/v1/monitoring/websites/${websiteId}`,
      { method: 'PATCH', headers: authHeaders(accessToken), body: JSON.stringify(input) }
    );
    return unwrapEnvelope(response);
  },

  async remove(accessToken: string, websiteId: string): Promise<void> {
    await apiRequest<ApiEnvelope<{ websiteId: string }>>(`/v1/monitoring/websites/${websiteId}`, {
      method: 'DELETE',
      headers: authHeaders(accessToken),
    });
  },

  async listChecks(
    accessToken: string,
    websiteId: string,
    params: CheckListParams = {}
  ): Promise<CheckListData> {
    const query = toQueryString({
      page: params.page,
      limit: params.limit,
      status: params.status,
      from: params.from,
      to: params.to,
    });
    const response = await apiRequest<ApiEnvelope<CheckListData>>(
      `/v1/monitoring/websites/${websiteId}/checks${query}`,
      { method: 'GET', headers: authHeaders(accessToken) }
    );
    return unwrapEnvelope(response);
  },

  async listIncidents(
    accessToken: string,
    websiteId: string,
    params: IncidentListParams = {}
  ): Promise<IncidentListData> {
    const query = toQueryString({ page: params.page, limit: params.limit, status: params.status });
    const response = await apiRequest<ApiEnvelope<IncidentListData>>(
      `/v1/monitoring/websites/${websiteId}/incidents${query}`,
      { method: 'GET', headers: authHeaders(accessToken) }
    );
    return unwrapEnvelope(response);
  },
};

export { apiErrorMessage as monitoringErrorMessage };
