/**
 * apps/mobile/components/StatusBadge.tsx
 *
 * Dedicated deployment status badge (ready, building, failed, queued, cancelled)
 * with matching icon, pulse, and color palette.
 */
import { useAppTheme } from '../context/ThemeContext';

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { DeploymentStatus } from '../types/deployment';

interface StatusBadgeProps {
  status: DeploymentStatus;
  style?: ViewStyle;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, style }) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const getStatusConfig = () => {
    switch (status) {
      case 'ready':
        return {
          label: 'Ready',
          dotColor: colors.emerald500,
          textColor: colors.emerald400,
          bg: 'rgba(16, 185, 129, 0.12)',
          border: 'rgba(16, 185, 129, 0.3)',
        };
      case 'building':
        return {
          label: 'Building',
          dotColor: colors.blue400,
          textColor: colors.blue400,
          bg: 'rgba(59, 130, 246, 0.12)',
          border: 'rgba(59, 130, 246, 0.3)',
        };
      case 'failed':
        return {
          label: 'Failed',
          dotColor: colors.red500,
          textColor: colors.red400,
          bg: 'rgba(239, 68, 68, 0.12)',
          border: 'rgba(239, 68, 68, 0.3)',
        };
      case 'queued':
        return {
          label: 'Queued',
          dotColor: colors.amber500,
          textColor: colors.amber400,
          bg: 'rgba(245, 158, 11, 0.12)',
          border: 'rgba(245, 158, 11, 0.3)',
        };
      case 'cancelled':
      default:
        return {
          label: 'Cancelled',
          dotColor: colors.gray500,
          textColor: colors.gray400,
          bg: 'rgba(75, 85, 99, 0.15)',
          border: 'rgba(75, 85, 99, 0.3)',
        };
    }
  };

  const config = getStatusConfig();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: config.bg,
          borderColor: config.border,
        },
        style,
      ]}
    >
      <View style={[styles.dot, { backgroundColor: config.dotColor }]} />
      <Text style={[styles.label, { color: config.textColor }]}>{config.label}</Text>
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.sm + 2,
      paddingVertical: 3,
      borderRadius: BorderRadius.full,
      borderWidth: 1,
      alignSelf: 'flex-start',
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      marginRight: 5,
    },
    label: {
      fontSize: Typography.fontSizes.xs,
      fontWeight: '600',
      letterSpacing: 0.4,
    },
  });
