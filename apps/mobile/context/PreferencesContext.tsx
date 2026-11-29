/**
 * apps/mobile/context/PreferencesContext.tsx
 *
 * Local notification preferences for the Profile screen. These flags are
 * UI-only: they do not register or schedule real push notifications.
 *
 * NOTE: A persistence library is not installed in this project yet, so the
 * values are held in memory for the current session only.
 */

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export type PreferenceKey =
  | 'pushNotifications'
  | 'deploymentSuccess'
  | 'deploymentFailure'
  | 'websiteDowntime';

export interface NotificationPreferences {
  pushNotifications: boolean;
  deploymentSuccess: boolean;
  deploymentFailure: boolean;
  websiteDowntime: boolean;
}

interface PreferencesContextValue {
  preferences: NotificationPreferences;
  persistenceAvailable: false;
  setPreference: (key: PreferenceKey, value: boolean) => void;
  resetPreferences: () => void;
}

const DEFAULT_PREFERENCES: NotificationPreferences = {
  pushNotifications: true,
  deploymentSuccess: true,
  deploymentFailure: true,
  websiteDowntime: true,
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

interface PreferencesProviderProps {
  children: React.ReactNode;
}

export const PreferencesProvider: React.FC<PreferencesProviderProps> = ({ children }) => {
  const [preferences, setPreferences] = useState<NotificationPreferences>(DEFAULT_PREFERENCES);

  const setPreference = useCallback((key: PreferenceKey, value: boolean) => {
    setPreferences((current) => ({ ...current, [key]: value }));
  }, []);

  const resetPreferences = useCallback(() => setPreferences(DEFAULT_PREFERENCES), []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      preferences,
      persistenceAvailable: false,
      setPreference,
      resetPreferences,
    }),
    [preferences, setPreference, resetPreferences]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
};

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error('usePreferences must be used inside <PreferencesProvider>.');
  }
  return context;
}
