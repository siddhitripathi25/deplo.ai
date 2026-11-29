/**
 * apps/mobile/data/mockDashboard.ts
 *
 * Dashboard overview metrics and system health telemetry.
 */

import { DashboardMetrics, SystemHealth } from '../types/dashboard';

export const mockDashboardMetrics: DashboardMetrics = {
  totalProjects: 5,
  successfulDeployments: 124,
  failedDeployments: 3,
  websitesOnline: 5,
};

export const mockSystemHealth: SystemHealth = {
  status: 'operational',
  statusText: 'All Systems Operational',
  websitesOnline: 5,
  websitesDown: 0,
  totalMonitored: 5,
};
