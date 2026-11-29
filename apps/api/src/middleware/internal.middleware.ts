/**
 * src/middleware/internal.middleware.ts
 *
 * Gate for authenticated internal ingestion routes. The route is invisible
 * (404) unless a shared secret is configured, and comparisons are constant-time.
 * Ordinary users cannot submit arbitrary monitoring results.
 */

import { createHash, timingSafeEqual } from 'node:crypto';
import { RequestHandler } from 'express';

import { ApiError } from '../utils/ApiError';

const HEADER_NAME = 'x-ingest-secret';

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

export const requireInternalIngestSecret: RequestHandler = (req, _res, next) => {
  const configured = process.env.MONITORING_INGEST_SECRET?.trim();
  if (!configured || configured.length < 16) {
    next(ApiError.notFound('Not found'));
    return;
  }

  const supplied = req.header(HEADER_NAME);
  const suppliedDigest = digest(supplied ?? '');
  const configuredDigest = digest(configured);
  if (!supplied || !timingSafeEqual(suppliedDigest, configuredDigest)) {
    next(new ApiError(401, 'Invalid ingestion credentials', 'UNAUTHORIZED'));
    return;
  }
  next();
};
