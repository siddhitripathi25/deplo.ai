/**
 * apps/mobile/data/mockAlerts.ts
 *
 * Mock alerts data reflecting realistic developer events across
 * deployments and synthetic website health monitors.
 */

import { AlertItem } from '../types/alerts';

export const mockAlerts: AlertItem[] = [
  {
    id: 'alt_01',
    title: 'Website is down',
    description:
      'alexrivers.dev is returning 504 Gateway Timeout errors. Origin web server timed out after 10,000ms.',
    category: 'monitoring',
    severity: 'critical',
    createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(), // 18m ago
    read: false,
    projectId: 'proj_portfolio_web',
    projectName: 'portfolio-web',
    monitorId: 'mon_portfolio_web',
    targetUrl: 'https://alexrivers.dev',
  },
  {
    id: 'alt_02',
    title: 'Deployment failed',
    description:
      'Production build dep_7e28cb44 failed on command `pnpm run build`. Missing module `@components/BannerCountdown`.',
    category: 'deployments',
    severity: 'critical',
    createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(), // 35m ago
    read: false,
    projectId: 'proj_ecommerce_platform',
    projectName: 'ecommerce-platform',
    deploymentId: 'dep_7e28cb44',
  },
  {
    id: 'alt_03',
    title: 'Response time increased',
    description:
      'Latency spike detected on tasks.flowstate.io. Current response time increased to 290ms (+164% vs 110ms baseline).',
    category: 'monitoring',
    severity: 'warning',
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(), // 45m ago
    read: false,
    projectId: 'proj_task_manager',
    projectName: 'task-manager',
    monitorId: 'mon_task_manager',
    targetUrl: 'https://tasks.flowstate.io',
  },
  {
    id: 'alt_04',
    title: 'Deployment successful',
    description:
      'Production deployment dep_9c10ae32 successfully deployed to edge network (iad1, sfo1, lhr1) in 42s.',
    category: 'deployments',
    severity: 'success',
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(), // 2h ago
    read: false,
    projectId: 'proj_deplo_dashboard',
    projectName: 'deplo-dashboard',
    deploymentId: 'dep_9c10ae32',
  },
  {
    id: 'alt_05',
    title: 'Website recovered',
    description:
      'api.deplo.ai returned to normal operational status after transient container restart. Latency stable at 28ms.',
    category: 'monitoring',
    severity: 'success',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), // 5h ago
    read: true,
    projectId: 'proj_api_service',
    projectName: 'api-service',
    monitorId: 'mon_api_service',
    targetUrl: 'https://api.deplo.ai',
  },
  {
    id: 'alt_06',
    title: 'Deployment completed',
    description:
      'Preview build dep_8a12bc90 deployed for branch feat/dark-mode-refresh. Preview routing active.',
    category: 'deployments',
    severity: 'info',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 9).toISOString(), // 9h ago
    read: true,
    projectId: 'proj_portfolio_web',
    projectName: 'portfolio-web',
    deploymentId: 'dep_8a12bc90',
  },
];
