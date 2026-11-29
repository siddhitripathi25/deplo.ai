/**
 * src/utils/asyncHandler.ts
 *
 * Express 4 does not forward rejected promises from async route handlers to
 * error middleware automatically. Wrap async handlers with this helper.
 */

import { NextFunction, Request, RequestHandler, Response } from 'express';

export type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<unknown>;

export function asyncHandler(handler: AsyncRequestHandler): RequestHandler {
  return (req, res, next) => {
    void Promise.resolve(handler(req, res, next)).catch(next);
  };
}
