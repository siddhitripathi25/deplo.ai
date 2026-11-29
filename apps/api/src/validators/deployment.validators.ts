/**
 * src/validators/deployment.validators.ts
 *
 * Validation for database-backed deployment records and build-log ingestion.
 * These endpoints are for authorized internal ingestion/development; they do
 * not trigger real Vercel deployments.
 */

import { NextFunction, Request, RequestHandler, Response } from 'express';

import { ApiError } from '../utils/ApiError';
import { validateRequest, ValidationRule } from './validate';
import { ID_PATTERN, rejectFields } from './project.validators';

export const DEPLOYMENT_ENVIRONMENTS = ['production', 'preview', 'staging'] as const;
export const DEPLOYMENT_TRIGGERS = ['git_push', 'manual', 'rollback', 'hook'] as const;
export const BUILD_LOG_LEVELS = ['INFO', 'WARN', 'ERROR'] as const;
export const DEPLOYMENT_SORT_FIELDS = ['createdAt', 'startedAt'] as const;

function firstString(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

function optional(rule: ValidationRule): ValidationRule {
  return { ...rule, validate: (value) => value === undefined || rule.validate(value) };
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

function isoDateRule(field: string): ValidationRule {
  return {
    field,
    message: `${field} must be a valid ISO 8601 date-time string`,
    validate: (value) => {
      if (typeof value !== 'string' || value.length > 40) {
        return false;
      }
      const timestamp = Date.parse(value);
      return Number.isFinite(timestamp);
    },
  };
}

const deploymentIdRule: ValidationRule = {
  field: 'deploymentId',
  message: 'deploymentId is invalid',
  validate: (value) => typeof value === 'string' && ID_PATTERN.test(value),
};

const statusRule: ValidationRule = {
  field: 'status',
  message: `status must be one of: ready, building, failed, queued, cancelled`,
  validate: (value) =>
    typeof value === 'string' &&
    ['ready', 'building', 'failed', 'queued', 'cancelled'].includes(value),
};

const environmentRule: ValidationRule = {
  field: 'environment',
  message: `environment must be one of: ${DEPLOYMENT_ENVIRONMENTS.join(', ')}`,
  validate: (value) =>
    typeof value === 'string' && DEPLOYMENT_ENVIRONMENTS.includes(value as never),
};

const triggerRule: ValidationRule = {
  field: 'triggerType',
  message: `triggerType must be one of: ${DEPLOYMENT_TRIGGERS.join(', ')}`,
  validate: (value) => typeof value === 'string' && DEPLOYMENT_TRIGGERS.includes(value as never),
};

const branchRule: ValidationRule = {
  field: 'branch',
  message: 'branch must be between 1 and 200 characters',
  validate: (value) =>
    typeof value === 'string' && value.trim().length >= 1 && value.trim().length <= 200,
};

const commitHashRule: ValidationRule = {
  field: 'commitHash',
  message: 'commitHash must be between 1 and 100 characters',
  validate: (value) =>
    typeof value === 'string' && value.trim().length >= 1 && value.trim().length <= 100,
};

const httpUrlRule = (field: string): ValidationRule => ({
  field,
  message: `${field} must be an http(s) URL`,
  validate: (value) =>
    typeof value === 'string' && value.length <= 1000 && /^https?:\/\/[^\s]+$/i.test(value.trim()),
});

const noOwnerFields = rejectFields(['id', 'projectId', 'userId', 'createdAt', 'updatedAt']);

export const createDeploymentValidator: RequestHandler[] = [
  noOwnerFields,
  validateRequest('body', [
    optional({
      field: 'providerDeploymentId',
      message: 'providerDeploymentId must be a non-empty string',
      validate: (value) =>
        typeof value === 'string' && value.trim().length > 0 && value.length <= 200,
    }),
    statusRule,
    environmentRule,
    branchRule,
    commitHashRule,
    optional({
      field: 'commitMessage',
      message: 'commitMessage must be a string of at most 500 characters',
      validate: (value) => typeof value === 'string' && value.length <= 500,
    }),
    triggerRule,
    optional(httpUrlRule('deploymentUrl')),
    isoDateRule('startedAt'),
    optional(isoDateRule('completedAt')),
    optional(integerRule('duration', 0, 1000000)),
  ]),
  (req: Request, _res: Response, next: NextFunction) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (body.completedAt !== undefined) {
      const started = Date.parse(String(body.startedAt));
      const completed = Date.parse(String(body.completedAt));
      if (Number.isFinite(started) && Number.isFinite(completed) && completed < started) {
        next(ApiError.badRequest('completedAt cannot be earlier than startedAt'));
        return;
      }
    }
    next();
  },
];

const searchRule: ValidationRule = {
  field: 'search',
  message: 'search must be a string of at most 100 characters',
  validate: (value) => value === undefined || (typeof value === 'string' && value.length <= 100),
};

export const listDeploymentsValidator: RequestHandler = validateRequest('query', [
  integerRule('page', 1, 100000),
  integerRule('limit', 1, 100),
  searchRule,
  optional(statusRule),
  optional(environmentRule),
  optional({
    field: 'projectId',
    message: 'projectId is invalid',
    validate: (value) => typeof value === 'string' && ID_PATTERN.test(value),
  }),
  optional({
    field: 'sortBy',
    message: 'sortBy must be createdAt or startedAt',
    validate: (value) =>
      typeof value === 'string' && DEPLOYMENT_SORT_FIELDS.includes(value as never),
  }),
  optional({
    field: 'sortOrder',
    message: 'sortOrder must be asc or desc',
    validate: (value) => value === 'asc' || value === 'desc',
  }),
]);

export const deploymentIdValidator: RequestHandler = validateRequest('params', [deploymentIdRule]);

export const listBuildLogsValidator: RequestHandler = validateRequest('query', [
  integerRule('page', 1, 100000),
  integerRule('limit', 1, 100),
]);

export const ingestBuildLogsValidator: RequestHandler[] = [
  rejectFields(['deploymentId', 'createdAt', 'updatedAt']),
  validateRequest('body', [
    {
      field: 'logs',
      message: 'logs must be an array containing 1 to 100 entries',
      validate: (value) => Array.isArray(value) && value.length >= 1 && value.length <= 100,
    },
  ]),
  (req: Request, _res: Response, next: NextFunction) => {
    const logs = (req.body as { logs?: unknown[] }).logs ?? [];
    const issues: Array<{ field: string; message: string }> = [];

    logs.forEach((entry, index) => {
      if (typeof entry !== 'object' || entry === null) {
        issues.push({ field: `logs[${index}]`, message: 'Log entry must be an object' });
        return;
      }
      const log = entry as Record<string, unknown>;
      if (typeof log.level !== 'string' || !BUILD_LOG_LEVELS.includes(log.level as never)) {
        issues.push({
          field: `logs[${index}].level`,
          message: 'level must be INFO, WARN, or ERROR',
        });
      }
      if (
        typeof log.message !== 'string' ||
        log.message.trim().length < 1 ||
        log.message.length > 2000
      ) {
        issues.push({
          field: `logs[${index}].message`,
          message: 'message must be 1–2000 characters',
        });
      }
      if (!isoDateRule(`logs[${index}].timestamp`).validate(log.timestamp)) {
        issues.push({
          field: `logs[${index}].timestamp`,
          message: 'timestamp must be an ISO 8601 date-time string',
        });
      }
    });

    if (issues.length > 0) {
      next(ApiError.badRequest('Invalid build log entries', issues));
      return;
    }
    next();
  },
];
