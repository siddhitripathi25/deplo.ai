/**
 * src/services/vercelIntegration.service.ts
 *
 * Vercel OAuth integration and Vercel REST API client.
 * Handles OAuth code exchange, encrypted token storage, Vercel project listing,
 * and fetching real Vercel deployments mapped to deplo.ai schemas.
 */

import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { decryptToken, encryptToken } from './encryption.service';
import { consumeOAuthState, createOAuthState } from './oauthState.service';

export interface VercelProjectItem {
  id: string;
  name: string;
  framework: string | null;
  domains: string[];
  link?: {
    type?: string;
    repo?: string;
    org?: string;
  };
  updatedAt: number;
}

export interface VercelConnectionStatus {
  connected: boolean;
  username: string | null;
  avatarUrl: string | null;
  email: string | null;
  connectedAt: Date | null;
}

export interface MappedProviderDeployment {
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

export class VercelIntegrationService {
  /**
   * Generates authorization URL for initiating Vercel OAuth.
   */
  async getAuthorizationUrl(userId: string): Promise<{ url: string; state: string }> {
    const { vercelClientId, vercelCallbackUrl } = env.integrations;

    if (!vercelClientId || !env.integrations.vercelClientSecret) {
      throw new ApiError(
        503,
        'Vercel integration is not configured on this server. VERCEL_CLIENT_ID and VERCEL_CLIENT_SECRET are required in environment variables.',
        'PROVIDER_NOT_CONFIGURED'
      );
    }

    const state = await createOAuthState(userId, 'vercel');
    const params = new URLSearchParams({
      client_id: vercelClientId,
      redirect_uri: vercelCallbackUrl || '',
      state,
    });

    const url = `https://vercel.com/oauth/authorize?${params.toString()}`;
    return { url, state };
  }

  /**
   * Exchanges authorization code, fetches account info, and stores encrypted credentials.
   */
  async handleOAuthCallback(code: string, state: string): Promise<VercelConnectionStatus> {
    const userId = await consumeOAuthState(state, 'vercel');

    const { vercelClientId, vercelClientSecret, vercelCallbackUrl } = env.integrations;
    if (!vercelClientId || !vercelClientSecret) {
      throw new ApiError(
        503,
        'Vercel OAuth credentials not configured on server',
        'PROVIDER_NOT_CONFIGURED'
      );
    }

    // 1. Exchange code for access token
    const bodyParams = new URLSearchParams({
      client_id: vercelClientId,
      client_secret: vercelClientSecret,
      code,
      redirect_uri: vercelCallbackUrl || '',
    });

    const tokenResponse = await fetch('https://api.vercel.com/v2/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: bodyParams.toString(),
    });

    if (!tokenResponse.ok) {
      const err = await tokenResponse.text();
      throw new ApiError(
        502,
        `Failed to communicate with Vercel token service: ${err}`,
        'PROVIDER_COMMUNICATION_ERROR'
      );
    }

    const tokenData = (await tokenResponse.json()) as {
      access_token?: string;
      token_type?: string;
      user_id?: string;
      team_id?: string | null;
      error?: string;
      error_description?: string;
    };

    if (tokenData.error || !tokenData.access_token) {
      throw new ApiError(
        400,
        tokenData.error_description || tokenData.error || 'Vercel OAuth authorization failed',
        'OAUTH_EXCHANGE_FAILED'
      );
    }

    const accessToken = tokenData.access_token;

    // 2. Fetch authenticated Vercel user information
    const userResponse = await fetch('https://api.vercel.com/v2/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    let username = 'Vercel User';
    let email: string | null = null;
    let avatarUrl: string | null = null;
    let providerAccountId = tokenData.user_id || 'unknown';

    if (userResponse.ok) {
      const userData = (await userResponse.json()) as {
        user?: {
          id: string;
          username: string;
          email: string;
          name?: string;
          avatar?: string;
        };
      };
      if (userData.user) {
        providerAccountId = userData.user.id || providerAccountId;
        username = userData.user.username || userData.user.name || username;
        email = userData.user.email ?? null;
        if (userData.user.avatar) {
          avatarUrl = `https://vercel.com/api/www/avatar/${userData.user.avatar}`;
        }
      }
    }

    // 3. Encrypt and store access token
    const encryptedToken = encryptToken(accessToken);

    const account = await prisma.connectedAccount.upsert({
      where: {
        userId_provider: {
          userId,
          provider: 'vercel',
        },
      },
      update: {
        providerAccountId,
        username,
        email,
        avatarUrl,
        accessToken: encryptedToken,
        metadata: {
          teamId: tokenData.team_id ?? null,
        },
        updatedAt: new Date(),
      },
      create: {
        userId,
        provider: 'vercel',
        providerAccountId,
        username,
        email,
        avatarUrl,
        accessToken: encryptedToken,
        metadata: {
          teamId: tokenData.team_id ?? null,
        },
      },
    });

    return {
      connected: true,
      username: account.username,
      avatarUrl: account.avatarUrl,
      email: account.email,
      connectedAt: account.createdAt,
    };
  }

