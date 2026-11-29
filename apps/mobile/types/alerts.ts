/**
 * apps/mobile/types/alerts.ts
 *
 * Types for developer notifications, build failure alerts,
 * and uptime incident alerts.
 */

export type AlertCategory = 'deployments' | 'monitoring';

export type AlertSeverity = 'critical' | 'warning' | 'success' | 'info';

export interface AlertItem {
  id: string;
  title: string;
  description: string;
  category: AlertCategory;
  severity: AlertSeverity;
  createdAt: string; // ISO string
  read: boolean;
  projectId?: string;
  projectName: string;
  deploymentId?: string;
  monitorId?: string;
  targetUrl?: string;
}
