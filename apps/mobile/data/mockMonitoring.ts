/**
 * apps/mobile/data/mockMonitoring.ts
 *
 * Realistic mock data simulating synthetic website uptime checks,
 * response time metrics, and incident histories.
 *
 * NOTE: This is simulated data for UI/UX evaluation and does NOT
 * execute live HTTP requests. Real network polling will be connected
 * through backend workers in later phases.
 */

import {
  MonitoringSummary,
  ResponseTimePoint,
  UptimeCheckPoint,
  WebsiteMonitor,
} from '../types/monitoring';

function generateUptimeHistory(
  pattern: 'perfect' | 'intermittent' | 'currently_down' | 'degraded'
): UptimeCheckPoint[] {
  const points: UptimeCheckPoint[] = [];
  const count = 30;

  for (let i = 0; i < count; i++) {
    const timestamp = new Date(Date.now() - (count - i) * 60 * 1000 * 5).toISOString();

    if (pattern === 'perfect') {
      points.push({
        timestamp,
        status: 'operational',
        responseTimeMs: Math.floor(25 + Math.random() * 20),
      });
    } else if (pattern === 'currently_down') {
      // Last 4 checks are down
      const isDown = i >= count - 4;
      points.push({
        timestamp,
        status: isDown ? 'down' : 'operational',
        responseTimeMs: isDown ? 0 : Math.floor(40 + Math.random() * 25),
      });
    } else if (pattern === 'degraded') {
      // Periodic degraded checks
      const isDegraded = i >= count - 6 || i === 12 || i === 13;
      points.push({
        timestamp,
        status: isDegraded ? 'degraded' : 'operational',
        responseTimeMs: isDegraded
          ? Math.floor(280 + Math.random() * 80)
          : Math.floor(45 + Math.random() * 25),
      });
    } else {
      // Intermittent failure in middle
      const isFailing = i >= 14 && i <= 16;
      points.push({
        timestamp,
        status: isFailing ? 'down' : 'operational',
        responseTimeMs: isFailing ? 0 : Math.floor(30 + Math.random() * 30),
      });
    }
  }

  return points;
}

const deploDashboardResponseTimes: ResponseTimePoint[] = [
  { timeLabel: '00:00', responseTimeMs: 44 },
  { timeLabel: '02:00', responseTimeMs: 41 },
  { timeLabel: '04:00', responseTimeMs: 38 },
  { timeLabel: '06:00', responseTimeMs: 40 },
  { timeLabel: '08:00', responseTimeMs: 52 },
  { timeLabel: '10:00', responseTimeMs: 49 },
  { timeLabel: '12:00', responseTimeMs: 47 },
  { timeLabel: '14:00', responseTimeMs: 43 },
  { timeLabel: '16:00', responseTimeMs: 45 },
  { timeLabel: '18:00', responseTimeMs: 48 },
  { timeLabel: '20:00', responseTimeMs: 42 },
  { timeLabel: '22:00', responseTimeMs: 40 },
];

const portfolioWebResponseTimes: ResponseTimePoint[] = [
  { timeLabel: '00:00', responseTimeMs: 120 },
  { timeLabel: '02:00', responseTimeMs: 115 },
  { timeLabel: '04:00', responseTimeMs: 110 },
  { timeLabel: '06:00', responseTimeMs: 130 },
  { timeLabel: '08:00', responseTimeMs: 180 },
  { timeLabel: '10:00', responseTimeMs: 240 },
  { timeLabel: '12:00', responseTimeMs: 310 },
  { timeLabel: '14:00', responseTimeMs: 480 },
  { timeLabel: '16:00', responseTimeMs: 650 },
  { timeLabel: '18:00', responseTimeMs: 820 },
  { timeLabel: '20:00', responseTimeMs: 0 },
  { timeLabel: '22:00', responseTimeMs: 0 },
];

const ecommerceResponseTimes: ResponseTimePoint[] = [
  { timeLabel: '00:00', responseTimeMs: 140 },
  { timeLabel: '02:00', responseTimeMs: 135 },
  { timeLabel: '04:00', responseTimeMs: 130 },
  { timeLabel: '06:00', responseTimeMs: 155 },
  { timeLabel: '08:00', responseTimeMs: 210 },
  { timeLabel: '10:00', responseTimeMs: 280 },
  { timeLabel: '12:00', responseTimeMs: 340 },
  { timeLabel: '14:00', responseTimeMs: 360 },
  { timeLabel: '16:00', responseTimeMs: 320 },
  { timeLabel: '18:00', responseTimeMs: 290 },
  { timeLabel: '20:00', responseTimeMs: 340 },
  { timeLabel: '22:00', responseTimeMs: 310 },
];

