/**
 * apps/mobile/services/preferencesService.ts
 *
 * Authenticated notification-preference API calls. These flags control which
 * in-app alerts are generated; they do not enable push notification delivery.
 */

import type { ApiEnvelope } from '../types/auth';
import type { NotificationPreferences, NotificationPreferencesInput } from '../types/resources';
import { apiRequest } from './apiClient';
import { apiErrorMessage, unwrapEnvelope } from './apiHelpers';

function authHeaders(accessToken: string): Record<string, string> {
  return { Authorization: `Bearer ${accessToken}` };
}

export const preferencesService = {
  async get(accessToken: string): Promise<NotificationPreferences> {
    const response = await apiRequest<ApiEnvelope<NotificationPreferences>>(
      '/v1/notification-preferences',
      { method: 'GET', headers: authHeaders(accessToken) }
    );
    return unwrapEnvelope(response);
  },

  async update(
    accessToken: string,
    input: NotificationPreferencesInput
  ): Promise<NotificationPreferences> {
    const response = await apiRequest<ApiEnvelope<NotificationPreferences>>(
      '/v1/notification-preferences',
      { method: 'PATCH', headers: authHeaders(accessToken), body: JSON.stringify(input) }
    );
    return unwrapEnvelope(response);
  },
};

export { apiErrorMessage as preferencesErrorMessage };
