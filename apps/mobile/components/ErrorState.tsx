/**
 * apps/mobile/components/ErrorState.tsx
 *
 * Clean error message card with retry action.
 */
import { useAppTheme } from '../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { Button } from './Button';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  style?: ViewStyle;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  message,
  onRetry,
  style,
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconCircle}>
        <Feather name="alert-triangle" size={20} color={colors.red400} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry && (
        <Button
          title="Try Again"
          size="sm"
          variant="outline"
          onPress={onRetry}
          style={styles.retryBtn}
        />
      )}
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      alignItems: 'center',
      justifyContent: 'center',
      padding: Spacing.xl,
      backgroundColor: colors.gray850,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      borderColor: 'rgba(239, 68, 68, 0.3)',
      marginVertical: Spacing.md,
    },
    iconCircle: {
      width: 40,
      height: 40,
      borderRadius: BorderRadius.full,
      backgroundColor: 'rgba(239, 68, 68, 0.12)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: Spacing.sm,
    },
    title: {
      fontSize: Typography.fontSizes.base,
      fontWeight: '700',
      color: colors.text,
      marginBottom: 4,
    },
    message: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      textAlign: 'center',
      lineHeight: 18,
      marginBottom: Spacing.md,
    },
    retryBtn: {
      borderColor: colors.red400,
    },
  });
