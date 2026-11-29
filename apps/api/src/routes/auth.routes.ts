/**
 * src/routes/auth.routes.ts
 *
 * Public and protected authentication endpoints mounted at /api/v1/auth.
 * Every route is rate limited because all of them handle credentials or tokens.
 */

import { Router } from 'express';

import {
  login,
  logout,
  logoutAll,
  refresh,
  register,
} from '../controllers/auth.controller';
import { authenticate, authRateLimiter } from '../middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  loginValidator,
  refreshValidator,
  registerValidator,
} from '../validators/auth.validators';

const router = Router();

router.use(authRateLimiter);

router.post('/register', registerValidator, asyncHandler(register));
router.post('/login', loginValidator, asyncHandler(login));
router.post('/refresh', refreshValidator, asyncHandler(refresh));
router.post('/logout', asyncHandler(logout));
router.post('/logout-all', authenticate, asyncHandler(logoutAll));

export default router;
