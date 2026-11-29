/**
 * apps/mobile/services/projectService.ts
 *
 * Reusable authenticated project API calls. No mock data is defined here;
 * returned DTOs are converted into the existing Project UI shape.
 */

import type { ApiEnvelope } from '../types/auth';
import type { Project } from '../types/project';
import type {
  ListParams,
  PaginationMeta,
  ProjectDetail,
  ProjectListItem,
  ProjectMutations,
  ProjectStatusCounts,
  ProjectSummary,
  ProjectUpdates,
} from '../types/resources';
import { timeAgo } from '../utils';
import { apiRequest } from './apiClient';
import { apiErrorMessage, toQueryString, unwrapEnvelope } from './apiHelpers';

export interface ProjectListResult {
  projects: Project[];
  pagination: PaginationMeta;
  statusCounts: ProjectStatusCounts;
  apiProjects: ProjectListItem[];
}

export interface ProjectDetailResult {
  project: Project;
  detail: ProjectDetail;
}

function authHeaders(accessToken: string): Record<string, string> {
  return { Authorization: `Bearer ${accessToken}` };
}

function toUiProject(project: ProjectListItem): Project;
function toUiProject(project: ProjectDetail): Project;
function toUiProject(project: ProjectListItem | ProjectDetail): Project {
  const latest = project.latestDeployment;
  const monitoring = 'monitoring' in project ? project.monitoring : null;
  const uptime =
    monitoring?.uptimePercentage !== null && monitoring?.uptimePercentage !== undefined
      ? `${monitoring.uptimePercentage.toFixed(2)}%`
      : 'N/A';

  return {
    id: project.id,
    name: project.name,
    framework: project.framework as Project['framework'],
    productionDomain: project.productionDomain,
    status: latest?.status ?? 'queued',
    lastDeploymentTime: latest ? timeAgo(latest.startedAt || latest.createdAt) : 'No deployments',
    repository: project.repositoryName,
    uptime,
    activeDeploymentsCount:
      'deploymentCount' in project ? project.deploymentCount : project.deploymentCounts.total,
    configuration: {
      buildCommand: 'Not provided by API',
      outputDirectory: 'Not provided by API',
      installCommand: 'Not provided by API',
      nodeVersion: 'Not provided by API',
      rootDirectory: project.repositoryName,
    },
    envVarsCount: 0,
  };
}

export const projectService = {
  async list(accessToken: string, params: ListParams = {}): Promise<ProjectListResult> {
    const query = toQueryString({
      page: params.page,
      limit: params.limit,
      search: params.search?.trim(),
      status: params.status,
      provider: params.provider,
      sortOrder: params.sortOrder,
    });
    const response = await apiRequest<
      ApiEnvelope<{
        projects: ProjectListItem[];
        pagination: PaginationMeta;
        statusCounts: ProjectStatusCounts;
      }>
    >(`/v1/projects${query}`, {
      method: 'GET',
      headers: authHeaders(accessToken),
    });
    const data = unwrapEnvelope(response);
    return {
      projects: data.projects.map(toUiProject),
      pagination: data.pagination,
      statusCounts: data.statusCounts,
      apiProjects: data.projects,
    };
  },

  async getDetails(accessToken: string, projectId: string): Promise<ProjectDetailResult> {
    const response = await apiRequest<ApiEnvelope<ProjectDetail>>(`/v1/projects/${projectId}`, {
      method: 'GET',
      headers: authHeaders(accessToken),
    });
    const detail = unwrapEnvelope(response);
    return { project: toUiProject(detail), detail };
  },

  async create(accessToken: string, input: ProjectMutations): Promise<ProjectSummary> {
    const response = await apiRequest<ApiEnvelope<ProjectSummary>>('/v1/projects', {
      method: 'POST',
      headers: authHeaders(accessToken),
      body: JSON.stringify(input),
    });
    return unwrapEnvelope(response);
  },

  async update(
    accessToken: string,
    projectId: string,
    input: ProjectUpdates
  ): Promise<ProjectSummary> {
    const response = await apiRequest<ApiEnvelope<ProjectSummary>>(`/v1/projects/${projectId}`, {
      method: 'PATCH',
      headers: authHeaders(accessToken),
      body: JSON.stringify(input),
    });
    return unwrapEnvelope(response);
  },

  async delete(accessToken: string, projectId: string): Promise<void> {
    await apiRequest<ApiEnvelope<{ projectId: string }>>(`/v1/projects/${projectId}`, {
      method: 'DELETE',
      headers: authHeaders(accessToken),
    });
  },
};

export { apiErrorMessage as projectErrorMessage };
