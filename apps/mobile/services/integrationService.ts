/**
 * apps/mobile/services/integrationService.ts
 *
 * Authenticated API client methods for GitHub and Vercel integrations.
 * Covers OAuth URL requests, status checks, repository import, Vercel project linking,
 * and fetching real provider deployments.
 */

import type { ApiEnvelope } from '../types/auth';
import type {
  ConnectedAccountStatus,
  ConnectVercelInput,
  GitHubRepoItem,
  ImportGitHubRepoInput,
  ProviderDeploymentItem,
  ProviderDeploymentsResult,
  VercelProjectItem,
} from '../types/integrations';
import type { ProjectSummary } from '../types/resources';
import { apiRequest } from './apiClient';
import { apiErrorMessage, toQueryString, unwrapEnvelope } from './apiHelpers';

function authHeaders(accessToken: string): Record<string, string> {
  return { Authorization: `Bearer ${accessToken}` };
}

export const integrationService = {
  // --- GitHub Account ---
  async getGitHubConnectUrl(accessToken: string): Promise<{ url: string; state: string }> {
    const envelope = await apiRequest<ApiEnvelope<{ url: string; state: string }>>(
      '/v1/integrations/github/connect',
      { headers: authHeaders(accessToken) }
    );
    return unwrapEnvelope(envelope);
  },

  async getGitHubStatus(accessToken: string): Promise<ConnectedAccountStatus> {
    const envelope = await apiRequest<ApiEnvelope<ConnectedAccountStatus>>(
      '/v1/integrations/github/status',
      { headers: authHeaders(accessToken) }
    );
    return unwrapEnvelope(envelope);
  },

  async disconnectGitHub(accessToken: string): Promise<void> {
    const envelope = await apiRequest<ApiEnvelope<{ success: boolean }>>(
      '/v1/integrations/github/disconnect',
      { method: 'DELETE', headers: authHeaders(accessToken) }
    );
    unwrapEnvelope(envelope);
  },

  async listGitHubRepositories(
    accessToken: string,
    params: { search?: string; page?: number; limit?: number } = {}
  ): Promise<{ repositories: GitHubRepoItem[]; total: number; page: number; limit: number }> {
    const query = toQueryString(params);
    const envelope = await apiRequest<
      ApiEnvelope<{ repositories: GitHubRepoItem[]; total: number; page: number; limit: number }>
    >(`/v1/integrations/github/repositories${query}`, {
      headers: authHeaders(accessToken),
    });
    return unwrapEnvelope(envelope);
  },

  // --- Vercel Account ---
  async getVercelConnectUrl(accessToken: string): Promise<{ url: string; state: string }> {
    const envelope = await apiRequest<ApiEnvelope<{ url: string; state: string }>>(
      '/v1/integrations/vercel/connect',
      { headers: authHeaders(accessToken) }
    );
    return unwrapEnvelope(envelope);
  },

  async getVercelStatus(accessToken: string): Promise<ConnectedAccountStatus> {
    const envelope = await apiRequest<ApiEnvelope<ConnectedAccountStatus>>(
      '/v1/integrations/vercel/status',
      { headers: authHeaders(accessToken) }
    );
    return unwrapEnvelope(envelope);
  },

  async disconnectVercel(accessToken: string): Promise<void> {
    const envelope = await apiRequest<ApiEnvelope<{ success: boolean }>>(
      '/v1/integrations/vercel/disconnect',
      { method: 'DELETE', headers: authHeaders(accessToken) }
    );
    unwrapEnvelope(envelope);
  },

  async listVercelProjects(
    accessToken: string,
    params: { search?: string; limit?: number } = {}
  ): Promise<{ projects: VercelProjectItem[]; total: number }> {
    const query = toQueryString(params);
    const envelope = await apiRequest<ApiEnvelope<{ projects: VercelProjectItem[]; total: number }>>(
      `/v1/integrations/vercel/projects${query}`,
      { headers: authHeaders(accessToken) }
    );
    return unwrapEnvelope(envelope);
  },

  // --- Project Import & Provider Connection ---
  async importGitHubRepository(
    accessToken: string,
    input: ImportGitHubRepoInput
  ): Promise<ProjectSummary> {
    const envelope = await apiRequest<ApiEnvelope<ProjectSummary>>('/v1/projects/import/github', {
      method: 'POST',
      headers: authHeaders(accessToken),
      body: JSON.stringify(input),
    });
    return unwrapEnvelope(envelope);
  },

  async connectVercelProject(
    accessToken: string,
    projectId: string,
    input: ConnectVercelInput
  ): Promise<ProjectSummary> {
    const envelope = await apiRequest<ApiEnvelope<ProjectSummary>>(
      `/v1/projects/${encodeURIComponent(projectId)}/connect-vercel`,
      {
        method: 'POST',
        headers: authHeaders(accessToken),
        body: JSON.stringify(input),
      }
    );
    return unwrapEnvelope(envelope);
  },

  async getProviderDeployments(
    accessToken: string,
    projectId: string,
    limit = 10
  ): Promise<ProviderDeploymentsResult> {
    const envelope = await apiRequest<ApiEnvelope<ProviderDeploymentsResult>>(
      `/v1/projects/${encodeURIComponent(projectId)}/provider-deployments?limit=${limit}`,
      { headers: authHeaders(accessToken) }
    );
    return unwrapEnvelope(envelope);
  },

  async getProviderDeployment(
    accessToken: string,
    projectId: string,
    deploymentId: string
  ): Promise<ProviderDeploymentItem> {
    const envelope = await apiRequest<ApiEnvelope<ProviderDeploymentItem>>(
      `/v1/projects/${encodeURIComponent(projectId)}/provider-deployments/${encodeURIComponent(deploymentId)}`,
      { headers: authHeaders(accessToken) }
    );
    return unwrapEnvelope(envelope);
  },
};

export function integrationErrorMessage(error: unknown): string {
  return apiErrorMessage(error, 'Integration request failed. Please check your connection.');
}
