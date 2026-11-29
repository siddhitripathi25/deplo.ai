/**
 * apps/mobile/context/PreferencesContext.tsx
 *
 * API-backed notification preferences for the Profile screen. These flags
 * decide which in-app alerts are generated for an account. They do NOT enable
 * push notification delivery, register a device token, or contact APNs/FCM.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import type { NotificationPreferences, NotificationPreferencesInput } from '../types/resources';
import { useAuth } from './AuthContext';
import { preferencesErrorMessage, preferencesService } from '../services/preferencesService';

export type PreferenceKey = keyof NotificationPreferencesInput;

interface PreferencesContextValue {
  preferences: NotificationPreferences | null;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  refreshPreferences: () => Promise<void>;
  setPreference: (key: PreferenceKey, value: boolean) => Promise<void>;
  resetPreferences: () => Promise<void>;
}

const DEFAULT_PREFERENCES = {
  pushEnabled: true,
  deploymentSuccess: true,
  deploymentFailure: true,
  websiteDown: true,
  websiteRecovered: true,
} satisfies NotificationPreferencesInput;

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

interface PreferencesProviderProps {
  children: React.ReactNode;
}

export const PreferencesProvider: React.FC<PreferencesProviderProps> = ({ children }) => {
  const { user, requestWithAuth } = useAuth();
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshPreferences = useCallback(async () => {
    if (!user) {
      setPreferences(null);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const next = await requestWithAuth((accessToken) => preferencesService.get(accessToken));
      setPreferences(next);
    } catch (loadError) {
      setError(preferencesErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [requestWithAuth, user]);

  useEffect(() => {
    if (!user) {
      setPreferences(null);
      setError(null);
      return;
    }
    void refreshPreferences();
  }, [refreshPreferences, user]);

  const setPreference = useCallback(
    async (key: PreferenceKey, value: boolean) => {
      setIsSaving(true);
      setError(null);
      try {
        const next = await requestWithAuth((accessToken) =>
          preferencesService.update(accessToken, { [key]: value })
        );
        setPreferences(next);
      } catch (saveError) {
        setError(preferencesErrorMessage(saveError));
        throw saveError;
      } finally {
        setIsSaving(false);
      }
    },
    [requestWithAuth]
  );

  const resetPreferences = useCallback(async () => {
    setIsSaving(true);
    setError(null);
    try {
      const next = await requestWithAuth((accessToken) =>
        preferencesService.update(accessToken, DEFAULT_PREFERENCES)
      );
      setPreferences(next);
    } catch (saveError) {
      setError(preferencesErrorMessage(saveError));
      throw saveError;
    } finally {
      setIsSaving(false);
    }
  }, [requestWithAuth]);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      preferences,
      isLoading,
      isSaving,
      error,
      refreshPreferences,
      setPreference,
      resetPreferences,
    }),
    [preferences, isLoading, isSaving, error, refreshPreferences, setPreference, resetPreferences]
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
