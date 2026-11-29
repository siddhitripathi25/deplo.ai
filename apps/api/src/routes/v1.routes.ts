/**
 * src/routes/v1.routes.ts
 *
 * Version 1 API router. All new resources live under /api/v1.
 */

import { Router } from 'express';

import { getV1Health } from '../controllers/health.controller';
import { asyncHandler } from '../utils/asyncHandler';
import alertRouter from './alert.routes';
import authRouter from './auth.routes';
import deploymentRouter from './deployment.routes';
import integrationRouter from './integration.routes';
import monitoringRouter from './monitoring.routes';
import notificationPreferencesRouter from './notificationPreferences.routes';
import projectRouter from './project.routes';
import userRouter from './user.routes';

const router = Router();

router.get('/health', asyncHandler(getV1Health));
router.use('/auth', authRouter);
router.use('/users', userRouter);
router.use('/integrations', integrationRouter);
router.use('/projects', projectRouter);
router.use('/deployments', deploymentRouter);
router.use('/monitoring', monitoringRouter);
router.use('/alerts', alertRouter);
router.use('/notification-preferences', notificationPreferencesRouter);

export default router;