  /**
   * Retrieves current connection status for a user.
   */
  async getStatus(userId: string): Promise<VercelConnectionStatus> {
    const account = await prisma.connectedAccount.findUnique({
      where: {
        userId_provider: {
          userId,
          provider: 'vercel',
        },
      },
    });

    if (!account || !account.accessToken) {
      return {
        connected: false,
        username: null,
        avatarUrl: null,
        email: null,
        connectedAt: null,
      };
    }

    return {
      connected: true,
      username: account.username,
      avatarUrl: account.avatarUrl,
      email: account.email,
      connectedAt: account.createdAt,
    };
  }

  /**
   * Disconnects Vercel account for a user.
   */
  async disconnect(userId: string): Promise<{ success: boolean }> {
    await prisma.connectedAccount.deleteMany({
      where: {
        userId,
        provider: 'vercel',
      },
    });

    return { success: true };
  }

  /**
   * Gets decrypted access token and optional teamId for API calls.
   */
  private async getCredentials(userId: string): Promise<{ token: string; teamId?: string | null }> {
    const account = await prisma.connectedAccount.findUnique({
      where: {
        userId_provider: {
          userId,
          provider: 'vercel',
        },
      },
    });

    if (!account || !account.accessToken) {
      throw new ApiError(
        400,
        'Vercel account is not connected. Please connect your Vercel account first.',
        'NOT_CONNECTED'
      );
    }

    try {
      const token = decryptToken(account.accessToken);
      const metadata = account.metadata as { teamId?: string | null } | null;
      return { token, teamId: metadata?.teamId };
    } catch {
      throw new ApiError(
        500,
        'Failed to decrypt Vercel credentials. Please reconnect your account.',
        'DECRYPTION_ERROR'
      );
    }
  }

  /**
   * Lists projects from Vercel account.
   */
  async listProjects(
    userId: string,
    options: { search?: string; limit?: number } = {}
  ): Promise<{ projects: VercelProjectItem[]; total: number }> {
    const { token, teamId } = await this.getCredentials(userId);

    const limit = Math.min(100, Math.max(1, options.limit || 50));
    let url = `https://api.vercel.com/v9/projects?limit=${limit}`;
    if (teamId) {
      url += `&teamId=${encodeURIComponent(teamId)}`;
    }
    if (options.search && options.search.trim()) {
      url += `&search=${encodeURIComponent(options.search.trim())}`;
    }

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.status === 401 || response.status === 403) {
      await this.disconnect(userId);
      throw new ApiError(
        401,
        'Vercel authorization expired or was revoked. Please reconnect your account.',
        'INVALID_CREDENTIALS'
      );
    }

    if (!response.ok) {
      const err = await response.text();
      throw new ApiError(502, `Vercel API error: ${err}`, 'PROVIDER_API_ERROR');
    }

    const data = (await response.json()) as {
      projects?: Array<{
        id: string;
        name: string;
        framework?: string | null;
        targets?: {
          production?: {
            alias?: string[];
          };
        };
        link?: {
          type?: string;
          repo?: string;
          org?: string;
        };
        updatedAt: number;
      }>;
    };

    const projects: VercelProjectItem[] = (data.projects || []).map((p) => ({
      id: p.id,
      name: p.name,
      framework: p.framework || null,
      domains: p.targets?.production?.alias || [],
      link: p.link,
      updatedAt: p.updatedAt,
    }));

    return {
      projects,
      total: projects.length,
    };
  }

  /**
   * Fetches deployments for a given Vercel project ID and maps them to deplo.ai schema.
   */
  async getProjectDeployments(
    userId: string,
    vercelProjectId: string,
    options: { limit?: number } = {}
  ): Promise<MappedProviderDeployment[]> {
    const { token, teamId } = await this.getCredentials(userId);

    const limit = Math.min(50, Math.max(1, options.limit || 15));
    let url = `https://api.vercel.com/v6/deployments?projectId=${encodeURIComponent(vercelProjectId)}&limit=${limit}`;
    if (teamId) {
      url += `&teamId=${encodeURIComponent(teamId)}`;
    }

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.status === 401 || response.status === 403) {
      throw new ApiError(401, 'Vercel authorization expired or revoked', 'INVALID_CREDENTIALS');
    }

    if (!response.ok) {
      const err = await response.text();
      throw new ApiError(502, `Failed to fetch Vercel deployments: ${err}`, 'PROVIDER_API_ERROR');
    }

