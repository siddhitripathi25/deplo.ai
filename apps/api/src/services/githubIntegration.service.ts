/**
 * src/services/githubIntegration.service.ts
 *
 * GitHub OAuth integration and GitHub REST API client.
 * Handles secure authorization flow, encrypted credential storage,
 * and repository querying. Never returns access tokens to clients.
 */

import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { decryptToken, encryptToken } from './encryption.service';
import { consumeOAuthState, createOAuthState } from './oauthState.service';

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

export interface GitHubConnectionStatus {
  connected: boolean;
  username: string | null;
  avatarUrl: string | null;
  email: string | null;
  connectedAt: Date | null;
}

export class GitHubIntegrationService {
  /**
   * Generates authorization URL for initiating GitHub OAuth.
   */
  async getAuthorizationUrl(userId: string): Promise<{ url: string; state: string }> {
    const { githubClientId, githubCallbackUrl } = env.integrations;

    if (!githubClientId || !env.integrations.githubClientSecret) {
      throw new ApiError(
        503,
        'GitHub integration is not configured on this server. GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET are required in environment variables.',
        'PROVIDER_NOT_CONFIGURED'
      );
    }

    const state = await createOAuthState(userId, 'github');
    const params = new URLSearchParams({
      client_id: githubClientId,
      redirect_uri: githubCallbackUrl || '',
      scope: 'repo read:user user:email',
      state,
      allow_signup: 'true',
    });

    const url = `https://github.com/login/oauth/authorize?${params.toString()}`;
    return { url, state };
  }

  /**
   * Exchanges OAuth authorization code, verifies user profile, and stores encrypted credentials.
   */
  async handleOAuthCallback(code: string, state: string): Promise<GitHubConnectionStatus> {
    const userId = await consumeOAuthState(state, 'github');

    const { githubClientId, githubClientSecret, githubCallbackUrl } = env.integrations;
    if (!githubClientId || !githubClientSecret) {
      throw new ApiError(
        503,
        'GitHub OAuth credentials not configured on server',
        'PROVIDER_NOT_CONFIGURED'
      );
    }

    // 1. Exchange code for access token
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: githubClientId,
        client_secret: githubClientSecret,
        code,
        redirect_uri: githubCallbackUrl,
      }),
    });

    if (!tokenResponse.ok) {
      throw new ApiError(
        502,
        'Failed to communicate with GitHub token service',
        'PROVIDER_COMMUNICATION_ERROR'
      );
    }

    const tokenData = (await tokenResponse.json()) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    };

    if (tokenData.error || !tokenData.access_token) {
      throw new ApiError(
        400,
        tokenData.error_description || 'GitHub OAuth authorization failed or was denied',
        'OAUTH_EXCHANGE_FAILED'
      );
    }

    const accessToken = tokenData.access_token;

    // 2. Fetch authenticated GitHub user profile
    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${accessToken}`,
        'User-Agent': 'deplo.ai-api',
      },
    });

    if (!userResponse.ok) {
      throw new ApiError(
        502,
        'Failed to fetch GitHub profile with exchanged token',
        'PROVIDER_COMMUNICATION_ERROR'
      );
    }

    const ghUser = (await userResponse.json()) as {
      id: number;
      login: string;
      email?: string | null;
      avatar_url?: string;
      name?: string | null;
    };

    // 3. Encrypt and store access token associated with the user
    const encryptedToken = encryptToken(accessToken);

    const account = await prisma.connectedAccount.upsert({
      where: {
        userId_provider: {
          userId,
          provider: 'github',
        },
      },
      update: {
        providerAccountId: String(ghUser.id),
        username: ghUser.login,
        email: ghUser.email ?? null,
        avatarUrl: ghUser.avatar_url ?? null,
        accessToken: encryptedToken,
        updatedAt: new Date(),
      },
      create: {
        userId,
        provider: 'github',
        providerAccountId: String(ghUser.id),
        username: ghUser.login,
        email: ghUser.email ?? null,
        avatarUrl: ghUser.avatar_url ?? null,
        accessToken: encryptedToken,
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
  async getStatus(userId: string): Promise<GitHubConnectionStatus> {
    const account = await prisma.connectedAccount.findUnique({
      where: {
        userId_provider: {
          userId,
          provider: 'github',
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
   * Disconnects GitHub account for a user.
   */
  async disconnect(userId: string): Promise<{ success: boolean }> {
    await prisma.connectedAccount.deleteMany({
      where: {
        userId,
        provider: 'github',
      },
    });

    return { success: true };
  }

  /**
   * Fetches repositories accessible to the user's connected GitHub account.
   */
  async listRepositories(
    userId: string,
    options: { search?: string; page?: number; limit?: number } = {}
  ): Promise<{ repositories: GitHubRepoItem[]; total: number; page: number; limit: number }> {
    const account = await prisma.connectedAccount.findUnique({
      where: {
        userId_provider: {
          userId,
          provider: 'github',
        },
      },
    });

    if (!account || !account.accessToken) {
      throw new ApiError(
        400,
        'GitHub account is not connected. Please connect your GitHub account first.',
        'NOT_CONNECTED'
      );
    }

    let token: string;
    try {
      token = decryptToken(account.accessToken);
    } catch {
      throw new ApiError(
        500,
        'Failed to decrypt GitHub credentials. Please reconnect your account.',
        'DECRYPTION_ERROR'
      );
    }

    const page = Math.max(1, options.page || 1);
    const limit = Math.min(100, Math.max(1, options.limit || 30));

    // Request repos from GitHub API
    const response = await fetch(
      `https://api.github.com/user/repos?per_page=${limit}&page=${page}&sort=updated&affiliation=owner,collaborator,organization_member`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'User-Agent': 'deplo.ai-api',
        },
      }
    );

    if (response.status === 401) {
      // Credentials revoked or invalid
      await this.disconnect(userId);
      throw new ApiError(
        401,
        'GitHub authorization expired or was revoked. Please reconnect your account.',
        'INVALID_CREDENTIALS'
      );
    }

    if (!response.ok) {
      const errText = await response.text();
      throw new ApiError(502, `GitHub API error: ${errText}`, 'PROVIDER_API_ERROR');
    }

    const rawRepos = (await response.json()) as Array<{
      id: number;
      name: string;
      full_name: string;
      owner: { login: string };
      html_url: string;
      default_branch: string;
      language: string | null;
      description: string | null;
      private: boolean;
      stargazers_count: number;
      updated_at: string;
    }>;

    let repositories: GitHubRepoItem[] = rawRepos.map((repo) => ({
      id: String(repo.id),
      name: repo.name,
      fullName: repo.full_name,
      owner: repo.owner.login,
      url: repo.html_url,
      defaultBranch: repo.default_branch || 'main',
      language: repo.language,
      description: repo.description,
      isPrivate: repo.private,
      stars: repo.stargazers_count,
      updatedAt: repo.updated_at,
    }));

    if (options.search && options.search.trim()) {
      const query = options.search.toLowerCase().trim();
      repositories = repositories.filter(
        (r) =>
          r.name.toLowerCase().includes(query) ||
          r.fullName.toLowerCase().includes(query) ||
          (r.description && r.description.toLowerCase().includes(query)) ||
          (r.language && r.language.toLowerCase().includes(query))
      );
    }

    return {
      repositories,
      total: repositories.length,
      page,
      limit,
    };
  }
}

export const githubIntegrationService = new GitHubIntegrationService();
