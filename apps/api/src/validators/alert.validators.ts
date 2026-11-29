/**
 * src/validators/alert.validators.ts
 *
 * Validation for user alert queries and notification preference updates.
 */

import { NextFunction, Request, RequestHandler, Response } from 'express';

import { ApiError } from '../utils/ApiError';
import { ID_PATTERN, rejectFields } from './project.validators';
import { validateRequest, ValidationRule } from './validate';

export const ALERT_CATEGORIES = [
  'deployment_success',
  'deployment_failure',
  'website_down',
  'website_recovered',
  'deployments',
  'monitoring',
] as const;
export const ALERT_SEVERITIES = ['critical', 'warning', 'success', 'info'] as const;

function firstString(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

function integerRule(field: string, min: number, max: number): ValidationRule {
  return {
    field,
    message: `${field} must be an integer between ${min} and ${max}`,
    validate: (value) => {
      const raw = firstString(value);
      if (raw === undefined || raw === '') {
        return true;
      }
      const parsed = typeof raw === 'number' ? raw : Number(raw);
      return Number.isInteger(parsed) && parsed >= min && parsed <= max;
    },
  };
}

const enumQueryRule = (field: string, values: readonly string[]): ValidationRule => ({
  field,
  message: `${field} must be one of: ${values.join(', ')}`,
  validate: (value) => value === undefined || (typeof value === 'string' && values.includes(value)),
});

export const listAlertsValidator: RequestHandler = validateRequest('query', [
  integerRule('page', 1, 100000),
  integerRule('limit', 1, 100),
  enumQueryRule('category', ALERT_CATEGORIES),
  enumQueryRule('severity', ALERT_SEVERITIES),
  {
    field: 'isRead',
    message: 'isRead must be true or false',
    validate: (value) => value === undefined || value === 'true' || value === 'false',
  },
]);

export const alertIdValidator: RequestHandler = validateRequest('params', [
  {
    field: 'alertId',
    message: 'alertId is invalid',
    validate: (value) => typeof value === 'string' && ID_PATTERN.test(value),
  },
]);

export const updatePreferencesValidator: RequestHandler[] = [
  rejectFields(['userId', 'id', 'createdAt', 'updatedAt']),
  validateRequest(
    'body',
    [
      'pushEnabled',
      'deploymentSuccess',
      'deploymentFailure',
      'websiteDown',
      'websiteRecovered',
    ].map((field) => ({
      field,
      message: `${field} must be a boolean`,
      validate: (value: unknown) => value === undefined || typeof value === 'boolean',
    }))
  ),
  (req: Request, _res: Response, next: NextFunction) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const allowed = [
      'pushEnabled',
      'deploymentSuccess',
      'deploymentFailure',
      'websiteDown',
      'websiteRecovered',
    ];
    if (!allowed.some((field) => body[field] !== undefined)) {
      next(ApiError.badRequest('Provide at least one notification preference'));
      return;
    }
    next();
  },
];
