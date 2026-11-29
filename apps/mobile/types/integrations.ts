/**
 * apps/mobile/types/integrations.ts
 *
 * Types for GitHub and Vercel connected accounts, repositories,
 * Vercel projects, and provider deployments.
 */

export interface ConnectedAccountStatus {
  connected: boolean;
  username: string | null;
  avatarUrl: string | null;
  email: string | null;
  connectedAt: string | null;
}

export interface GitHubRepoItem {
  id: string;
  name: string;
  fullName: string;
  owner: string;
  url: string;
  defaultBranch: string;
  language: string | null;
  description: string | null;
  isPrivate: boolean;
  stars: number;
  updatedAt: string;
}

export interface VercelProjectItem {
  id: string;
  name: string;
  framework: string | null;
  domains: string[];
  updatedAt: number;
}

export interface ProviderDeploymentItem {
  id: string;
  providerDeploymentId: string;
  status: 'ready' | 'building' | 'failed' | 'queued' | 'cancelled';
  environment: 'production' | 'preview' | 'staging';
  branch: string;
  commitHash: string;
  commitMessage: string;
  author: string;
  url: string | null;
  startedAt: string;
  completedAt: string | null;
  duration: number | null; // seconds
}

export interface ProviderDeploymentsResult {
  connected: boolean;
  vercelProjectId: string | null;
  deployments: ProviderDeploymentItem[];
  message?: string;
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
