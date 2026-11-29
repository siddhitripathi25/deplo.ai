/**
 * apps/mobile/components/Card.tsx
 *
 * Elevated container card with dark neutral styling, subtle border,
 * and optional header.
 */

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
  const getVariantStyle = (): ViewStyle => {
    switch (variant) {
      case 'elevated':
        return {
          backgroundColor: colors.gray800,
          borderColor: colors.gray700,
        };
      case 'glass':
        return {
          backgroundColor: 'rgba(17, 24, 39, 0.75)',
          borderColor: 'rgba(55, 65, 81, 0.5)',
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

const createStyles = (colors: ThemePalette) => StyleSheet.create({
  card: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.base,
  },
});
