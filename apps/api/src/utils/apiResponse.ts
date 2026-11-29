/**
 * src/utils/apiResponse.ts
 *
 * Consistent JSON response helpers for all `/api` routes.
 */

import { Response } from 'express';

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  code?: string;
  details?: unknown;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  message = 'Request completed successfully',
  statusCode = 200
): Response {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  } satisfies ApiSuccessResponse<T>);
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  code?: string,
  details?: unknown
): Response {
  const body: ApiErrorResponse = {
    success: false,
    message,
  };
  if (code) body.code = code;
  if (details !== undefined) body.details = details;

  return res.status(statusCode).json(body);
}
