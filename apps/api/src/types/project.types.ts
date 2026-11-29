/**
 * src/types/project.types.ts
 *
 * API-facing project types. These are intentionally plain JSON types so the
 * mobile application can mirror them without importing backend Prisma types.
 */

export type ProjectProvider = 'vercel' | 'github' | 'netlify' | 'cloudflare' | 'manual';

export type DeploymentStatus = 'ready' | 'building' | 'failed' | 'queued' | 'cancelled';
export type DeploymentEnvironment = 'production' | 'preview' | 'staging';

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
  repositoryOwner?: string | null;
  defaultBranch?: string | null;
  githubRepoId?: string | null;
  framework: string;
  productionDomain: string;
  provider: ProjectProvider;
  providerProjectId: string | null;
  vercelProjectId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LatestDeploymentSummary {
  id: string;
  status: DeploymentStatus;
  environment: DeploymentEnvironment;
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

export interface MonitoringSummary {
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
  monitoring: MonitoringSummary | null;
}

export interface CreateProjectInput {
  name: string;
  repositoryName: string;
  repositoryUrl: string;
  framework: string;
  productionDomain: string;
  provider: ProjectProvider;
}

export interface ImportGitHubRepoInput {
  repositoryName: string;
  repositoryUrl: string;
  repositoryOwner?: string;
  defaultBranch?: string;
  framework?: string;
  githubRepoId?: string;
  productionDomain?: string;
}

export interface ConnectVercelInput {
  vercelProjectId: string;
}

export interface UpdateProjectInput {
  name?: string;
  framework?: string;
  repositoryName?: string;
  repositoryUrl?: string;
  productionDomain?: string;
}

export interface ProjectStatusCounts {
  ready: number;
  failed: number;
  building: number;
}

export interface ListProjectsQuery {
  page: number;
  limit: number;
  search?: string;
  status?: DeploymentStatus;
  provider?: ProjectProvider;
  sortOrder: 'asc' | 'desc';
}
