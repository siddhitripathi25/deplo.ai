/**
 * apps/mobile/types/deployment.ts
 *
 * Types representing deployment entities, build telemetry, and logs.
 */

export type DeploymentStatus = 'ready' | 'building' | 'failed' | 'queued' | 'cancelled';

export type DeploymentEnvironment = 'production' | 'preview' | 'staging';

export type DeploymentTrigger = 'git push' | 'manual' | 'rollback' | 'hook';

export interface DeploymentLogEntry {
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  message: string;
}

export interface Deployment {
  id: string;
  projectId: string;
  projectName: string;
  status: DeploymentStatus;
  branch: string;
  commitSha: string;
  commitMessage: string;
  environment: DeploymentEnvironment;
  url: string;
  duration?: string;
  createdAt: string; // ISO string
  finishedAt?: string;
  author: string;
  authorAvatar?: string;
  regions: string[];
  triggerType: DeploymentTrigger;
  errorSummary?: string;
  buildLogs: string[];
  structuredLogs?: DeploymentLogEntry[];
}
