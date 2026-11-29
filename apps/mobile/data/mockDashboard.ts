/**
 * apps/mobile/data/mockDashboard.ts
 *
 * Dashboard overview metrics and system health telemetry.
 */

import { DashboardMetrics, SystemHealth } from '../types/dashboard';

export const mockDashboardMetrics: DashboardMetrics = {
  totalProjects: 6,
  successfulDeployments: 124,
  failedDeployments: 3,
  websitesOnline: 5,
};

export const mockSystemHealth: SystemHealth = {
  status: 'degraded',
  statusText: '1 Website Down · 2 Degraded',
  websitesOnline: 5,
  websitesDown: 1,
  totalMonitored: 6,
};
