/**
 * apps/mobile/components/CardContainer.tsx
 *
 * Polished interactive card container supporting optional touch feedback,
 * glowing borders, and clean dark surface styling.
 */

import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { BorderRadius, Palette, Shadows, Spacing } from '../constants/theme';

interface CardContainerProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  variant?: 'default' | 'elevated' | 'accent';
}

export const CardContainer: React.FC<CardContainerProps> = ({
  children,
  onPress,
  style,
  variant = 'default',
}) => {
  const getVariantStyle = (): ViewStyle => {
    switch (variant) {
      case 'elevated':
        return {
          backgroundColor: Palette.gray800,
          borderColor: Palette.gray700,
        };
      case 'accent':
        return {
          backgroundColor: Palette.gray850,
          borderColor: 'rgba(59, 130, 246, 0.35)',
        };
      default:
        return {
          backgroundColor: Palette.gray850,
          borderColor: Palette.gray750,
        };
    }
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          getVariantStyle(),
          Shadows.subtle,
          pressed && styles.pressed,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, getVariantStyle(), Shadows.subtle, style]}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.base,
    marginBottom: Spacing.sm + 2,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
});
