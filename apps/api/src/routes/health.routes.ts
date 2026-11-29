/**
 * src/routes/health.routes.ts
 *
 * Legacy health route kept at GET /api/health for the existing mobile client.
 */

import { Router } from 'express';
import { getHealth } from '../controllers/health.controller';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get('/health', asyncHandler(getHealth));

export default router;
