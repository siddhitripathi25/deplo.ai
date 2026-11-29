/**
 * src/types/alert.types.ts
 *
 * In-app alert DTOs and notification preference DTOs. Alerts are database
 * records only; this phase does not deliver push notifications.
 */

export type AlertCategoryValue =
  | 'deployment_success'
  | 'deployment_failure'
  | 'website_down'
  | 'website_recovered'
  | 'deployments'
  | 'monitoring';

export type AlertSeverityValue = 'critical' | 'warning' | 'success' | 'info';

export interface AlertResponse {
  id: string;
  title: string;
  message: string;
  category: AlertCategoryValue;
  severity: AlertSeverityValue;
  isRead: boolean;
  createdAt: string;
  projectId: string | null;
  projectName: string | null;
  deploymentId: string | null;
  incidentId: string | null;
  websiteId: string | null;
  targetUrl: string | null;
}

export interface ListAlertsQuery {
  page?: number;
  limit?: number;
  category?: AlertCategoryValue;
  severity?: AlertSeverityValue;
  isRead?: boolean;
}

export interface AlertEventInput {
  userId: string;
  category: AlertCategoryValue;
  severity: AlertSeverityValue;
  title: string;
  message: string;
  projectId?: string | null;
  deploymentId?: string | null;
  incidentId?: string | null;
}

export interface NotificationPreferencesResponse {
  userId: string;
  pushEnabled: boolean;
  deploymentSuccess: boolean;
  deploymentFailure: boolean;
  websiteDown: boolean;
  websiteRecovered: boolean;
  createdAt: string;
  updatedAt: string;
}

export type NotificationPreferencesInput = Partial<
  Pick<
    NotificationPreferencesResponse,
    'pushEnabled' | 'deploymentSuccess' | 'deploymentFailure' | 'websiteDown' | 'websiteRecovered'
  >
>;
