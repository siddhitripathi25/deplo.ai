/**
 * src/controllers/integration.controller.ts
 *
 * Controller endpoints for GitHub and Vercel OAuth integrations.
 * Endpoints mounted at /api/v1/integrations.
 */

import { Request, Response } from 'express';

import { env } from '../config/env';
import { githubIntegrationService } from '../services/githubIntegration.service';
import { vercelIntegrationService } from '../services/vercelIntegration.service';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/apiResponse';

export async function connectGitHubController(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const result = await githubIntegrationService.getAuthorizationUrl(userId);
  sendSuccess(res, result, 'GitHub authorization URL generated successfully');
}

export async function callbackGitHubController(req: Request, res: Response): Promise<void> {
  const code = typeof req.query.code === 'string' ? req.query.code : null;
  const state = typeof req.query.state === 'string' ? req.query.state : null;
  const error = typeof req.query.error === 'string' ? req.query.error : null;
  const errorDesc =
    typeof req.query.error_description === 'string' ? req.query.error_description : error;

  const mobileScheme = env.integrations.mobileScheme.replace(/\/+$/, '');

  if (error || !code || !state) {
    const message = errorDesc || 'OAuth authorization was cancelled or failed';
    res.redirect(
      `${mobileScheme}/oauth/callback?provider=github&status=error&message=${encodeURIComponent(message)}`
    );
    return;
  }

  try {
    await githubIntegrationService.handleOAuthCallback(code, state);
    res.redirect(`${mobileScheme}/oauth/callback?provider=github&status=success`);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to complete GitHub authorization';
    res.redirect(
      `${mobileScheme}/oauth/callback?provider=github&status=error&message=${encodeURIComponent(message)}`
    );
  }
}

export async function getGitHubStatusController(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const status = await githubIntegrationService.getStatus(userId);
  sendSuccess(res, status, 'GitHub integration status retrieved successfully');
}

export async function disconnectGitHubController(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const result = await githubIntegrationService.disconnect(userId);
  sendSuccess(res, result, 'GitHub account disconnected successfully');
}

export async function listGitHubRepositoriesController(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const page = req.query.page ? parseInt(String(req.query.page), 10) : 1;
  const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 30;

  const result = await githubIntegrationService.listRepositories(userId, { search, page, limit });
  sendSuccess(res, result, 'GitHub repositories retrieved successfully');
}

export async function connectVercelController(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const result = await vercelIntegrationService.getAuthorizationUrl(userId);
  sendSuccess(res, result, 'Vercel authorization URL generated successfully');
}

export async function callbackVercelController(req: Request, res: Response): Promise<void> {
  const code = typeof req.query.code === 'string' ? req.query.code : null;
  const state = typeof req.query.state === 'string' ? req.query.state : null;
  const error = typeof req.query.error === 'string' ? req.query.error : null;
  const errorDesc =
    typeof req.query.error_description === 'string' ? req.query.error_description : error;

  const mobileScheme = env.integrations.mobileScheme.replace(/\/+$/, '');

  if (error || !code || !state) {
    const message = errorDesc || 'Vercel authorization was cancelled or failed';
    res.redirect(
      `${mobileScheme}/oauth/callback?provider=vercel&status=error&message=${encodeURIComponent(message)}`
    );
    return;
  }

  try {
    await vercelIntegrationService.handleOAuthCallback(code, state);
    res.redirect(`${mobileScheme}/oauth/callback?provider=vercel&status=success`);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to complete Vercel authorization';
    res.redirect(
      `${mobileScheme}/oauth/callback?provider=vercel&status=error&message=${encodeURIComponent(message)}`
    );
  }
}

export async function getVercelStatusController(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const status = await vercelIntegrationService.getStatus(userId);
  sendSuccess(res, status, 'Vercel integration status retrieved successfully');
}

export async function disconnectVercelController(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const result = await vercelIntegrationService.disconnect(userId);
  sendSuccess(res, result, 'Vercel account disconnected successfully');
}

export async function listVercelProjectsController(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 50;

  const result = await vercelIntegrationService.listProjects(userId, { search, limit });
  sendSuccess(res, result, 'Vercel projects retrieved successfully');
}
