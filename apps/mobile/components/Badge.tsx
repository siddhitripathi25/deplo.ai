/**
 * apps/mobile/components/Badge.tsx
 *
 * Status and category badge with subtle background, border, and typography.
 */
import { useAppTheme } from '../context/ThemeContext';

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';

export type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'accent' | 'neutral';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({ label, variant = 'neutral', style }) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const getStyles = () => {
    switch (variant) {
      case 'success':
        return {
          bg: 'rgba(16, 185, 129, 0.12)',
          border: 'rgba(16, 185, 129, 0.3)',
          text: colors.emerald400,
        };
      case 'warning':
        return {
          bg: 'rgba(245, 158, 11, 0.12)',
          border: 'rgba(245, 158, 11, 0.3)',
          text: colors.amber400,
        };
      case 'error':
        return {
          bg: 'rgba(239, 68, 68, 0.12)',
          border: 'rgba(239, 68, 68, 0.3)',
          text: colors.red400,
        };
      case 'info':
        return {
          bg: 'rgba(6, 182, 212, 0.12)',
          border: 'rgba(6, 182, 212, 0.3)',
          text: colors.cyan500,
        };
      case 'accent':
        return {
          bg: 'rgba(139, 92, 246, 0.15)',
          border: 'rgba(139, 92, 246, 0.35)',
          text: colors.violet500,
        };
      default:
        return {
          bg: 'rgba(55, 65, 81, 0.4)',
          border: colors.gray700,
          text: colors.gray300,
        };
    }
  };

  const current = getStyles();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: current.bg,
          borderColor: current.border,
        },
        style,
      ]}
    >
      <Text style={[styles.text, { color: current.text }]}>{label}</Text>
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    badge: {
      paddingHorizontal: Spacing.sm + 2,
      paddingVertical: 3,
      borderRadius: BorderRadius.full,
      borderWidth: 1,
      alignSelf: 'flex-start',
    },
    text: {
      fontSize: Typography.fontSizes.xs,
      fontWeight: '600',
      letterSpacing: Typography.letterSpacing.wide,
      textTransform: 'uppercase',
    },
  });
