/**
 * src/types/deployment.types.ts
 *
 * API-facing deployment and build-log types mirrored by the mobile client.
 */

import type { DeploymentEnvironment, DeploymentStatus, PaginationMeta } from './project.types';

export type { DeploymentEnvironment, DeploymentStatus } from './project.types';

export type DeploymentTrigger = 'git_push' | 'manual' | 'rollback' | 'hook';
export type BuildLogLevel = 'INFO' | 'WARN' | 'ERROR';

export interface DeploymentProjectSummary {
  id: string;
  name: string;
  repositoryName: string;
  productionDomain: string;
  provider: string;
}

export interface DeploymentResponse {
  id: string;
  projectId: string;
  project: DeploymentProjectSummary;
  providerDeploymentId: string | null;
  status: DeploymentStatus;
  environment: DeploymentEnvironment;
  branch: string;
  commitMessage: string | null;
  commitHash: string;
  triggerType: DeploymentTrigger;
  deploymentUrl: string | null;
  startedAt: string;
  completedAt: string | null;
  /** Stored duration in seconds, or a computed value when both timestamps exist. */
  duration: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface DeploymentDetail extends DeploymentResponse {
  buildLogCount: number;
}

export interface BuildLogResponse {
  id: string;
  deploymentId: string;
  level: BuildLogLevel;
  message: string;
  timestamp: string;
}

export interface CreateDeploymentInput {
  providerDeploymentId?: string;
  status: DeploymentStatus;
  environment: DeploymentEnvironment;
  branch: string;
  commitMessage?: string;
  commitHash: string;
  triggerType: DeploymentTrigger;
  deploymentUrl?: string;
  startedAt: string;
  completedAt?: string;
  duration?: number;
}

export interface ListDeploymentsQuery {
  page: number;
  limit: number;
  search?: string;
  status?: DeploymentStatus;
  environment?: DeploymentEnvironment;
  projectId?: string;
  sortBy: 'createdAt' | 'startedAt';
  sortOrder: 'asc' | 'desc';
}

export interface ListBuildLogsQuery {
  page: number;
  limit: number;
}

export interface DeploymentStatusCounts {
  ready: number;
  building: number;
  failed: number;
  queued: number;
  cancelled: number;
}

export interface BuildLogInput {
  level: BuildLogLevel;
  message: string;
  timestamp: string;
}

export interface PaginatedResult<T> {
  pagination: PaginationMeta;
  items: T[];
}
