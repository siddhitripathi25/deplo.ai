/**
 * apps/mobile/constants/Colors.ts
 *
 * Backward-compatible color exports pointing to the unified design system in theme.ts.
 */

import { theme } from './theme';

export const Colors = {
  background: theme.colors.background,
  surface: theme.colors.surface,
  surfaceHover: theme.colors.surfaceElevated,

  textPrimary: theme.colors.textPrimary,
  textSecondary: theme.colors.textSecondary,
  textMuted: theme.colors.textMuted,

  accent: theme.colors.primary,
  accentLight: theme.colors.primaryLight,

  success: theme.colors.success,
  warning: theme.colors.warning,
  error: theme.colors.error,
  info: theme.colors.info,

  border: theme.colors.surfaceBorderSubtle,
  borderLight: theme.colors.surfaceBorder,
} as const;

export type ColorKey = keyof typeof Colors;
