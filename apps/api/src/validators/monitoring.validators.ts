/**
 * src/validators/monitoring.validators.ts
 *
 * Validation for monitored-website configuration, check/incident history, and
 * the secret-protected internal check ingestion route. Ownership fields are
 * never accepted from a request body.
 */

import { NextFunction, Request, RequestHandler, Response } from 'express';

import { ApiError } from '../utils/ApiError';
import { ID_PATTERN, rejectFields } from './project.validators';
import { validateRequest, ValidationRule } from './validate';

export const MONITORING_STATUSES = ['up', 'down', 'operational', 'degraded', 'unknown'] as const;
export const INCIDENT_STATUSES = [
  'open',
  'resolved',
  'investigating',
  'identified',
  'monitoring',
] as const;

function firstString(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

function optional(rule: ValidationRule): ValidationRule {
  return {
    ...rule,
    validate: (value) => value === undefined || value === '' || rule.validate(value),
  };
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

function isHttpUrl(value: unknown): boolean {
  if (typeof value !== 'string' || value.trim().length === 0 || value.length > 500) {
    return false;
  }
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isIsoDate(value: unknown): boolean {
  if (typeof value !== 'string') {
    return false;
  }
  const timestamp = Date.parse(value);
  return !Number.isNaN(timestamp) && /^\d{4}-\d{2}-\d{2}T/.test(value);
}

const urlRule: ValidationRule = {
  field: 'url',
  message: 'url must be a valid http or https URL',
  validate: isHttpUrl,
};

const displayNameRule: ValidationRule = {
  field: 'displayName',
  message: 'displayName must be between 1 and 100 characters',
  validate: (value) =>
    typeof value === 'string' && value.trim().length >= 1 && value.trim().length <= 100,
};

const intervalRule = integerRule('checkIntervalSeconds', 30, 86400);

const booleanRule = (field: string): ValidationRule => ({
  field,
  message: `${field} must be a boolean`,
  validate: (value) => typeof value === 'boolean',
});

const booleanQueryRule = (field: string): ValidationRule => ({
  field,
  message: `${field} must be true or false`,
  validate: (value) => value === undefined || value === 'true' || value === 'false',
});

const statusRule = (field: string, values: readonly string[]): ValidationRule => ({
  field,
  message: `${field} must be one of: ${values.join(', ')}`,
  validate: (value) => value === undefined || (typeof value === 'string' && values.includes(value)),
});

const searchRule: ValidationRule = {
  field: 'search',
  message: 'search must be a string of at most 100 characters',
  validate: (value) => value === undefined || (typeof value === 'string' && value.length <= 100),
};

const idRule = (field: string): ValidationRule => ({
  field,
  message: `${field} is invalid`,
  validate: (value) => typeof value === 'string' && ID_PATTERN.test(value),
});

const sortOrderRule: ValidationRule = {
  field: 'sortOrder',
  message: 'sortOrder must be asc or desc',
  validate: (value) => value === undefined || value === 'asc' || value === 'desc',
};

const readOnlyFields = [
  'userId',
  'id',
  'status',
  'lastCheckedAt',
  'uptimePercentage',
  'averageResponseTime',
  'createdAt',
  'updatedAt',
];

export const createWebsiteValidator: RequestHandler[] = [
  rejectFields([...readOnlyFields, 'isEnabled']),
  validateRequest('body', [urlRule, optional(displayNameRule), optional(intervalRule)]),
];

export const updateWebsiteValidator: RequestHandler[] = [
  rejectFields([...readOnlyFields, 'projectId']),
  validateRequest('body', [
    optional(urlRule),
    optional(displayNameRule),
    optional(booleanRule('isEnabled')),
    optional(intervalRule),
  ]),
  (req: Request, _res: Response, next: NextFunction) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const allowed = ['url', 'displayName', 'isEnabled', 'checkIntervalSeconds'];
    if (!allowed.some((field) => body[field] !== undefined)) {
      next(ApiError.badRequest('Provide at least one supported monitoring field'));
      return;
    }
    next();
  },
];

export const listWebsitesValidator: RequestHandler = validateRequest('query', [
  integerRule('page', 1, 100000),
  integerRule('limit', 1, 100),
  searchRule,
  statusRule('status', MONITORING_STATUSES),
  booleanQueryRule('isEnabled'),
  optional(idRule('projectId')),
  sortOrderRule,
]);

export const listChecksValidator: RequestHandler = validateRequest('query', [
  integerRule('page', 1, 100000),
  integerRule('limit', 1, 100),
  statusRule('status', MONITORING_STATUSES),
  optional({ field: 'from', message: 'from must be an ISO date', validate: isIsoDate }),
  optional({ field: 'to', message: 'to must be an ISO date', validate: isIsoDate }),
]);

export const listIncidentsValidator: RequestHandler = validateRequest('query', [
  integerRule('page', 1, 100000),
  integerRule('limit', 1, 100),
  statusRule('status', INCIDENT_STATUSES),
]);

export const websiteIdValidator: RequestHandler = validateRequest('params', [idRule('websiteId')]);

export const recordCheckValidator: RequestHandler[] = [
  rejectFields(['userId', 'id', 'createdAt', 'updatedAt', 'monitoredWebsiteId']),
  validateRequest('body', [
    idRule('websiteId'),
    statusRule('status', ['up', 'down']),
    integerRule('statusCode', 100, 599),
    integerRule('responseTimeMs', 0, 600000),
    {
      field: 'errorMessage',
      message: 'errorMessage must be a string of at most 1000 characters',
      validate: (value) =>
        value === undefined || (typeof value === 'string' && value.length <= 1000),
    },
    optional({ field: 'checkedAt', message: 'checkedAt must be an ISO date', validate: isIsoDate }),
  ]),
];
