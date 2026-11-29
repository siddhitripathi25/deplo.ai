/**
 * apps/mobile/context/AlertsContext.tsx
 *
 * Shared, session-local alert read state. Keeping this in context makes the
 * tab badge, header indicator, and Alerts screen agree on the unread count.
 *
 * NOTE: No persistence layer is available yet. Read/unread changes live for
 * the current app session only and never modify the imported mock data.
 */

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { mockAlerts } from '../data/mockAlerts';
import { AlertItem } from '../types/alerts';

interface AlertsContextValue {
  alerts: AlertItem[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAsUnread: (id: string) => void;
  toggleRead: (id: string) => void;
  markAllAsRead: () => void;
}

const AlertsContext = createContext<AlertsContextValue | null>(null);

interface AlertsProviderProps {
  children: React.ReactNode;
}

export const AlertsProvider: React.FC<AlertsProviderProps> = ({ children }) => {
  const [alerts, setAlerts] = useState<AlertItem[]>(() => mockAlerts.map((alert) => ({ ...alert })));

  const updateReadState = useCallback((id: string, read: boolean) => {
    setAlerts((current) => current.map((alert) => (alert.id === id ? { ...alert, read } : alert)));
  }, []);

  const markAsRead = useCallback((id: string) => updateReadState(id, true), [updateReadState]);
  const markAsUnread = useCallback((id: string) => updateReadState(id, false), [updateReadState]);

  const toggleRead = useCallback(
    (id: string) => {
      setAlerts((current) =>
        current.map((alert) => (alert.id === id ? { ...alert, read: !alert.read } : alert))
      );
    },
    []
  );

  const markAllAsRead = useCallback(() => {
    setAlerts((current) => current.map((alert) => ({ ...alert, read: true })));
  }, []);

  const unreadCount = useMemo(() => alerts.filter((alert) => !alert.read).length, [alerts]);

  const value = useMemo<AlertsContextValue>(
    () => ({
      alerts,
      unreadCount,
      markAsRead,
      markAsUnread,
      toggleRead,
      markAllAsRead,
    }),
    [alerts, unreadCount, markAsRead, markAsUnread, toggleRead, markAllAsRead]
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
