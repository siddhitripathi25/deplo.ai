/**
 * apps/mobile/context/ThemeContext.tsx
 *
 * Application-wide theme mode state. The existing design system already
 * defined dark/light tokens; this provider makes them switchable at runtime.
 *
 * NOTE: Theme mode is kept in memory only. Persistent storage is not wired
 * yet, so the selection resets when the app process restarts.
 */

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { getThemePalette, ThemeMode, ThemePalette } from '../constants/theme';

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemePalette;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

interface ThemeProviderProps {
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [mode, setMode] = useState<ThemeMode>('dark');

  const toggleMode = useCallback(() => {
    setMode((current) => (current === 'dark' ? 'light' : 'dark'));
  }, []);

  const value = useMemo<ThemeContextValue>(() => {
    const colors = getThemePalette(mode);
    return {
      mode,
      isDark: mode === 'dark',
      colors,
      setMode,
      toggleMode,
    };
  }, [mode, toggleMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useAppTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useAppTheme must be used inside <ThemeProvider>.');
  }
  return context;
}
