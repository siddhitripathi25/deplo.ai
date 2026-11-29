/**
 * src/utils/ApiError.ts
 *
 * Operational application error with an HTTP status and stable machine code.
 * Unexpected errors should remain plain `Error` instances so the central
 * middleware can treat them as internal server errors.
 */

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly isOperational = true;

  constructor(statusCode: number, message: string, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  static badRequest(message = 'Invalid request', details?: unknown): ApiError {
    return new ApiError(400, message, 'INVALID_REQUEST', details);
  }

  static notFound(message = 'Resource not found'): ApiError {
    return new ApiError(404, message, 'NOT_FOUND');
  }

  static conflict(message = 'Resource conflict'): ApiError {
    return new ApiError(409, message, 'CONFLICT');
  }

  static internal(message = 'An unexpected error occurred'): ApiError {
    return new ApiError(500, message, 'INTERNAL_ERROR');
  }
}
