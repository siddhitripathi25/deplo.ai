/**
 * apps/mobile/types/project.ts
 *
 * Types representing project configurations, frameworks, and domains.
 */

import { DeploymentStatus } from './deployment';

export type ProjectFramework =
  'Next.js' | 'React' | 'Remix' | 'Astro' | 'React Native' | 'Node.js' | 'Vite' | (string & {});

export interface ProjectConfig {
  buildCommand: string;
  outputDirectory: string;
  installCommand: string;
  nodeVersion: string;
  rootDirectory: string;
}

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
  description?: string;
  configuration: ProjectConfig;
  envVarsCount: number;
}
