/**
 * apps/mobile/services/deploymentService.ts
 *
 * Reusable authenticated deployment/build-log API calls. Responses are mapped
 * into the existing Deployment UI shape without introducing mock records.
 */

import type { ApiEnvelope } from '../types/auth';
import type { Deployment } from '../types/deployment';
import type {
  BuildLogRecord,
  DeploymentDetail,
  DeploymentRecord,
  DeploymentStatusCounts,
  ListParams,
  PaginationMeta,
} from '../types/resources';
import { apiRequest } from './apiClient';
import { apiErrorMessage, toQueryString, unwrapEnvelope } from './apiHelpers';

export interface DeploymentListResult {
  deployments: Deployment[];
  pagination: PaginationMeta;
  statusCounts: DeploymentStatusCounts;
  apiDeployments: DeploymentRecord[];
}

export interface BuildLogListResult {
  logs: BuildLogRecord[];
  lines: string[];
  pagination: PaginationMeta;
}

export interface DeploymentDetailResult {
  deployment: Deployment;
  detail: DeploymentDetail;
  logs: string[];
  logPagination: PaginationMeta;
}

function authHeaders(accessToken: string): Record<string, string> {
  return { Authorization: `Bearer ${accessToken}` };
}

function toUiTrigger(trigger: DeploymentRecord['triggerType']): Deployment['triggerType'] {
  return trigger === 'git_push' ? 'git push' : trigger;
}

export function toLogLine(log: BuildLogRecord): string {
  return `[${log.level}] ${log.message}`;
}

export function toUiDeployment(record: DeploymentRecord): Deployment {
  return {
    id: record.id,
    projectId: record.projectId,
    projectName: record.project.name,
    status: record.status,
    branch: record.branch,
    commitSha: record.commitHash,
    commitMessage: record.commitMessage ?? 'No commit message',
    environment: record.environment,
    url: record.deploymentUrl ?? '',
    duration: record.duration !== null ? `${record.duration}s` : undefined,
    createdAt: record.startedAt,
    finishedAt: record.completedAt ?? undefined,
    author: '—',
    regions: [],
    triggerType: toUiTrigger(record.triggerType),
    errorSummary:
      record.status === 'failed'
        ? 'This deployment failed. Review the build logs below for details.'
        : undefined,
    buildLogs: [],
  };
}

async function listLogs(
  accessToken: string,
  deploymentId: string,
  params: { page?: number; limit?: number } = {}
): Promise<BuildLogListResult> {
  const query = toQueryString({ page: params.page, limit: params.limit });
  const response = await apiRequest<
    ApiEnvelope<{
      logs: BuildLogRecord[];
      pagination: PaginationMeta;
    }>
  >(`/v1/deployments/${deploymentId}/logs${query}`, {
    method: 'GET',
    headers: authHeaders(accessToken),
  });
  const data = unwrapEnvelope(response);
  return {
    logs: data.logs,
    lines: data.logs.map(toLogLine),
    pagination: data.pagination,
  };
}

export const deploymentService = {
  async list(accessToken: string, params: ListParams = {}): Promise<DeploymentListResult> {
    const query = toQueryString({
      page: params.page,
      limit: params.limit,
      search: params.search?.trim(),
      status: params.status,
      projectId: params.projectId,
      environment: params.environment,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
    });
    const response = await apiRequest<
      ApiEnvelope<{
        deployments: DeploymentRecord[];
        pagination: PaginationMeta;
        statusCounts: DeploymentStatusCounts;
      }>
    >(`/v1/deployments${query}`, {
      method: 'GET',
      headers: authHeaders(accessToken),
    });
    const data = unwrapEnvelope(response);
    return {
      deployments: data.deployments.map(toUiDeployment),
      pagination: data.pagination,
      statusCounts: data.statusCounts,
      apiDeployments: data.deployments,
    };
  },

  async listForProject(
    accessToken: string,
    projectId: string,
    params: ListParams = {}
  ): Promise<DeploymentListResult> {
    const query = toQueryString({
      page: params.page,
      limit: params.limit,
      search: params.search?.trim(),
      status: params.status,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
    });
    const response = await apiRequest<
      ApiEnvelope<{
        deployments: DeploymentRecord[];
        pagination: PaginationMeta;
        statusCounts: DeploymentStatusCounts;
      }>
    >(`/v1/projects/${projectId}/deployments${query}`, {
      method: 'GET',
      headers: authHeaders(accessToken),
    });
    const data = unwrapEnvelope(response);
    return {
      deployments: data.deployments.map(toUiDeployment),
      pagination: data.pagination,
      statusCounts: data.statusCounts,
      apiDeployments: data.deployments,
    };
  },

  async getLogs(
    accessToken: string,
    deploymentId: string,
    params: { page?: number; limit?: number } = {}
  ): Promise<BuildLogListResult> {
    return listLogs(accessToken, deploymentId, params);
  },

  async getDetails(accessToken: string, deploymentId: string): Promise<DeploymentDetailResult> {
    const [detailResponse, logsResult] = await Promise.all([
      apiRequest<ApiEnvelope<DeploymentDetail>>(`/v1/deployments/${deploymentId}`, {
        method: 'GET',
        headers: authHeaders(accessToken),
      }),
      listLogs(accessToken, deploymentId, { limit: 100 }),
    ]);
    const detail = unwrapEnvelope(detailResponse);
    return {
      deployment: toUiDeployment(detail),
      detail,
      logs: logsResult.lines,
      logPagination: logsResult.pagination,
    };
  },
};

export { apiErrorMessage as deploymentErrorMessage };
