/**
 * src/utils/pagination.ts
 *
 * Shared offset-pagination parsing and metadata for versioned list endpoints.
 */

import type { PaginationMeta } from '../types/project.types';

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export interface ParsedPagination extends PaginationParams {
  sortOrder: 'asc' | 'desc';
}

function toPositiveInteger(value: unknown, fallback: number, max: number): number {
  if (value === undefined || value === '') {
    return fallback;
  }
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    return fallback;
  }
  return Math.min(parsed, max);
}

export function parsePagination(query: object, defaultLimit = 10): PaginationParams {
  const source = query as Record<string, unknown>;
  const page = toPositiveInteger(source.page, 1, 100000);
  const limit = toPositiveInteger(source.limit, defaultLimit, 100);
  return { page, limit, skip: (page - 1) * limit };
}

export function parseSortOrder(value: unknown): 'asc' | 'desc' {
  return value === 'asc' ? 'asc' : 'desc';
}

export function buildPagination(total: number, page: number, limit: number): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}
