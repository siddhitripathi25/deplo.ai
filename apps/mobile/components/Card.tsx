/**
 * apps/mobile/components/Card.tsx
 *
 * Elevated container card with dark neutral styling, subtle border,
 * and optional header.
 */

import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { BorderRadius, Palette, Shadows, Spacing } from '../constants/theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'surface' | 'elevated' | 'glass';
}

export const Card: React.FC<CardProps> = ({ children, style, variant = 'surface' }) => {
  const getVariantStyle = (): ViewStyle => {
    switch (variant) {
      case 'elevated':
        return {
          backgroundColor: Palette.gray800,
          borderColor: Palette.gray700,
        };
      case 'glass':
        return {
          backgroundColor: 'rgba(17, 24, 39, 0.75)',
          borderColor: 'rgba(55, 65, 81, 0.5)',
        };
      default:
        return {
          backgroundColor: Palette.gray850,
          borderColor: Palette.gray750,
        };
    }
  };

  return <View style={[styles.card, getVariantStyle(), Shadows.subtle, style]}>{children}</View>;
};

const styles = StyleSheet.create({
  card: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.base,
  },
});
