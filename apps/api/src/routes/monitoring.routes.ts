/**
 * src/routes/monitoring.routes.ts
 *
 * Authenticated monitored-website routes mounted at /api/v1/monitoring.
 * The internal check recorder additionally requires a configured shared secret.
 */

import { Router } from 'express';

import {
  deleteWebsiteController,
  getWebsiteController,
  listChecksController,
  listIncidentsController,
  listWebsitesController,
  recordCheckController,
  updateWebsiteController,
} from '../controllers/monitoring.controller';
import { authenticate, requireInternalIngestSecret } from '../middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  listChecksValidator,
  listIncidentsValidator,
  listWebsitesValidator,
  recordCheckValidator,
  updateWebsiteValidator,
  websiteIdValidator,
} from '../validators/monitoring.validators';

const router = Router();

router.use(authenticate);

router.post(
  '/internal/checks',
  requireInternalIngestSecret,
  ...recordCheckValidator,
  asyncHandler(recordCheckController)
);

router.get('/websites', listWebsitesValidator, asyncHandler(listWebsitesController));
router.get('/websites/:websiteId', websiteIdValidator, asyncHandler(getWebsiteController));
router.patch(
  '/websites/:websiteId',
  websiteIdValidator,
  ...updateWebsiteValidator,
  asyncHandler(updateWebsiteController)
);
router.delete('/websites/:websiteId', websiteIdValidator, asyncHandler(deleteWebsiteController));
router.get(
  '/websites/:websiteId/checks',
  websiteIdValidator,
  listChecksValidator,
  asyncHandler(listChecksController)
);
router.get(
  '/websites/:websiteId/incidents',
  websiteIdValidator,
  listIncidentsValidator,
  asyncHandler(listIncidentsController)
);

export default router;
