/**
 * apps/mobile/context/AppProviders.tsx
 *
 * Single composition point for app-wide state providers.
 * AuthProvider is mounted above all routes so protected navigation and the
 * Profile screen can share one session state.
 */

import React from 'react';
import { AlertsProvider } from './AlertsContext';
import { AuthProvider } from './AuthContext';
import { PreferencesProvider } from './PreferencesContext';
import { ThemeProvider } from './ThemeContext';

interface AppProvidersProps {
  children: React.ReactNode;
}

export const AppProviders: React.FC<AppProvidersProps> = ({ children }) => (
  <ThemeProvider>
    <AuthProvider>
      <AlertsProvider>
        <PreferencesProvider>{children}</PreferencesProvider>
      </AlertsProvider>
    </AuthProvider>
  </ThemeProvider>
);
