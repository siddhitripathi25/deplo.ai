/**
 * apps/mobile/components/Button.tsx
 *
 * Developer-grade interactive button with multiple variants, loading state,
 * and smooth touch feedback.
 */

import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextStyle, ViewStyle } from 'react-native';
import { BorderRadius, Palette, Shadows, Spacing, Typography } from '../constants/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  style,
  textStyle,
  icon,
}) => {
  const sizeContainerStyle =
    size === 'sm'
      ? styles.sizeSmContainer
      : size === 'lg'
        ? styles.sizeLgContainer
        : styles.sizeMdContainer;

  const sizeTextStyle =
    size === 'sm' ? styles.sizeSmText : size === 'lg' ? styles.sizeLgText : styles.sizeMdText;

  const getVariantContainerStyle = (pressed: boolean): ViewStyle => {
    switch (variant) {
      case 'secondary':
        return pressed ? styles.variantSecondaryPressed : styles.variantSecondary;
      case 'outline':
        return pressed ? styles.variantOutlinePressed : styles.variantOutline;
      case 'ghost':
        return pressed ? styles.variantGhostPressed : styles.variantGhost;
      default:
        return pressed ? styles.variantPrimaryPressed : styles.variantPrimary;
    }
  };

  const getVariantTextStyle = (): TextStyle => {
    switch (variant) {
      case 'secondary':
        return styles.variantSecondaryText;
      case 'outline':
        return styles.variantOutlineText;
      case 'ghost':
        return styles.variantGhostText;
      default:
        return styles.variantPrimaryText;
    }
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.baseContainer,
        sizeContainerStyle,
        getVariantContainerStyle(pressed),
        disabled && styles.disabledContainer,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' ? Palette.white : Palette.blue400}
        />
      ) : (
        <>
          {icon}
          <Text
            style={[
              styles.baseText,
              sizeTextStyle,
              getVariantTextStyle(),
              icon ? styles.textWithIcon : undefined,
              textStyle,
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  baseContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.md,
  },
  sizeSmContainer: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  sizeMdContainer: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  sizeLgContainer: {
    paddingVertical: Spacing.base,
    paddingHorizontal: Spacing.xl,
  },
  variantPrimary: {
    backgroundColor: Palette.blue500,
    ...Shadows.glowBlue,
  },
  variantPrimaryPressed: {
    backgroundColor: Palette.blue600,
  },
  variantSecondary: {
    backgroundColor: Palette.gray800,
    borderWidth: 1,
    borderColor: Palette.gray700,
  },
  variantSecondaryPressed: {
    backgroundColor: Palette.gray700,
    borderWidth: 1,
    borderColor: Palette.gray700,
  },
  variantOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Palette.blue500,
  },
  variantOutlinePressed: {
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    borderWidth: 1,
    borderColor: Palette.blue500,
  },
  variantGhost: {
    backgroundColor: 'transparent',
  },
  variantGhostPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  disabledContainer: {
    opacity: 0.5,
  },
  baseText: {
    fontWeight: '600',
    letterSpacing: Typography.letterSpacing.wide,
  },
  sizeSmText: {
    fontSize: Typography.fontSizes.sm,
  },
  sizeMdText: {
    fontSize: Typography.fontSizes.base,
  },
  sizeLgText: {
    fontSize: Typography.fontSizes.md,
  },
  variantPrimaryText: {
    color: Palette.white,
  },
  variantSecondaryText: {
    color: Palette.gray200,
  },
  variantOutlineText: {
    color: Palette.blue400,
  },
  variantGhostText: {
    color: Palette.gray300,
  },
  textWithIcon: {
    marginLeft: Spacing.sm,
  },
});

export const PrimaryButton: React.FC<Omit<ButtonProps, 'variant'>> = (props) => (
  <Button {...props} variant="primary" />
);

export const SecondaryButton: React.FC<Omit<ButtonProps, 'variant'>> = (props) => (
  <Button {...props} variant="secondary" />
);
