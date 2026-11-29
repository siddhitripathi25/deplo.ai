/**
 * apps/mobile/services/apiHelpers.ts
 *
 * Shared helpers for resource services. The envelope shape matches the backend
 * `sendSuccess` response used by every /api/v1 endpoint.
 */

import type { ApiEnvelope } from '../types/auth';
import { authErrorMessage } from './authService';

/** Converts API failures into short, user-safe messages. */
export const apiErrorMessage = authErrorMessage;

export function unwrapEnvelope<T>(envelope: ApiEnvelope<T>): T {
  if (!envelope || envelope.success !== true || envelope.data === undefined) {
    throw new Error(envelope?.message || 'The API returned an unexpected response.');
  }
  return envelope.data;
}

/** Converts a ListParams object into a query string with only defined values. */
export function toQueryString(
  params: Record<string, string | number | boolean | undefined>
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search.append(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}
