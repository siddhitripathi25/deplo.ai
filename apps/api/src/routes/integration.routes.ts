/**
 * src/routes/integration.routes.ts
 *
 * Routes for GitHub and Vercel OAuth account integrations.
 * Mounted at /api/v1/integrations.
 */

import { Router } from 'express';

import {
  callbackGitHubController,
  callbackVercelController,
  connectGitHubController,
  connectVercelController,
  disconnectGitHubController,
  disconnectVercelController,
  getGitHubStatusController,
  getVercelStatusController,
  listGitHubRepositoriesController,
  listVercelProjectsController,
} from '../controllers/integration.controller';
import { authenticate } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// --- GitHub Integration ---
// Public OAuth callback from GitHub browser redirect
router.get('/github/callback', asyncHandler(callbackGitHubController));

// Authenticated GitHub endpoints
router.get('/github/connect', authenticate, asyncHandler(connectGitHubController));
router.get('/github/status', authenticate, asyncHandler(getGitHubStatusController));
router.delete('/github/disconnect', authenticate, asyncHandler(disconnectGitHubController));
router.get('/github/repositories', authenticate, asyncHandler(listGitHubRepositoriesController));

// --- Vercel Integration ---
// Public OAuth callback from Vercel browser redirect
router.get('/vercel/callback', asyncHandler(callbackVercelController));

// Authenticated Vercel endpoints
router.get('/vercel/connect', authenticate, asyncHandler(connectVercelController));
router.get('/vercel/status', authenticate, asyncHandler(getVercelStatusController));
router.delete('/vercel/disconnect', authenticate, asyncHandler(disconnectVercelController));
router.get('/vercel/projects', authenticate, asyncHandler(listVercelProjectsController));

export default router;
