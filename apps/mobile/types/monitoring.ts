/**
 * apps/mobile/types/monitoring.ts
 *
 * Types for synthetic uptime monitoring, response time telemetry,
 * and incident tracking.
 */

export type MonitorStatus = 'operational' | 'degraded' | 'down' | 'unknown';

export interface UptimeCheckPoint {
  timestamp: string;
  status: MonitorStatus;
  responseTimeMs: number;
}

export type IncidentSeverity = 'critical' | 'warning' | 'info';

export type IncidentStatus = 'open' | 'resolved' | 'investigating' | 'identified' | 'monitoring';

export interface MonitoringIncident {
  id: string;
  title: string;
  description: string;
  status: IncidentStatus;
  severity: IncidentSeverity;
  startedAt: string;
  resolvedAt?: string;
  duration?: string;
  affectedComponent: string;
}

export interface ResponseTimePoint {
  timeLabel: string; // e.g. "00:00", "04:00"
  responseTimeMs: number;
}

export interface WebsiteMonitor {
  id: string;
  projectId: string;
  name: string;
  url: string;
  status: MonitorStatus;
  statusMessage?: string;
  /** Mirrors the API's `isEnabled` flag; disabled targets stay unpolled. */
  isEnabled: boolean;
  uptimePercentage: number;
  currentResponseTimeMs: number;
  averageResponseTimeMs: number;
  lastChecked: string;
  checkIntervalSeconds: number;
  /** False until the API has at least one stored check for this website. */
  hasChecks: boolean;
  sslStatus?: 'valid' | 'expiring_soon' | 'invalid';
  sslExpiresInDays?: number;
  uptimeHistory: UptimeCheckPoint[];
  responseTimeHistory: ResponseTimePoint[];
  incidents: MonitoringIncident[];
}

export interface MonitoringSummary {
  overallUptime: number;
  totalWebsites: number;
  onlineWebsites: number;
  degradedWebsites: number;
  downWebsites: number;
  averageResponseTimeMs: number;
}
