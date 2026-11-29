/**
 * apps/mobile/context/AppProviders.tsx
 *
 * Single composition point for app-wide, in-memory state providers.
 */

import React from 'react';
import { AlertsProvider } from './AlertsContext';
import { PreferencesProvider } from './PreferencesContext';
import { ThemeProvider } from './ThemeContext';

interface AppProvidersProps {
  children: React.ReactNode;
}

export const AppProviders: React.FC<AppProvidersProps> = ({ children }) => (
  <ThemeProvider>
    <AlertsProvider>
      <PreferencesProvider>{children}</PreferencesProvider>
    </AlertsProvider>
  </ThemeProvider>
);
