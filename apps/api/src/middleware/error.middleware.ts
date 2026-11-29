/**
 * src/middleware/error.middleware.ts
 *
 * Centralized error handler. Operational ApiError instances expose their
 * intentional message/code; unexpected errors return a generic message in
 * production. Stack traces and database details are never returned.
 */

import { ErrorRequestHandler } from 'express';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';
import { sendError } from '../utils/apiResponse';
import { logError } from '../utils/logger';

const BODY_ERROR_TYPES = new Set(['entity.parse.failed', 'entity.too.large']);

export const errorMiddleware: ErrorRequestHandler = (err, req, res, _next) => {
  logError('Error', `${req.method} ${req.originalUrl}`, err);

  if (err instanceof ApiError) {
    sendError(
      res,
      err.statusCode,
      err.message,
      err.code,
      env.isProduction ? undefined : err.details
    );
    return;
  }

  const errorType = (err as { type?: unknown }).type;
  if (typeof errorType === 'string' && BODY_ERROR_TYPES.has(errorType)) {
    sendError(res, 400, 'Invalid request body', 'INVALID_REQUEST_BODY');
    return;
  }

  sendError(res, 500, 'An unexpected error occurred', 'INTERNAL_ERROR');
};
