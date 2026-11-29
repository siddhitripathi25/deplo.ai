/**
 * src/routes/deployment.routes.ts
 *
 * Authenticated deployment-record routes mounted at /api/v1/deployments.
 * POST /:deploymentId/logs is an internal ingestion endpoint for a future
 * provider integration or authorized testing; it does not trigger deployments.
 */

import { Router } from 'express';

import {
  getBuildLogsController,
  getDeploymentController,
  ingestBuildLogsController,
  listDeploymentsController,
} from '../controllers/deployment.controller';
import { authenticate } from '../middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  deploymentIdValidator,
  ingestBuildLogsValidator,
  listBuildLogsValidator,
  listDeploymentsValidator,
} from '../validators/deployment.validators';

const router = Router();

router.use(authenticate);

router.get('/', listDeploymentsValidator, asyncHandler(listDeploymentsController));

router.get(
  '/:deploymentId/logs',
  deploymentIdValidator,
  listBuildLogsValidator,
  asyncHandler(getBuildLogsController)
);
router.post(
  '/:deploymentId/logs',
  deploymentIdValidator,
  ...ingestBuildLogsValidator,
  asyncHandler(ingestBuildLogsController)
);

router.get('/:deploymentId', deploymentIdValidator, asyncHandler(getDeploymentController));

export default router;
