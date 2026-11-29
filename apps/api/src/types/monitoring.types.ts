/**
 * src/types/monitoring.types.ts
 *
 * Public DTOs for monitored websites, stored checks, incidents, and the
 * internal check-ingestion payload. No UI mock values are represented here.
 */

export type MonitoringStatusValue = 'up' | 'operational' | 'degraded' | 'down' | 'unknown';

export type IncidentStatusValue =
  'open' | 'resolved' | 'investigating' | 'identified' | 'monitoring';

export type MonitoringCheckStatus = 'up' | 'down';

export interface MonitoringCheckResponse {
  id: string;
  monitoredWebsiteId: string;
  status: MonitoringStatusValue;
  responseTimeMs: number | null;
  statusCode: number | null;
  errorMessage: string | null;
  checkedAt: string;
}

export interface WebsiteSummaryResponse {
  id: string;
  projectId: string;
  projectName: string;
  url: string;
  displayName: string;
  status: MonitoringStatusValue;
  isEnabled: boolean;
  checkIntervalSeconds: number;
  totalChecks: number;
  upChecks: number;
  downChecks: number;
  /** Derived only from stored checks; null until at least one check exists. */
  uptimePercentage: number | null;
  averageResponseTimeMs: number | null;
  lastCheckedAt: string | null;
  /** The most recently stored check; null until an ingestion has recorded one. */
  latestCheck: MonitoringCheckResponse | null;
  openIncidentCount: number;
  createdAt: string;
  updatedAt: string;
}

export type WebsiteDetailResponse = WebsiteSummaryResponse;

export interface IncidentResponse {
  id: string;
  monitoredWebsiteId: string;
  title: string;
  description: string | null;
  reason: string | null;
  status: IncidentStatusValue;
  startedAt: string;
  resolvedAt: string | null;
  durationSeconds: number | null;
  createdAt: string;
}

export interface ListWebsitesQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: MonitoringStatusValue;
  isEnabled?: boolean;
  projectId?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ListChecksQuery {
  page?: number;
  limit?: number;
  status?: MonitoringStatusValue;
  from?: string;
  to?: string;
}

export interface ListIncidentsQuery {
  page?: number;
  limit?: number;
  status?: IncidentStatusValue;
}

export interface RecordMonitoringCheckInput {
  websiteId: string;
  status: MonitoringCheckStatus;
  statusCode?: number;
  responseTimeMs?: number;
  errorMessage?: string;
  checkedAt?: string;
}

export interface RecordMonitoringCheckResult {
  check: MonitoringCheckResponse;
  websiteStatus: MonitoringStatusValue;
  incidentAction: 'none' | 'opened' | 'resolved';
  incidentId: string | null;
  alertCreated: boolean;
}
