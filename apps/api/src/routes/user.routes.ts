/**
 * src/routes/user.routes.ts
 *
 * Authenticated current-user endpoints mounted at /api/v1/users.
 */

import { Router } from 'express';

import {
  changeCurrentUserPassword,
  getCurrentUserController,
  updateCurrentUser,
} from '../controllers/user.controller';
import { authenticate } from '../middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  changePasswordValidator,
  updateProfileValidator,
} from '../validators/auth.validators';

const router = Router();

router.use(authenticate);

router.get('/me', asyncHandler(getCurrentUserController));
router.patch('/me', updateProfileValidator, asyncHandler(updateCurrentUser));
router.patch('/me/password', changePasswordValidator, asyncHandler(changeCurrentUserPassword));

export default router;
