/**
 * src/validators/validate.ts
 *
 * Dependency-free request validation structure. Feature routes can compose
 * rules for body, query, or params and forward failures to central error
 * handling as a 400 ApiError.
 */

import { RequestHandler } from 'express';
import { ApiError } from '../utils/ApiError';

export type ValidationTarget = 'body' | 'query' | 'params';

export interface ValidationRule {
  field: string;
  message: string;
  validate: (value: unknown) => boolean;
}

export interface ValidationIssue {
  field: string;
  message: string;
}

/** Validates selected request fields and returns 400 details on failure. */
export function validateRequest(target: ValidationTarget, rules: ValidationRule[]): RequestHandler {
  return (req, _res, next) => {
    const source = (req[target] ?? {}) as unknown as Record<string, unknown>;
    const issues: ValidationIssue[] = [];

    for (const rule of rules) {
      if (!rule.validate(source[rule.field])) {
        issues.push({ field: rule.field, message: rule.message });
      }
    }

    if (issues.length > 0) {
      next(ApiError.badRequest('Invalid request', issues));
      return;
    }

    next();
  };
}

export const validationRules = {
  requiredString: (field: string): ValidationRule => ({
    field,
    message: `${field} is required and must be a non-empty string`,
    validate: (value) => typeof value === 'string' && value.trim().length > 0,
  }),
  optionalString: (field: string): ValidationRule => ({
    field,
    message: `${field} must be a string when provided`,
    validate: (value) => value === undefined || (typeof value === 'string' && value.length > 0),
  }),
};
