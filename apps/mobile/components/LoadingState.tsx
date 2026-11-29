/**
 * apps/mobile/components/LoadingState.tsx
 *
 * Clean loading state with developer SaaS styling.
 */
import { useAppTheme } from '../context/ThemeContext';

import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Spacing, Typography, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';

interface LoadingStateProps {
  message?: string;
  style?: ViewStyle;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Loading telemetry...',
  style,
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  return (
    <View style={[styles.container, style]}>
      <ActivityIndicator size="small" color={colors.blue500} />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: Spacing.xxl,
      gap: Spacing.sm,
    },
    message: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      fontWeight: '500',
    },
  });
