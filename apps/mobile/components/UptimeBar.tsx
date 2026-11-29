/**
 * apps/mobile/components/UptimeBar.tsx
 *
 * Compact uptime timeline visualization showing a sequence of check bars.
 * Operational (green), Degraded (amber), Down (red), Unknown (gray).
 */
import { useAppTheme } from '../context/ThemeContext';

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BorderRadius, Typography, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { MonitorStatus, UptimeCheckPoint } from '../types/monitoring';

interface UptimeBarProps {
  history: UptimeCheckPoint[];
  showLabels?: boolean;
  uptimePercentage?: number;
  style?: ViewStyle;
}

function getStatusColor(status: MonitorStatus, colors: ThemePalette): string {
  switch (status) {
    case 'operational':
      return colors.emerald500;
    case 'degraded':
      return colors.amber500;
    case 'down':
      return colors.red500;
    case 'unknown':
    default:
      return colors.gray600;
  }
}

export const UptimeBar: React.FC<UptimeBarProps> = ({
  history,
  showLabels = true,
  uptimePercentage,
  style,
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  return (
    <View style={[styles.container, style]}>
      {/* Bars Row */}
      <View style={styles.barsContainer}>
        {history.map((point, index) => (
          <View
            key={index}
            style={[
              styles.bar,
              {
                backgroundColor: getStatusColor(point.status, colors),
              },
            ]}
          />
        ))}
      </View>

      {/* Optional Footnote Labels */}
      {showLabels && (
        <View style={styles.labelsRow}>
          <Text style={styles.labelText}>30 checks ago</Text>
          {uptimePercentage !== undefined && (
            <Text style={styles.uptimeText}>{uptimePercentage.toFixed(2)}% uptime</Text>
          )}
          <Text style={styles.labelText}>Now</Text>
        </View>
      )}
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      width: '100%',
    },
    barsContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      height: 24,
      width: '100%',
    },
    bar: {
      flex: 1,
      height: '100%',
      borderRadius: BorderRadius.xs,
      minWidth: 2,
    },
    labelsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 6,
    },
    labelText: {
      fontSize: 10,
      color: colors.gray500,
      fontWeight: '500',
    },
    uptimeText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.emerald400,
      fontWeight: '600',
    },
  });
