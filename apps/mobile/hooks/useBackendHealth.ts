/**
 * apps/mobile/hooks/useBackendHealth.ts
 *
 * Custom React hook for polling and tracking backend connection status in real-time.
 */

import { useCallback, useEffect, useState } from 'react';
import { checkBackendHealth, HealthCheckResult } from '../services/healthService';

export type HealthStatus = 'checking' | 'connected' | 'unavailable' | 'error';

export interface UseBackendHealthReturn {
  status: HealthStatus;
  data: HealthCheckResult | null;
  isLoading: boolean;
  checkHealth: () => Promise<void>;
}

export function useBackendHealth(): UseBackendHealthReturn {
  const [status, setStatus] = useState<HealthStatus>('checking');
  const [data, setData] = useState<HealthCheckResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const checkHealth = useCallback(async () => {
    setIsLoading(true);
    setStatus('checking');

    try {
      const result = await checkBackendHealth();
      setData(result);
      setStatus(result.status);
    } catch {
      setStatus('unavailable');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return {
    status,
    data,
    isLoading,
    checkHealth,
  };
}
