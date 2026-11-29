/**
 * apps/mobile/components/StatusBadge.tsx
 *
 * Dedicated deployment status badge (ready, building, failed, queued, cancelled)
 * with matching icon, pulse, and color palette.
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BorderRadius, Palette, Spacing, Typography } from '../constants/theme';
import { DeploymentStatus } from '../types/deployment';

interface StatusBadgeProps {
  status: DeploymentStatus;
  style?: ViewStyle;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, style }) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'ready':
        return {
          label: 'Ready',
          dotColor: Palette.emerald500,
          textColor: Palette.emerald400,
          bg: 'rgba(16, 185, 129, 0.12)',
          border: 'rgba(16, 185, 129, 0.3)',
        };
      case 'building':
        return {
          label: 'Building',
          dotColor: Palette.blue400,
          textColor: Palette.blue400,
          bg: 'rgba(59, 130, 246, 0.12)',
          border: 'rgba(59, 130, 246, 0.3)',
        };
      case 'failed':
        return {
          label: 'Failed',
          dotColor: Palette.red500,
          textColor: Palette.red400,
          bg: 'rgba(239, 68, 68, 0.12)',
          border: 'rgba(239, 68, 68, 0.3)',
        };
      case 'queued':
        return {
          label: 'Queued',
          dotColor: Palette.amber500,
          textColor: Palette.amber400,
          bg: 'rgba(245, 158, 11, 0.12)',
          border: 'rgba(245, 158, 11, 0.3)',
        };
      case 'cancelled':
      default:
        return {
          label: 'Cancelled',
          dotColor: Palette.gray500,
          textColor: Palette.gray400,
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

const styles = StyleSheet.create({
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
