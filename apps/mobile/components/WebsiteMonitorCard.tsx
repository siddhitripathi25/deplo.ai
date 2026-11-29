/**
 * apps/mobile/components/WebsiteMonitorCard.tsx
 *
 * Polished monitor card displaying real-time website status,
 * response latency, uptime percentage, and mini-timeline.
 */
import { useAppTheme } from '../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Platform, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { MonitorStatus, WebsiteMonitor } from '../types/monitoring';
import { CardContainer } from './CardContainer';
import { UptimeBar } from './UptimeBar';

interface WebsiteMonitorCardProps {
  monitor: WebsiteMonitor;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

export function getMonitorStatusConfig(status: MonitorStatus, colors: ThemePalette) {
  switch (status) {
    case 'operational':
      return {
        label: 'Operational',
        color: colors.emerald400,
        bg: 'rgba(16, 185, 129, 0.12)',
        border: 'rgba(16, 185, 129, 0.28)',
        dotColor: colors.emerald500,
      };
    case 'degraded':
      return {
        label: 'Degraded',
        color: colors.amber400,
        bg: 'rgba(245, 158, 11, 0.12)',
        border: 'rgba(245, 158, 11, 0.28)',
        dotColor: colors.amber500,
      };
    case 'down':
      return {
        label: 'Down',
        color: colors.red400,
        bg: 'rgba(239, 68, 68, 0.12)',
        border: 'rgba(239, 68, 68, 0.28)',
        dotColor: colors.red500,
      };
    case 'unknown':
    default:
      return {
        label: 'Unknown',
        color: colors.gray400,
        bg: 'rgba(107, 114, 128, 0.12)',
        border: 'rgba(107, 114, 128, 0.28)',
        dotColor: colors.gray500,
      };
  }
}

export const WebsiteMonitorCard: React.FC<WebsiteMonitorCardProps> = ({
  monitor,
  onPress,
  style,
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const statusCfg = getMonitorStatusConfig(monitor.status, colors);

  return (
    <CardContainer onPress={onPress} style={[styles.card, style]}>
      {/* Top Row: Name, Status Pill */}
      <View style={styles.topRow}>
        <View style={styles.titleGroup}>
          <View style={[styles.statusDot, { backgroundColor: statusCfg.dotColor }]} />
          <Text style={styles.monitorName} numberOfLines={1}>
            {monitor.name}
          </Text>
        </View>

        <View style={styles.badgeGroup}>
          {!monitor.isEnabled ? (
            <View style={styles.disabledPill}>
              <Text style={styles.disabledPillText}>PAUSED</Text>
            </View>
          ) : null}
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: statusCfg.bg,
                borderColor: statusCfg.border,
              },
            ]}
          >
            <Text style={[styles.statusPillText, { color: statusCfg.color }]}>
              {statusCfg.label}
            </Text>
          </View>
        </View>
      </View>

      {/* Domain Link */}
      <View style={styles.domainRow}>
        <Feather name="globe" size={12} color={colors.blue400} />
        <Text style={styles.domainText} numberOfLines={1}>
          {monitor.url.replace(/^https?:\/\//, '')}
        </Text>
      </View>

      {/* Metrics Row: Latency, Uptime, Last Checked */}
      {monitor.hasChecks ? (
        <View style={styles.metricsRow}>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>LATEST RESPONSE</Text>
            <Text
              style={[
                styles.metricValue,
                monitor.status === 'down'
                  ? styles.textRed
                  : monitor.status === 'degraded'
                    ? styles.textAmber
                    : styles.textEmerald,
              ]}
            >
              {monitor.status === 'down' ? 'Timeout' : `${monitor.currentResponseTimeMs}ms`}
            </Text>
          </View>

          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>UPTIME</Text>
            <Text style={styles.metricValue}>{monitor.uptimePercentage.toFixed(2)}%</Text>
          </View>

          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>CHECKED</Text>
            <Text style={styles.metricValueMuted}>{monitor.lastChecked}</Text>
          </View>
        </View>
      ) : (
        <View style={styles.noDataRow}>
          <Feather name="info" size={13} color={colors.gray400} />
          <Text style={styles.noDataText}>No monitoring data yet.</Text>
        </View>
      )}

      {/* Mini Uptime Timeline Bar */}
      {monitor.hasChecks ? (
        <View style={styles.uptimeBarWrapper}>
          <UptimeBar history={monitor.uptimeHistory} showLabels={false} />
        </View>
      ) : null}

      {/* Footer Details Link */}
      <View style={styles.footerRow}>
        <Text style={styles.viewTelemetryText}>View Latency & Incidents</Text>
        <Feather name="chevron-right" size={13} color={colors.gray400} />
      </View>
    </CardContainer>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    card: {
      padding: Spacing.md,
      marginBottom: Spacing.sm + 2,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    titleGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flex: 1,
      marginRight: Spacing.sm,
    },
    statusDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    monitorName: {
      fontSize: Typography.fontSizes.base,
      fontWeight: '700',
      color: colors.text,
      letterSpacing: -0.3,
    },
    badgeGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    disabledPill: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: BorderRadius.full,
      borderWidth: 1,
      borderColor: 'rgba(107, 114, 128, 0.35)',
      backgroundColor: 'rgba(107, 114, 128, 0.12)',
    },
    disabledPillText: {
      fontSize: 9,
      fontWeight: '700',
      letterSpacing: 0.3,
      color: colors.gray400,
    },
    statusPill: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: BorderRadius.full,
      borderWidth: 1,
    },
    statusPillText: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.2,
    },
    domainRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: Spacing.md,
    },
    domainText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.blue400,
      fontWeight: '500',
    },
    metricsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.gray900,
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.md,
      borderWidth: 1,
      borderColor: colors.gray800,
      marginBottom: Spacing.sm,
    },
    metricItem: {
      alignItems: 'flex-start',
    },
    metricLabel: {
      fontSize: 9,
      fontWeight: '700',
      color: colors.gray500,
      letterSpacing: 0.6,
      marginBottom: 2,
    },
    metricValue: {
      fontSize: Typography.fontSizes.sm,
      fontWeight: '700',
      color: colors.text,
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
    metricValueMuted: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      fontWeight: '500',
    },
    noDataRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.gray900,
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.md,
      borderWidth: 1,
      borderColor: colors.gray800,
      marginBottom: Spacing.sm,
    },
    noDataText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      fontWeight: '500',
    },
    textEmerald: {
      color: colors.emerald400,
    },
    textAmber: {
      color: colors.amber400,
    },
    textRed: {
      color: colors.red400,
    },
    uptimeBarWrapper: {
      marginVertical: Spacing.xs,
    },
    footerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: Spacing.xs + 2,
      marginTop: Spacing.xs,
      borderTopWidth: 1,
      borderTopColor: 'rgba(55, 65, 81, 0.35)',
    },
    viewTelemetryText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      fontWeight: '600',
    },
  });
