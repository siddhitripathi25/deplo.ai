/**
 * src/routes/v1.routes.ts
 *
 * Version 1 API router. Future resources should be mounted here so all new
 * endpoints live under /api/v1.
 */

import { Router } from 'express';
import { getV1Health } from '../controllers/health.controller';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get('/health', asyncHandler(getV1Health));

export default router;
