/**
 * src/validators/project.validators.ts
 *
 * Validation for project creation, listing, updates, and project IDs.
 * Ownership is never accepted from the request body; it always comes from the
 * authenticated access token.
 */

import { NextFunction, Request, RequestHandler, Response } from 'express';

import { ApiError } from '../utils/ApiError';
import { validateRequest, ValidationRule } from './validate';

const HTTP_URL_PATTERN = /^https?:\/\/[^\s]+$/i;
const DOMAIN_PATTERN = /^(?=.{1,253}$)(?!-)[a-z0-9-]+(?:\.[a-z0-9-]+)*$/i;
export const ID_PATTERN = /^[a-zA-Z0-9_-]{8,64}$/;

export const PROJECT_PROVIDERS = ['vercel', 'github', 'netlify', 'cloudflare', 'manual'] as const;
export const DEPLOYMENT_STATUSES = ['ready', 'building', 'failed', 'queued', 'cancelled'] as const;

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

/** Blocks fields that must never be supplied by a client. */
export function rejectFields(fields: string[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rejected = fields.filter((field) => body[field] !== undefined);
    if (rejected.length > 0) {
      next(
        ApiError.badRequest('Unsupported field in request body', {
          fields: rejected.map((field) => ({
            field,
            message: `${field} cannot be set by the client`,
          })),
        })
      );
      return;
    }
    next();
  };
}

const projectIdRule: ValidationRule = {
  field: 'projectId',
  message: 'projectId is invalid',
  validate: (value) => typeof value === 'string' && ID_PATTERN.test(value),
};

const nameRule: ValidationRule = {
  field: 'name',
  message: 'name must be between 1 and 100 characters',
  validate: (value) =>
    typeof value === 'string' && value.trim().length >= 1 && value.trim().length <= 100,
};

const repositoryNameRule: ValidationRule = {
  field: 'repositoryName',
  message: 'repositoryName must be between 1 and 150 characters',
  validate: (value) =>
    typeof value === 'string' && value.trim().length >= 1 && value.trim().length <= 150,
};

const repositoryUrlRule: ValidationRule = {
  field: 'repositoryUrl',
  message: 'repositoryUrl must be an http(s) URL',
  validate: (value) =>
    typeof value === 'string' && value.length <= 500 && HTTP_URL_PATTERN.test(value.trim()),
};

const frameworkRule: ValidationRule = {
  field: 'framework',
  message: 'framework must be between 1 and 80 characters',
  validate: (value) =>
    typeof value === 'string' && value.trim().length >= 1 && value.trim().length <= 80,
};

const productionDomainRule: ValidationRule = {
  field: 'productionDomain',
  message: 'productionDomain must be a valid hostname without protocol or path',
  validate: (value) => typeof value === 'string' && DOMAIN_PATTERN.test(value.trim()),
};

const providerRule: ValidationRule = {
  field: 'provider',
  message: `provider must be one of: ${PROJECT_PROVIDERS.join(', ')}`,
  validate: (value) => typeof value === 'string' && PROJECT_PROVIDERS.includes(value as never),
};

const statusRule: ValidationRule = {
  field: 'status',
  message: `status must be one of: ${DEPLOYMENT_STATUSES.join(', ')}`,
  validate: (value) => typeof value === 'string' && DEPLOYMENT_STATUSES.includes(value as never),
};

const sortOrderRule: ValidationRule = {
  field: 'sortOrder',
  message: 'sortOrder must be asc or desc',
  validate: (value) => value === undefined || value === 'asc' || value === 'desc',
};

const searchRule: ValidationRule = {
  field: 'search',
  message: 'search must be a string of at most 100 characters',
  validate: (value) => value === undefined || (typeof value === 'string' && value.length <= 100),
};

const noOwnerFields = rejectFields(['userId', 'id', 'createdAt', 'updatedAt', 'providerProjectId']);

export const createProjectValidator: RequestHandler[] = [
  noOwnerFields,
  validateRequest('body', [
    nameRule,
    repositoryNameRule,
    repositoryUrlRule,
    frameworkRule,
    productionDomainRule,
    providerRule,
  ]),
];

export const updateProjectValidator: RequestHandler[] = [
  rejectFields(['userId', 'id', 'createdAt', 'updatedAt', 'provider', 'providerProjectId']),
  validateRequest('body', [
    optional(nameRule),
    optional(repositoryNameRule),
    optional(repositoryUrlRule),
    optional(frameworkRule),
    optional(productionDomainRule),
  ]),
  (req: Request, _res: Response, next: NextFunction) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const allowed = ['name', 'repositoryName', 'repositoryUrl', 'framework', 'productionDomain'];
    if (!allowed.some((field) => body[field] !== undefined)) {
      next(ApiError.badRequest('Provide at least one supported project field'));
      return;
    }
    next();
  },
];

export const listProjectsValidator: RequestHandler = validateRequest('query', [
  integerRule('page', 1, 100000),
  integerRule('limit', 1, 100),
  searchRule,
  optional(statusRule),
  optional(providerRule),
  sortOrderRule,
]);

export const projectIdValidator: RequestHandler = validateRequest('params', [projectIdRule]);
