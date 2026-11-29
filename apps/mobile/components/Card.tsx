/**
 * apps/mobile/components/Card.tsx
 *
 * Elevated container card with dark neutral styling, subtle border,
 * and optional header.
 */
import { useAppTheme } from '../context/ThemeContext';

import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { BorderRadius, Shadows, Spacing, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'surface' | 'elevated' | 'glass';
}

export const Card: React.FC<CardProps> = ({ children, style, variant = 'surface' }) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const getVariantStyle = (): ViewStyle => {
    switch (variant) {
      case 'elevated':
        return {
          backgroundColor: colors.gray800,
          borderColor: colors.gray700,
        };
      case 'glass':
        return {
          backgroundColor: colors.surfaceAlt,
          borderColor: colors.borderSubtle,
        };
      default:
        return {
          backgroundColor: colors.gray850,
          borderColor: colors.gray750,
        };
    }
  };

  return <View style={[styles.card, getVariantStyle(), Shadows.subtle, style]}>{children}</View>;
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    card: {
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      padding: Spacing.base,
    },
  });
