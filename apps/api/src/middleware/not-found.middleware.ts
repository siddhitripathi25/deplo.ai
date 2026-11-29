/**
 * src/middleware/not-found.middleware.ts
 *
 * Consistent 404 JSON response for unmatched API routes.
 */

import { RequestHandler } from 'express';
import { sendError } from '../utils/apiResponse';

export const notFoundMiddleware: RequestHandler = (req, res) => {
  sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`, 'ROUTE_NOT_FOUND');
};
