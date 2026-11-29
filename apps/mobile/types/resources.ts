/**
 * apps/mobile/types/resources.ts
 *
 * Public API DTOs for projects, deployments, and build logs. These mirror the
 * backend service types; screens convert them into the existing UI shapes.
 */

export type ProjectProvider = 'vercel' | 'github' | 'netlify' | 'cloudflare' | 'manual';
export type ApiDeploymentStatus = 'ready' | 'building' | 'failed' | 'queued' | 'cancelled';
export type ApiDeploymentEnvironment = 'production' | 'preview' | 'staging';
export type ApiDeploymentTrigger = 'git_push' | 'manual' | 'rollback' | 'hook';
export type BuildLogLevel = 'INFO' | 'WARN' | 'ERROR';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ProjectSummary {
  id: string;
  name: string;
  repositoryName: string;
  repositoryUrl: string;
  framework: string;
  productionDomain: string;
  provider: ProjectProvider;
  providerProjectId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LatestDeploymentSummary {
  id: string;
  status: ApiDeploymentStatus;
  environment: ApiDeploymentEnvironment;
  branch: string;
  commitMessage: string | null;
  deploymentUrl: string | null;
  startedAt: string;
  completedAt: string | null;
  createdAt: string;
}

export interface ProjectListItem extends ProjectSummary {
  deploymentCount: number;
  monitoredWebsiteCount: number;
  latestDeployment: LatestDeploymentSummary | null;
}

export interface ApiMonitoringSummary {
  monitoredWebsiteCount: number;
  operationalCount: number;
  degradedCount: number;
  downCount: number;
  unknownCount: number;
  uptimePercentage: number | null;
  averageResponseTimeMs: number;
  lastCheckedAt: string | null;
}

export interface ProjectDetail extends ProjectSummary {
  deploymentCounts: {
    total: number;
    recent: number;
    ready: number;
    failed: number;
  };
  latestDeployment: LatestDeploymentSummary | null;
  monitoring: ApiMonitoringSummary | null;
}

export interface DeploymentProjectSummary {
  id: string;
  name: string;
  repositoryName: string;
  productionDomain: string;
  provider: string;
}

export interface DeploymentRecord {
  id: string;
  projectId: string;
  project: DeploymentProjectSummary;
  providerDeploymentId: string | null;
  status: ApiDeploymentStatus;
  environment: ApiDeploymentEnvironment;
  branch: string;
  commitMessage: string | null;
  commitHash: string;
  triggerType: ApiDeploymentTrigger;
  deploymentUrl: string | null;
  startedAt: string;
  completedAt: string | null;
  duration: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface DeploymentDetail extends DeploymentRecord {
  buildLogCount: number;
}

export interface BuildLogRecord {
  id: string;
  deploymentId: string;
  level: BuildLogLevel;
  message: string;
  timestamp: string;
}

export interface ProjectStatusCounts {
  ready: number;
  failed: number;
  building: number;
}

export interface DeploymentStatusCounts {
  ready: number;
  building: number;
  failed: number;
  queued: number;
  cancelled: number;
}

export interface ProjectMutations {
  name: string;
  repositoryName: string;
  repositoryUrl: string;
  framework: string;
  productionDomain: string;
  provider: ProjectProvider;
}

export type ProjectUpdates = Partial<
  Pick<
    ProjectMutations,
    'name' | 'repositoryName' | 'repositoryUrl' | 'framework' | 'productionDomain'
  >
>;

export interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: ApiDeploymentStatus;
  provider?: ProjectProvider;
  projectId?: string;
  sortOrder?: 'asc' | 'desc';
  sortBy?: 'createdAt' | 'startedAt';
  environment?: ApiDeploymentEnvironment;
}
