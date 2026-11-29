/**
 * apps/mobile/constants/theme.ts
 *
 * deplo.ai Mobile Design System
 *
 * Visual aesthetic: Premium developer SaaS tool (Linear / Vercel style)
 * - Dark-first UI with deep charcoal and near-black surfaces
 * - Electric blue and violet accents
 * - Restrained typography and spacing tokens
 * - Cohesive light/dark theme abstractions
 */

export const Palette = {
  // Brand Accents
  blue500: '#3B82F6', // Electric Blue (Primary Action)
  blue600: '#2563EB',
  blue400: '#60A5FA',
  blue900: '#1E3A8A',
  violet500: '#8B5CF6', // Electric Violet (Secondary Accent)
  violet600: '#7C3AED',
  indigo500: '#6366F1',

  // Dark Neutral Surfaces
  gray950: '#070A11', // Deepest canvas background
  gray900: '#0B0F19', // Primary app background
  gray850: '#111827', // Elevated card surface
  gray800: '#1F2937', // Component surface / border
  gray750: '#283548', // Subtle border
  gray700: '#374151', // Subtle divider / inactive border
  gray600: '#4B5563', // Muted borders / disabled
  gray500: '#6B7280', // Dim text
  gray400: '#9CA3AF', // Muted text
  gray300: '#D1D5DB', // Subtle text
  gray200: '#E5E7EB',
  gray100: '#F3F4F6',
  gray50: '#F9FAFB',
  white: '#FFFFFF',

  // Status & Telemetry
  emerald500: '#10B981', // Healthy / Deployed
  emerald400: '#34D399',
  emerald900: '#064E3B',
  amber500: '#F59E0B', // Building / Warning
  amber400: '#FBBF24',
  amber900: '#78350F',
  red500: '#EF4444', // Failed / Error
  red400: '#F87171',
  red900: '#7F1D1D',
  cyan500: '#06B6D4', // Informational
} as const;

export const darkTheme = {
  colors: {
    // Backgrounds
    background: Palette.gray900,
    backgroundSecondary: Palette.gray950,
    surface: Palette.gray850,
    surfaceElevated: Palette.gray800,
    surfaceBorder: Palette.gray700,
    surfaceBorderSubtle: Palette.gray800,

    // Brand & Accents
    primary: Palette.blue500,
    primaryHover: Palette.blue600,
    primaryLight: Palette.blue400,
    accent: Palette.violet500,
    accentLight: Palette.indigo500,

    // Text & Content
    textPrimary: '#F9FAFB',
    textSecondary: '#9CA3AF',
    textMuted: '#6B7280',
    textInverse: Palette.gray950,

    // Status Indicators
    success: Palette.emerald500,
    successBg: 'rgba(16, 185, 129, 0.12)',
    warning: Palette.amber500,
    warningBg: 'rgba(245, 158, 11, 0.12)',
    error: Palette.red500,
    errorBg: 'rgba(239, 68, 68, 0.12)',
    info: Palette.cyan500,
    infoBg: 'rgba(6, 182, 212, 0.12)',
  },
} as const;

export const lightTheme = {
  colors: {
    background: Palette.gray50,
    backgroundSecondary: Palette.white,
    surface: Palette.white,
    surfaceElevated: Palette.gray100,
    surfaceBorder: Palette.gray200,
    surfaceBorderSubtle: Palette.gray100,

    primary: Palette.blue600,
    primaryHover: Palette.blue500,
    primaryLight: Palette.blue400,
    accent: Palette.violet600,
    accentLight: Palette.indigo500,

    textPrimary: '#111827',
    textSecondary: '#4B5563',
    textMuted: '#9CA3AF',
    textInverse: '#FFFFFF',

    success: Palette.emerald500,
    successBg: '#ECFDF5',
    warning: Palette.amber500,
    warningBg: '#FFFBEB',
    error: Palette.red500,
    errorBg: '#FEF2F2',
    info: Palette.cyan500,
    infoBg: '#ECFEFF',
  },
} as const;

export const theme = darkTheme; // Default dark-first

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 48,
} as const;

export const BorderRadius = {
  xs: 4,
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 9999,
} as const;

export const Typography = {
  fontSizes: {
    xs: 11,
    sm: 13,
    base: 15,
    md: 17,
    lg: 20,
    xl: 24,
    xxl: 30,
    display: 38,
  },
  letterSpacing: {
    tight: -0.8,
    normal: 0,
    wide: 0.5,
    wider: 1.0,
  },
} as const;

export const Shadows = {
  subtle: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  glowBlue: {
    shadowColor: Palette.blue500,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 6,
  },
} as const;

/**
 * Runtime theme palette.
 *
 * Palette keys mirror the static brand palette so existing screens can read
 * theme-aware colors without changing their visual language. Semantic keys
 * (text, surface, border, ...) are added for new components.
 */
export type ThemeMode = 'dark' | 'light';
type PaletteKey = keyof typeof Palette;

export type ThemePalette = Record<PaletteKey, string> & {
  text: string;
  textSecondary: string;
  textMuted: string;
  surface: string;
  surfaceAlt: string;
  background: string;
  border: string;
  borderSubtle: string;
  onAccent: string;
};

const darkSemantic = {
  text: Palette.white,
  textSecondary: Palette.gray300,
  textMuted: Palette.gray400,
  surface: Palette.gray850,
  surfaceAlt: Palette.gray900,
  background: Palette.gray900,
  border: Palette.gray700,
  borderSubtle: Palette.gray800,
  onAccent: Palette.white,
};

const lightSemantic = {
  text: '#111827',
  textSecondary: '#374151',
  textMuted: '#6B7280',
  surface: Palette.white,
  surfaceAlt: Palette.gray50,
  background: Palette.gray50,
  border: Palette.gray300,
  borderSubtle: Palette.gray200,
  onAccent: Palette.white,
};

/** Light-mode overrides. Brand hues are darkened slightly for contrast on light surfaces. */
const lightBrand: Record<PaletteKey, string> = {
  ...Palette,
  gray950: Palette.white,
  gray900: Palette.gray50,
  gray850: Palette.white,
  gray800: Palette.gray100,
  gray750: Palette.gray200,
  gray700: Palette.gray300,
  gray600: Palette.gray400,
  gray500: Palette.gray500,
  gray400: Palette.gray600,
  gray300: Palette.gray700,
  gray200: Palette.gray800,
  gray100: Palette.gray900,
  gray50: Palette.gray50,
  white: Palette.white,
  blue500: Palette.blue600,
  blue600: '#1D4ED8',
  blue400: '#1D4ED8',
  violet500: Palette.violet600,
  violet600: '#6D28D9',
  indigo500: Palette.indigo500,
  emerald500: '#059669',
  emerald400: '#059669',
  amber500: '#D97706',
  amber400: '#B45309',
  red500: '#DC2626',
  red400: '#DC2626',
  cyan500: '#0891B2',
};

export const darkPalette: ThemePalette = { ...Palette, ...darkSemantic };

export const lightPalette: ThemePalette = { ...lightBrand, ...lightSemantic };

export function getThemePalette(mode: ThemeMode): ThemePalette {
  return mode === 'light' ? lightPalette : darkPalette;
}
