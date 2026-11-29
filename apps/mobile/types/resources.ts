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

// ---------------------------------------------------------------------------
// Part 7 — monitoring and incidents
// ---------------------------------------------------------------------------

export type ApiMonitoringStatus = 'up' | 'operational' | 'degraded' | 'down' | 'unknown';
export type ApiIncidentStatus = 'open' | 'resolved' | 'investigating' | 'identified' | 'monitoring';

export interface MonitoringCheckRecord {
  id: string;
  monitoredWebsiteId: string;
  status: ApiMonitoringStatus;
  responseTimeMs: number | null;
  statusCode: number | null;
  errorMessage: string | null;
  checkedAt: string;
}

export interface WebsiteSummary {
  id: string;
  projectId: string;
  projectName: string;
  url: string;
  displayName: string;
  status: ApiMonitoringStatus;
  isEnabled: boolean;
  checkIntervalSeconds: number;
  totalChecks: number;
  upChecks: number;
  downChecks: number;
  uptimePercentage: number | null;
  averageResponseTimeMs: number | null;
  lastCheckedAt: string | null;
  latestCheck: MonitoringCheckRecord | null;
  openIncidentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WebsiteDetail extends WebsiteSummary {
  latestCheck: MonitoringCheckRecord | null;
}

export interface IncidentRecord {
  id: string;
  monitoredWebsiteId: string;
  title: string;
  description: string | null;
  reason: string | null;
  status: ApiIncidentStatus;
  startedAt: string;
  resolvedAt: string | null;
  durationSeconds: number | null;
  createdAt: string;
}

export interface WebsiteListData {
  websites: WebsiteSummary[];
  pagination: PaginationMeta;
}

export interface CheckListData {
  checks: MonitoringCheckRecord[];
  pagination: PaginationMeta;
}

export interface IncidentListData {
  incidents: IncidentRecord[];
  pagination: PaginationMeta;
}

export interface WebsiteUpdates {
  url?: string;
  displayName?: string;
  isEnabled?: boolean;
  checkIntervalSeconds?: number;
}

// ---------------------------------------------------------------------------
// Part 8 — alerts and notification preferences
// ---------------------------------------------------------------------------

export type ApiAlertCategory =
  | 'deployment_success'
  | 'deployment_failure'
  | 'website_down'
  | 'website_recovered'
  | 'deployments'
  | 'monitoring';
export type ApiAlertSeverity = 'critical' | 'warning' | 'success' | 'info';

export interface AlertRecord {
  id: string;
  title: string;
  message: string;
  category: ApiAlertCategory;
  severity: ApiAlertSeverity;
  isRead: boolean;
  createdAt: string;
  projectId: string | null;
  projectName: string | null;
  deploymentId: string | null;
  incidentId: string | null;
  websiteId: string | null;
  targetUrl: string | null;
}

export interface AlertListData {
  alerts: AlertRecord[];
  pagination: PaginationMeta;
  unreadCount: number;
}

export interface NotificationPreferences {
  userId: string;
  pushEnabled: boolean;
  deploymentSuccess: boolean;
  deploymentFailure: boolean;
  websiteDown: boolean;
  websiteRecovered: boolean;
  createdAt: string;
  updatedAt: string;
}

export type NotificationPreferencesInput = Partial<
  Pick<
    NotificationPreferences,
    'pushEnabled' | 'deploymentSuccess' | 'deploymentFailure' | 'websiteDown' | 'websiteRecovered'
  >
>;
