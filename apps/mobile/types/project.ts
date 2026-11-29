/**
 * apps/mobile/types/project.ts
 *
 * Types representing project configurations and domains.
 */

import { DeploymentStatus } from './deployment';

export type ProjectFramework =
  | 'Next.js'
  | 'Remix'
  | 'Astro'
  | 'React Native'
  | 'Node.js'
  | 'Vite';

export interface Project {
  id: string;
  name: string;
  framework: ProjectFramework;
  productionDomain: string;
  status: DeploymentStatus;
  lastDeploymentTime: string;
  repository: string;
  uptime: string;
  activeDeploymentsCount: number;
}
