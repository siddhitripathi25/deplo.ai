/**
 * apps/mobile/types/dashboard.ts
 *
 * Dashboard metrics and system telemetry types.
 */

export interface DashboardMetrics {
  totalProjects: number;
  successfulDeployments: number;
  failedDeployments: number;
  websitesOnline: number;
}

export type SystemHealthStatus = 'operational' | 'degraded' | 'incident';

export interface SystemHealth {
  status: SystemHealthStatus;
  statusText: string;
  websitesOnline: number;
  websitesDown: number;
  totalMonitored: number;
}
