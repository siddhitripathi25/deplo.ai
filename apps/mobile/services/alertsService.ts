/**
 * apps/mobile/services/alertsService.ts
 *
 * Authenticated in-app alert API calls and conversion into the existing AlertItem
 * UI shape. No push notification delivery is implied.
 */

import type { ApiEnvelope } from '../types/auth';
import type {
  AlertListData,
  AlertRecord,
  ApiAlertCategory,
  ApiAlertSeverity,
} from '../types/resources';
import type { AlertItem } from '../types/alerts';
import { apiRequest } from './apiClient';
import { apiErrorMessage, toQueryString, unwrapEnvelope } from './apiHelpers';

export interface AlertListParams {
  page?: number;
  limit?: number;
  category?: ApiAlertCategory;
  severity?: ApiAlertSeverity;
  isRead?: boolean;
}

function authHeaders(accessToken: string): Record<string, string> {
  return { Authorization: `Bearer ${accessToken}` };
}

export function toUiCategory(category: ApiAlertCategory): AlertItem['category'] {
  return category === 'website_down' ||
    category === 'website_recovered' ||
    category === 'monitoring'
    ? 'monitoring'
    : 'deployments';
}

export function toUiAlert(alert: AlertRecord): AlertItem {
  return {
    id: alert.id,
    title: alert.title,
    description: alert.message,
    category: toUiCategory(alert.category),
    categoryLabel: alert.category,
    severity: alert.severity,
    createdAt: alert.createdAt,
    read: alert.isRead,
    ...(alert.projectId ? { projectId: alert.projectId } : {}),
    projectName: alert.projectName ?? 'Account',
    ...(alert.deploymentId ? { deploymentId: alert.deploymentId } : {}),
    ...(alert.websiteId ? { monitorId: alert.websiteId } : {}),
    ...(alert.targetUrl ? { targetUrl: alert.targetUrl } : {}),
  };
}

export const alertsService = {
  async list(accessToken: string, params: AlertListParams = {}): Promise<AlertListData> {
    const query = toQueryString({
      page: params.page,
      limit: params.limit,
      category: params.category,
      severity: params.severity,
      isRead: params.isRead,
    });
    const response = await apiRequest<ApiEnvelope<AlertListData>>(`/v1/alerts${query}`, {
      method: 'GET',
      headers: authHeaders(accessToken),
    });
    return unwrapEnvelope(response);
  },

  async getUnreadCount(accessToken: string): Promise<number> {
    const response = await apiRequest<ApiEnvelope<{ count: number }>>('/v1/alerts/unread-count', {
      method: 'GET',
      headers: authHeaders(accessToken),
    });
    return unwrapEnvelope(response).count;
  },

  async markRead(
    accessToken: string,
    alertId: string
  ): Promise<{ alertId: string; unreadCount: number }> {
    const response = await apiRequest<ApiEnvelope<{ alertId: string; unreadCount: number }>>(
      `/v1/alerts/${alertId}/read`,
      { method: 'PATCH', headers: authHeaders(accessToken) }
    );
    return unwrapEnvelope(response);
  },

  async markAllRead(accessToken: string): Promise<{ updated: number; unreadCount: number }> {
    const response = await apiRequest<ApiEnvelope<{ updated: number; unreadCount: number }>>(
      '/v1/alerts/read-all',
      { method: 'PATCH', headers: authHeaders(accessToken) }
    );
    return unwrapEnvelope(response);
  },
};

export { apiErrorMessage as alertsErrorMessage };
