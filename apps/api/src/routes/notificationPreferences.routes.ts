/** Authenticated notification-preference routes mounted at /api/v1/notification-preferences. */

import { Router } from 'express';

import {
  getPreferencesController,
  updatePreferencesController,
} from '../controllers/notificationPreferences.controller';
import { authenticate } from '../middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { updatePreferencesValidator } from '../validators/alert.validators';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(getPreferencesController));
router.patch('/', ...updatePreferencesValidator, asyncHandler(updatePreferencesController));

export default router;