const apiServiceResponseTimes: ResponseTimePoint[] = [
  { timeLabel: '00:00', responseTimeMs: 30 },
  { timeLabel: '02:00', responseTimeMs: 29 },
  { timeLabel: '04:00', responseTimeMs: 28 },
  { timeLabel: '06:00', responseTimeMs: 31 },
  { timeLabel: '08:00', responseTimeMs: 35 },
  { timeLabel: '10:00', responseTimeMs: 33 },
  { timeLabel: '12:00', responseTimeMs: 32 },
  { timeLabel: '14:00', responseTimeMs: 30 },
  { timeLabel: '16:00', responseTimeMs: 29 },
  { timeLabel: '18:00', responseTimeMs: 31 },
  { timeLabel: '20:00', responseTimeMs: 28 },
  { timeLabel: '22:00', responseTimeMs: 27 },
];

function averageResponseTime(points: ResponseTimePoint[]): number {
  const samples = points.map((point) => point.responseTimeMs).filter((ms) => ms > 0);
  if (samples.length === 0) return 0;
  return Math.round(samples.reduce((total, ms) => total + ms, 0) / samples.length);
}

const taskManagerResponseTimes: ResponseTimePoint[] = [
  { timeLabel: '00:00', responseTimeMs: 110 },
  { timeLabel: '04:00', responseTimeMs: 105 },
  { timeLabel: '08:00', responseTimeMs: 125 },
  { timeLabel: '12:00', responseTimeMs: 190 },
  { timeLabel: '16:00', responseTimeMs: 240 },
  { timeLabel: '20:00', responseTimeMs: 290 },
];

const developerDocsResponseTimes: ResponseTimePoint[] = [
  { timeLabel: '00:00', responseTimeMs: 19 },
  { timeLabel: '04:00', responseTimeMs: 18 },
  { timeLabel: '08:00', responseTimeMs: 22 },
  { timeLabel: '12:00', responseTimeMs: 24 },
  { timeLabel: '16:00', responseTimeMs: 20 },
  { timeLabel: '20:00', responseTimeMs: 18 },
];

