/**
 * apps/mobile/context/AlertsContext.tsx
 *
 * Shared API-backed alert state. The tab badge, header indicator, and Alerts
 * screen all read the same database-backed unread count.
 *
 * Alerts are in-app records only. This phase does not deliver push notifications.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { useAuth } from './AuthContext';
import { alertsErrorMessage, alertsService, toUiAlert } from '../services/alertsService';
import type { AlertItem } from '../types/alerts';

interface AlertsContextValue {
  alerts: AlertItem[];
  unreadCount: number;
  isLoading: boolean;
  isMutating: boolean;
  error: string | null;
  refreshAlerts: () => Promise<void>;
  refreshUnreadCount: () => Promise<number>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

const AlertsContext = createContext<AlertsContextValue | null>(null);

interface AlertsProviderProps {
  children: React.ReactNode;
}

export const AlertsProvider: React.FC<AlertsProviderProps> = ({ children }) => {
  const { user, requestWithAuth } = useAuth();
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshUnreadCount = useCallback(async (): Promise<number> => {
    const count = await requestWithAuth((accessToken) => alertsService.getUnreadCount(accessToken));
    setUnreadCount(count);
    return count;
  }, [requestWithAuth]);

  const refreshAlerts = useCallback(async () => {
    if (!user) {
      setAlerts([]);
      setUnreadCount(0);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const result = await requestWithAuth(async (accessToken) => {
        const [list, count] = await Promise.all([
          alertsService.list(accessToken, { page: 1, limit: 50 }),
          alertsService.getUnreadCount(accessToken),
        ]);
        return { list, count };
      });
      setAlerts(result.list.alerts.map(toUiAlert));
      setUnreadCount(result.count);
    } catch (loadError) {
      setError(alertsErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [requestWithAuth, user]);

  useEffect(() => {
    if (!user) {
      setAlerts([]);
      setUnreadCount(0);
      setError(null);
      return;
    }
    void refreshAlerts();
  }, [refreshAlerts, user]);

  const markAsRead = useCallback(
    async (id: string) => {
      setIsMutating(true);
      setError(null);
      try {
        const result = await requestWithAuth((accessToken) =>
          alertsService.markRead(accessToken, id)
        );
        setAlerts((current) =>
          current.map((alert) => (alert.id === id ? { ...alert, read: true } : alert))
        );
        setUnreadCount(result.unreadCount);
      } catch (readError) {
        setError(alertsErrorMessage(readError));
        throw readError;
      } finally {
        setIsMutating(false);
      }
    },
    [requestWithAuth]
  );

  const markAllAsRead = useCallback(async () => {
    setIsMutating(true);
    setError(null);
    try {
      const result = await requestWithAuth((accessToken) => alertsService.markAllRead(accessToken));
      setAlerts((current) => current.map((alert) => ({ ...alert, read: true })));
      setUnreadCount(result.unreadCount);
    } catch (readError) {
      setError(alertsErrorMessage(readError));
      throw readError;
    } finally {
      setIsMutating(false);
    }
  }, [requestWithAuth]);

  const value = useMemo<AlertsContextValue>(
    () => ({
      alerts,
      unreadCount,
      isLoading,
      isMutating,
      error,
      refreshAlerts,
      refreshUnreadCount,
      markAsRead,
      markAllAsRead,
    }),
    [
      alerts,
      unreadCount,
      isLoading,
      isMutating,
      error,
      refreshAlerts,
      refreshUnreadCount,
      markAsRead,
      markAllAsRead,
    ]
  );

  return <AlertsContext.Provider value={value}>{children}</AlertsContext.Provider>;
};

export function useAlerts(): AlertsContextValue {
  const context = useContext(AlertsContext);
  if (!context) {
    throw new Error('useAlerts must be used inside <AlertsProvider>.');
  }
  return context;
}
