/**
 * apps/mobile/hooks/useThemedStyles.ts
 *
 * Creates component styles from the active runtime palette. The factory is
 * memoized so style objects stay stable between unrelated re-renders.
 */

import { useMemo } from 'react';
import { ThemePalette } from '../constants/theme';
import { useAppTheme } from '../context/ThemeContext';

export function useThemedStyles<T>(createStyles: (colors: ThemePalette) => T): T {
  const { colors } = useAppTheme();
  return useMemo(() => createStyles(colors), [colors, createStyles]);
}
