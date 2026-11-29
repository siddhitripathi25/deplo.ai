/**
 * apps/mobile/data/mockDashboard.ts
 *
 * Dashboard overview metrics derived from the same mock sources used by the
 * Projects, Monitoring, and Deployment History screens. Deriving these values
 * prevents the dashboard from drifting away from the rest of the app.
 */

import { DashboardMetrics, SystemHealth } from '../types/dashboard';
import { mockDeployments } from './mockDeployments';
import { mockMonitoringSummary } from './mockMonitoring';
import { mockProjects } from './mockProjects';

const successfulDeployments = mockDeployments.filter(
  (deployment) => deployment.status === 'ready'
).length;

const failedDeployments = mockDeployments.filter(
  (deployment) => deployment.status === 'failed'
).length;

// "Online" includes degraded sites: they are still reachable.
const websitesOnline =
  mockMonitoringSummary.onlineWebsites + mockMonitoringSummary.degradedWebsites;

export const mockDashboardMetrics: DashboardMetrics = {
  totalProjects: mockProjects.length,
  successfulDeployments,
  failedDeployments,
  websitesOnline,
};

const downLabel =
  mockMonitoringSummary.downWebsites === 1 ? 'Website Down' : 'Websites Down';

export const mockSystemHealth: SystemHealth = {
  status: mockMonitoringSummary.downWebsites > 0 ? 'degraded' : 'operational',
  statusText: `${mockMonitoringSummary.downWebsites} ${downLabel} · ${mockMonitoringSummary.degradedWebsites} Degraded`,
  websitesOnline,
  websitesDown: mockMonitoringSummary.downWebsites,
  totalMonitored: mockMonitoringSummary.totalWebsites,
};