/** Legacy preview fixtures; no screen uses these after the API wiring. */
export const mockWebsites: Omit<WebsiteMonitor, 'isEnabled' | 'hasChecks'>[] = [
  {
    id: 'mon_deplo_dashboard',
    projectId: 'proj_deplo_dashboard',
    name: 'deplo-dashboard',
    url: 'https://app.deplo.ai',
    status: 'operational',
    uptimePercentage: 99.99,
    currentResponseTimeMs: 42,
    averageResponseTimeMs: averageResponseTime(deploDashboardResponseTimes),
    lastChecked: '45s ago',
    checkIntervalSeconds: 60,
    sslStatus: 'valid',
    sslExpiresInDays: 182,
    uptimeHistory: generateUptimeHistory('perfect'),
    responseTimeHistory: deploDashboardResponseTimes,
    incidents: [
      {
        id: 'inc_dd_01',
        title: 'Elevated API Gateway Latency',
        description:
          'Edge workers in region us-east experienced momentary DNS resolution delays during traffic rebalancing.',
        status: 'resolved',
        severity: 'warning',
        startedAt: '2026-11-20T14:12:00Z',
        resolvedAt: '2026-11-20T14:26:00Z',
        duration: '14 minutes',
        affectedComponent: 'Edge Proxy (iad1)',
      },
    ],
  },
  {
    id: 'mon_portfolio_web',
    projectId: 'proj_portfolio_web',
    name: 'portfolio-web',
    url: 'https://alexrivers.dev',
    status: 'down',
    statusMessage: 'Connection timed out (504 Gateway Timeout)',
    uptimePercentage: 98.8,
    currentResponseTimeMs: 0,
    averageResponseTimeMs: averageResponseTime(portfolioWebResponseTimes),
    lastChecked: '1m ago',
    checkIntervalSeconds: 60,
    sslStatus: 'valid',
    sslExpiresInDays: 94,
    uptimeHistory: generateUptimeHistory('currently_down'),
    responseTimeHistory: portfolioWebResponseTimes,
    incidents: [
      {
        id: 'inc_pw_01',
        title: 'Origin Host Connection Timeout',
        description:
          'Upstream web server failed to return HTTP headers within the 10,000ms threshold. Edge workers returning HTTP 504.',
        status: 'investigating',
        severity: 'critical',
        startedAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(), // 18m ago
        duration: '18 minutes (ongoing)',
        affectedComponent: 'Origin Server HTTP:443',
      },
      {
        id: 'inc_pw_02',
        title: 'Vite Production Asset 404s',
        description: 'Static JS chunk hashes mismatched after deployment dep_55a2b109.',
        status: 'resolved',
        severity: 'warning',
        startedAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(), // 90m ago
        resolvedAt: new Date(Date.now() - 1000 * 60 * 65).toISOString(), // 65m ago
        duration: '25 minutes',
        affectedComponent: 'Static Storage CDN',
      },
    ],
  },
  {
    id: 'mon_ecommerce_platform',
    projectId: 'proj_ecommerce_platform',
    name: 'ecommerce-platform',
    url: 'https://store.aurora-apparel.com',
    status: 'degraded',
    statusMessage: 'High response latency (>300ms)',
    uptimePercentage: 99.4,
    currentResponseTimeMs: 340,
    averageResponseTimeMs: averageResponseTime(ecommerceResponseTimes),
    lastChecked: '2m ago',
    checkIntervalSeconds: 60,
    sslStatus: 'valid',
    sslExpiresInDays: 45,
    uptimeHistory: generateUptimeHistory('degraded'),
    responseTimeHistory: ecommerceResponseTimes,
    incidents: [
      {
        id: 'inc_ec_01',
        title: 'High TTFB Due to Database Pool Contention',
        description:
          'Postgres connection pool saturation causing dynamic catalog SSR renders to stall over 300ms.',
        status: 'identified',
        severity: 'warning',
        startedAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(), // 42m ago
        duration: '42 minutes (ongoing)',
        affectedComponent: 'Database Connection Pool',
      },
    ],
  },
  {
    id: 'mon_api_service',
    projectId: 'proj_api_service',
    name: 'api-service',
    url: 'https://api.deplo.ai',
    status: 'operational',
    uptimePercentage: 99.95,
    currentResponseTimeMs: 28,
    averageResponseTimeMs: averageResponseTime(apiServiceResponseTimes),
    lastChecked: '30s ago',
    checkIntervalSeconds: 30,
    sslStatus: 'valid',
    sslExpiresInDays: 240,
    uptimeHistory: generateUptimeHistory('perfect'),
    responseTimeHistory: apiServiceResponseTimes,
    incidents: [
      {
        id: 'inc_api_01',
        title: 'Transient 502 Bad Gateway Spike',
        description: 'Brief container restart cycle resulted in 12 dropped connections.',
        status: 'resolved',
        severity: 'info',
        startedAt: '2026-11-25T11:00:00Z',
        resolvedAt: '2026-11-25T11:03:00Z',
        duration: '3 minutes',
        affectedComponent: 'Microservice Container Pod',
      },
    ],
  },
  {
    id: 'mon_task_manager',
    projectId: 'proj_task_manager',
    name: 'task-manager',
    url: 'https://tasks.flowstate.io',
    status: 'degraded',
    statusMessage: 'Response time spike detected (290ms)',
    uptimePercentage: 99.85,
    currentResponseTimeMs: 290,
    averageResponseTimeMs: averageResponseTime(taskManagerResponseTimes),
    lastChecked: '1m ago',
    checkIntervalSeconds: 60,
    sslStatus: 'valid',
    sslExpiresInDays: 310,
    uptimeHistory: generateUptimeHistory('degraded'),
    responseTimeHistory: taskManagerResponseTimes,
    incidents: [
      {
        id: 'inc_tm_01',
        title: 'Increased API Latency During Sync',
        description: 'WebSocket sync burst increased response latency from 110ms to 290ms.',
        status: 'monitoring',
        severity: 'warning',
        startedAt: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
        duration: '25 minutes (ongoing)',
        affectedComponent: 'Realtime WebSocket Bus',
      },
    ],
  },
  {
    id: 'mon_developer_docs',
    projectId: 'proj_developer_docs',
    name: 'developer-docs',
    url: 'https://docs.deplo.ai',
    status: 'operational',
    uptimePercentage: 100.0,
    currentResponseTimeMs: 18,
    averageResponseTimeMs: averageResponseTime(developerDocsResponseTimes),
    lastChecked: '50s ago',
    checkIntervalSeconds: 60,
    sslStatus: 'valid',
    sslExpiresInDays: 365,
    uptimeHistory: generateUptimeHistory('perfect'),
    responseTimeHistory: developerDocsResponseTimes,
    incidents: [],
  },
];

/**
 * Summary values are derived from the monitor list and its response histories
 * so the Monitoring tab always agrees with the cards below it. Zero-ms samples
 * represent failed checks and are excluded from the latency average.
 */
const responseSamples = mockWebsites.flatMap((monitor) =>
  monitor.responseTimeHistory.map((point) => point.responseTimeMs).filter((ms) => ms > 0)
);
const averageResponseTimeMs = Math.round(
  responseSamples.reduce((total, ms) => total + ms, 0) / responseSamples.length
);
const uptimeValues = mockWebsites.map((monitor) => monitor.uptimePercentage);
const overallUptime = Number(
  (uptimeValues.reduce((total, uptime) => total + uptime, 0) / uptimeValues.length).toFixed(2)
);

export const mockMonitoringSummary: MonitoringSummary = {
  overallUptime,
  totalWebsites: mockWebsites.length,
  onlineWebsites: mockWebsites.filter((monitor) => monitor.status === 'operational').length,
  degradedWebsites: mockWebsites.filter((monitor) => monitor.status === 'degraded').length,
  downWebsites: mockWebsites.filter((monitor) => monitor.status === 'down').length,
  averageResponseTimeMs,
};
