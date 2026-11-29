/**
 * apps/mobile/components/CardContainer.tsx
 *
 * Polished interactive card container supporting optional touch feedback,
 * glowing borders, and clean dark surface styling.
 */
import { useAppTheme } from '../context/ThemeContext';

import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BorderRadius, Shadows, Spacing, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';

interface CardContainerProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  variant?: 'default' | 'elevated' | 'accent';
}

export const CardContainer: React.FC<CardContainerProps> = ({
  children,
  onPress,
  style,
  variant = 'default',
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const getVariantStyle = (): ViewStyle => {
    switch (variant) {
      case 'elevated':
        return {
          backgroundColor: colors.gray800,
          borderColor: colors.gray700,
        };
      case 'accent':
        return {
          backgroundColor: colors.gray850,
          borderColor: 'rgba(59, 130, 246, 0.35)',
        };
      default:
        return {
          backgroundColor: colors.gray850,
          borderColor: colors.gray750,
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

  return <View style={[styles.card, getVariantStyle(), Shadows.subtle, style]}>{children}</View>;
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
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
