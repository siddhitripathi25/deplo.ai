/**
 * src/validators/auth.validators.ts
 *
 * Request validation rules for authentication and user-management endpoints.
 * All rules are dependency-free and forward failures to central error handling.
 */

import { RequestHandler } from 'express';
import { ApiError } from '../utils/ApiError';
import { validateRequest, ValidationRule } from './validate';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HTTP_URL_PATTERN = /^https?:\/\/\S+$/i;

const nameRule: ValidationRule = {
  field: 'name',
  message: 'Name must be between 2 and 80 characters',
  validate: (value) =>
    typeof value === 'string' && value.trim().length >= 2 && value.trim().length <= 80,
};

const emailRule: ValidationRule = {
  field: 'email',
  message: 'A valid email address is required',
  validate: (value) => typeof value === 'string' && EMAIL_PATTERN.test(value.trim()),
};

/**
 * Password policy: 8–128 characters with at least one lowercase letter, one
 * uppercase letter, and one digit. Special characters are allowed but not
 * required, so common password managers remain compatible.
 */
const passwordRule: ValidationRule = {
  field: 'password',
  message:
    'Password must be 8–128 characters and include an uppercase letter, a lowercase letter, and a number',
  validate: (value) =>
    typeof value === 'string' &&
    value.length >= 8 &&
    value.length <= 128 &&
    /[a-z]/.test(value) &&
    /[A-Z]/.test(value) &&
    /\d/.test(value),
};

const currentPasswordRule: ValidationRule = {
  ...passwordRule,
  field: 'currentPassword',
  message: 'Current password is required',
};

const newPasswordRule: ValidationRule = {
  ...passwordRule,
  field: 'newPassword',
  message: passwordRule.message,
};

const avatarUrlRule: ValidationRule = {
  field: 'avatarUrl',
  message: 'avatarUrl must be null or an http(s) URL',
  validate: (value) =>
    value === null || (typeof value === 'string' && HTTP_URL_PATTERN.test(value.trim())),
};

export const registerValidator: RequestHandler = validateRequest('body', [
  nameRule,
  emailRule,
  passwordRule,
]);

export const loginValidator: RequestHandler = validateRequest('body', [emailRule, passwordRule]);

export const refreshValidator: RequestHandler = validateRequest('body', [
  {
    field: 'refreshToken',
    message: 'refreshToken is required',
    validate: (value) => typeof value === 'string' && value.trim().length > 0,
  },
]);

export const changePasswordValidator: RequestHandler = validateRequest('body', [
  currentPasswordRule,
  newPasswordRule,
]);

const profileRules = [
  {
    ...nameRule,
    validate: (value: unknown) => value === undefined || nameRule.validate(value),
  },
  avatarUrlRule,
];

/** Ensures PATCH /users/me only receives supported, non-empty profile fields. */
export const updateProfileValidator: RequestHandler = (req, _res, next) => {
  validateRequest('body', profileRules)(req, _res, (error?: unknown) => {
    if (error) {
      next(error);
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const hasAllowedField = body.name !== undefined || body.avatarUrl !== undefined;
    if (!hasAllowedField) {
      next(ApiError.badRequest('Provide at least one of name or avatarUrl'));
      return;
    }

    next();
  });
};