    const data = (await response.json()) as {
      deployments?: Array<{
        uid: string;
        name: string;
        url: string;
        created: number;
        ready?: number;
        state: string;
        target?: string;
        creator?: {
          username?: string;
          name?: string;
        };
        meta?: {
          githubCommitRef?: string;
          branch?: string;
          githubCommitSha?: string;
          commit?: string;
          githubCommitMessage?: string;
          commitMessage?: string;
          githubCommitAuthorName?: string;
        };
      }>;
    };

    return (data.deployments || []).map((d) => {
      // Map Vercel status to deplo.ai status
      let status: MappedProviderDeployment['status'] = 'ready';
      switch (d.state?.toUpperCase()) {
        case 'BUILDING':
        case 'INITIALIZING':
          status = 'building';
          break;
        case 'ERROR':
          status = 'failed';
          break;
        case 'QUEUED':
          status = 'queued';
          break;
        case 'CANCELED':
          status = 'cancelled';
          break;
        case 'READY':
        default:
          status = 'ready';
          break;
      }

      const startedAt = new Date(d.created).toISOString();
      const completedAt = d.ready ? new Date(d.ready).toISOString() : null;
      const duration =
        d.ready && d.created ? Math.max(1, Math.round((d.ready - d.created) / 1000)) : null;

      const rawUrl = d.url ? (d.url.startsWith('http') ? d.url : `https://${d.url}`) : null;

      return {
        id: d.uid,
        providerDeploymentId: d.uid,
        status,
        environment: d.target === 'production' ? 'production' : 'preview',
        branch: d.meta?.githubCommitRef || d.meta?.branch || 'main',
        commitHash: (d.meta?.githubCommitSha || d.meta?.commit || 'HEAD').slice(0, 7),
        commitMessage: d.meta?.githubCommitMessage || d.meta?.commitMessage || `Deployed ${d.name}`,
        author:
          d.meta?.githubCommitAuthorName || d.creator?.username || d.creator?.name || 'Vercel',
        url: rawUrl,
        startedAt,
        completedAt,
        duration,
      };
    });
  }

  /**
   * Fetches single deployment from Vercel by deployment ID.
   */
  async getDeployment(userId: string, deploymentId: string): Promise<MappedProviderDeployment> {
    const { token, teamId } = await this.getCredentials(userId);

    let url = `https://api.vercel.com/v13/deployments/${encodeURIComponent(deploymentId)}`;
    if (teamId) {
      url += `?teamId=${encodeURIComponent(teamId)}`;
    }

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const err = await response.text();
      throw new ApiError(
        response.status,
        `Vercel deployment not found or error: ${err}`,
        'PROVIDER_API_ERROR'
      );
    }

    const d = (await response.json()) as {
      id: string;
      name: string;
      url: string;
      createdAt: number;
      ready?: number;
      readyState: string;
      target?: string;
      creator?: {
        username?: string;
        name?: string;
      };
      meta?: {
        githubCommitRef?: string;
        branch?: string;
        githubCommitSha?: string;
        commit?: string;
        githubCommitMessage?: string;
        commitMessage?: string;
        githubCommitAuthorName?: string;
      };
    };

    let status: MappedProviderDeployment['status'] = 'ready';
    switch (d.readyState?.toUpperCase()) {
      case 'BUILDING':
      case 'INITIALIZING':
        status = 'building';
        break;
      case 'ERROR':
        status = 'failed';
        break;
      case 'QUEUED':
        status = 'queued';
        break;
      case 'CANCELED':
        status = 'cancelled';
        break;
      case 'READY':
      default:
        status = 'ready';
        break;
    }

    const startedAt = new Date(d.createdAt).toISOString();
    const completedAt = d.ready ? new Date(d.ready).toISOString() : null;
    const duration =
      d.ready && d.createdAt ? Math.max(1, Math.round((d.ready - d.createdAt) / 1000)) : null;

    return {
      id: d.id,
      providerDeploymentId: d.id,
      status,
      environment: d.target === 'production' ? 'production' : 'preview',
      branch: d.meta?.githubCommitRef || d.meta?.branch || 'main',
      commitHash: (d.meta?.githubCommitSha || d.meta?.commit || 'HEAD').slice(0, 7),
      commitMessage: d.meta?.githubCommitMessage || d.meta?.commitMessage || `Deployed ${d.name}`,
      author: d.meta?.githubCommitAuthorName || d.creator?.username || d.creator?.name || 'Vercel',
      url: d.url ? (d.url.startsWith('http') ? d.url : `https://${d.url}`) : null,
      startedAt,
      completedAt,
      duration,
    };
  }
}

export const vercelIntegrationService = new VercelIntegrationService();
