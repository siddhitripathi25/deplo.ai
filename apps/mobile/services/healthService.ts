/**
 * apps/mobile/services/healthService.ts
 *
 * Backend Diagnostics and Health Service for deplo.ai.
 * Connects to GET /api/health to measure connectivity, response time, and DB status.
 */

import { apiRequest } from './apiClient';

export interface HealthApiResponse {
  success: boolean;
  message: string;
  database?: 'connected' | 'disconnected' | 'error' | string;
}

export interface HealthCheckResult {
  ok: boolean;
  status: 'connected' | 'unavailable' | 'error';
  message: string;
  database?: string;
  latencyMs?: number;
  timestamp: string;
}

/**
 * Checks connection to the backend and records latency
 */
export async function checkBackendHealth(): Promise<HealthCheckResult> {
  const startTime = Date.now();
  const timestamp = new Date().toLocaleTimeString();

  try {
    const data = await apiRequest<HealthApiResponse>('/health', { timeoutMs: 5000 });
    const latencyMs = Date.now() - startTime;

    if (data.success) {
      return {
        ok: true,
        status: 'connected',
        message: data.message || 'deplo.ai API is online',
        database: data.database || 'unknown',
        latencyMs,
        timestamp,
      };
    } else {
      return {
        ok: false,
        status: 'error',
        message: data.message || 'API reported unhealthy status',
        database: data.database,
        latencyMs,
        timestamp,
      };
    }
  } catch (error: unknown) {
    const latencyMs = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Backend unreachable';

    return {
      ok: false,
      status: 'unavailable',
      message: errorMessage,
      latencyMs,
      timestamp,
    };
  }
}
