/**
 * src/middleware/auth.middleware.ts
 *
 * Reusable access-token middleware. A valid token resolves to a database user
 * and attaches only safe identity fields to `req.authUser`.
 */

import { RequestHandler } from 'express';

import { prisma } from '../config/prisma';
import { verifyAccessToken } from '../services/token.service';
import { ApiError } from '../utils/ApiError';

export const authenticate: RequestHandler = (req, _res, next) => {
  void (async () => {
    const authorization = req.headers.authorization;
    const match = authorization?.match(/^Bearer\s+(.+)$/i);

    if (!match) {
      throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
    }

    const payload = verifyAccessToken(match[1].trim());

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        tokenVersion: true,
      },
    });

    if (!user || user.tokenVersion !== payload.ver) {
      throw new ApiError(401, 'Session is no longer valid', 'UNAUTHORIZED');
    }

    req.authUser = {
      id: user.id,
      name: user.name ?? '',
      email: user.email,
    };
  })()
    .then(() => next())
    .catch(next);
};
