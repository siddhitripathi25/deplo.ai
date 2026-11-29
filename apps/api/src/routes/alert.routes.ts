/** Authenticated in-app alert routes mounted at /api/v1/alerts. */

import { Router } from 'express';

import {
  getUnreadCountController,
  listAlertsController,
  markAlertReadController,
  markAllAlertsReadController,
} from '../controllers/alert.controller';
import { authenticate } from '../middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { alertIdValidator, listAlertsValidator } from '../validators/alert.validators';

const router = Router();

router.use(authenticate);

router.get('/', listAlertsValidator, asyncHandler(listAlertsController));
router.get('/unread-count', asyncHandler(getUnreadCountController));
router.patch('/read-all', asyncHandler(markAllAlertsReadController));
router.patch('/:alertId/read', alertIdValidator, asyncHandler(markAlertReadController));

export default router;
