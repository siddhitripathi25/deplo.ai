/**
 * apps/mobile/components/LoadingState.tsx
 *
 * Clean loading state with developer SaaS styling.
 */

import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Palette, Spacing, Typography } from '../constants/theme';

interface LoadingStateProps {
  message?: string;
  style?: ViewStyle;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Loading telemetry...',
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      <ActivityIndicator size="small" color={Palette.blue500} />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
    gap: Spacing.sm,
  },
  message: {
    fontSize: Typography.fontSizes.xs,
    color: Palette.gray400,
    fontWeight: '500',
  },
});
