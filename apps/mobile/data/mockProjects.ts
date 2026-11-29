/**
 * apps/mobile/data/mockProjects.ts
 *
 * Temporary mock project data simulating developer projects.
 */

import { Project } from '../types/project';

export const mockProjects: Project[] = [
  {
    id: 'proj_web',
    name: 'deplo-web',
    framework: 'Next.js',
    productionDomain: 'deplo-web.deplo.app',
    status: 'ready',
    lastDeploymentTime: '12m ago',
    repository: 'deplo-ai/web',
    uptime: '99.99%',
    activeDeploymentsCount: 1,
  },
  {
    id: 'proj_api',
    name: 'deplo-core-api',
    framework: 'Node.js',
    productionDomain: 'api.deplo.app',
    status: 'building',
    lastDeploymentTime: '2m ago',
    repository: 'deplo-ai/api',
    uptime: '99.95%',
    activeDeploymentsCount: 2,
  },
  {
    id: 'proj_docs',
    name: 'developer-docs',
    framework: 'Astro',
    productionDomain: 'docs.deplo.app',
    status: 'failed',
    lastDeploymentTime: '45m ago',
    repository: 'deplo-ai/docs',
    uptime: '99.80%',
    activeDeploymentsCount: 1,
  },
  {
    id: 'proj_admin',
    name: 'control-plane-admin',
    framework: 'Remix',
    productionDomain: 'admin.deplo.app',
    status: 'queued',
    lastDeploymentTime: '1m ago',
    repository: 'deplo-ai/admin',
    uptime: '100%',
    activeDeploymentsCount: 1,
  },
  {
    id: 'proj_analytics',
    name: 'analytics-collector',
    framework: 'Node.js',
    productionDomain: 'telemetry.deplo.app',
    status: 'ready',
    lastDeploymentTime: '3h ago',
    repository: 'deplo-ai/telemetry',
    uptime: '99.99%',
    activeDeploymentsCount: 1,
  },
];
