/**
 * src/routes/project.routes.ts
 *
 * Authenticated project-management routes mounted at /api/v1/projects.
 * Nested deployment routes are included here because they validate the parent
 * project ID and ownership before touching deployment records.
 */

import { Router } from 'express';

import { registerWebsiteController } from '../controllers/monitoring.controller';
import {
  connectVercelProjectController,
  createProjectController,
  deleteProjectController,
  getProjectController,
  getProviderDeploymentController,
  getProviderDeploymentsController,
  importGitHubRepositoryController,
  listProjectsController,
  updateProjectController,
} from '../controllers/project.controller';
import {
  createDeploymentController,
  listProjectDeploymentsController,
} from '../controllers/deployment.controller';
import { authenticate } from '../middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createDeploymentValidator,
  listDeploymentsValidator,
} from '../validators/deployment.validators';
import { createWebsiteValidator } from '../validators/monitoring.validators';
import {
  createProjectValidator,
  listProjectsValidator,
  projectIdValidator,
  updateProjectValidator,
} from '../validators/project.validators';

const router = Router();

router.use(authenticate);

router.get('/', listProjectsValidator, asyncHandler(listProjectsController));
router.post('/', ...createProjectValidator, asyncHandler(createProjectController));
router.post('/import/github', asyncHandler(importGitHubRepositoryController));

router.get(
  '/:projectId/deployments',
  projectIdValidator,
  listDeploymentsValidator,
  asyncHandler(listProjectDeploymentsController)
);
router.post(
  '/:projectId/deployments',
  projectIdValidator,
  ...createDeploymentValidator,
  asyncHandler(createDeploymentController)
);

router.get(
  '/:projectId/provider-deployments',
  projectIdValidator,
  asyncHandler(getProviderDeploymentsController)
);
router.get(
  '/:projectId/provider-deployments/:deploymentId',
  projectIdValidator,
  asyncHandler(getProviderDeploymentController)
);

router.post(
  '/:projectId/connect-vercel',
  projectIdValidator,
  asyncHandler(connectVercelProjectController)
);

router.post(
  '/:projectId/monitoring',
  projectIdValidator,
  ...createWebsiteValidator,
  asyncHandler(registerWebsiteController)
);

router.get('/:projectId', projectIdValidator, asyncHandler(getProjectController));
router.patch(
  '/:projectId',
  projectIdValidator,
  ...updateProjectValidator,
  asyncHandler(updateProjectController)
);
router.delete('/:projectId', projectIdValidator, asyncHandler(deleteProjectController));

export default router;
