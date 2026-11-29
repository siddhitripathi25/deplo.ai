/**
 * apps/mobile/app/monitoring/[id].tsx
 *
 * Dedicated Website Monitoring Detail Screen.
 * Displays real-time endpoint status, 24-hour response latency chart,
 * 30-check uptime timeline, SSL certificate validity, and incident history.
 */
import { useAppTheme } from '../../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Button,
  CardContainer,
  EmptyState,
  ErrorState,
  IncidentCard,
  ResponseTimeChart,
  ScreenContainer,
  SectionHeader,
  UptimeBar,
} from '../../components';
import { getMonitorStatusConfig } from '../../components/WebsiteMonitorCard';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../../constants/theme';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { mockWebsites } from '../../data/mockMonitoring';

export default function WebsiteMonitoringDetailScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  const monitor = mockWebsites.find((w) => w.id === id);

  if (!monitor) {
    return (
      <ScreenContainer>
        <AppHeader title="Website Not Found" showBack />
        <ErrorState
          title="Monitoring Target Unavailable"
          message={`Could not locate monitored website "${id ?? 'unknown'}".`}
          onRetry={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  const statusCfg = getMonitorStatusConfig(monitor.status, colors);

  const handleOpenUrl = async () => {
    const canOpen = await Linking.canOpenURL(monitor.url);
    if (canOpen) {
      await Linking.openURL(monitor.url);
    }
  };

  const handleViewProject = () => {
    router.push({
      pathname: '/project/[id]',
      params: { id: monitor.projectId },
    });
  };

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 600);
  };

  return (
    <ScreenContainer refreshing={refreshing} onRefresh={onRefresh}>
      <AppHeader title={monitor.name} subtitle={monitor.url.replace(/^https?:\/\//, '')} showBack />

      {/* Primary Overview Card */}
      <CardContainer variant="accent" style={styles.overviewCard}>
        {/* Top Status & Name */}
        <View style={styles.overviewTopRow}>
          <View style={styles.titleGroup}>
            <View style={[styles.statusDot, { backgroundColor: statusCfg.dotColor }]} />
            <Text style={styles.monitorTitle}>{monitor.name}</Text>
          </View>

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

        {monitor.statusMessage && (
          <View style={styles.statusMessageBanner}>
            <Feather name="alert-circle" size={13} color={statusCfg.color} />
            <Text style={[styles.statusMessageText, { color: statusCfg.color }]}>
              {monitor.statusMessage}
            </Text>
          </View>
        )}

        {/* Live URL Row */}
        <Pressable
          style={({ pressed }) => [styles.urlRow, pressed && styles.urlRowPressed]}
          onPress={handleOpenUrl}
        >
          <View style={styles.urlContent}>
            <Feather name="globe" size={14} color={colors.blue400} />
            <Text style={styles.urlText}>{monitor.url}</Text>
          </View>
          <Feather name="external-link" size={14} color={colors.gray400} />
        </Pressable>

        {/* Metrics Grid */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>CURRENT LATENCY</Text>
            <Text
              style={[
                styles.metricValue,
                monitor.status === 'down' ? styles.textRed : styles.textEmerald,
              ]}
            >
              {monitor.status === 'down' ? 'Timeout' : `${monitor.currentResponseTimeMs}ms`}
            </Text>
          </View>

          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>UPTIME (30D)</Text>
            <Text style={[styles.metricValue, styles.textEmerald]}>
              {monitor.uptimePercentage.toFixed(2)}%
            </Text>
          </View>

          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>CHECK INTERVAL</Text>
            <Text style={styles.metricValue}>{monitor.checkIntervalSeconds}s</Text>
          </View>

          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>SSL STATUS</Text>
            <View style={styles.sslRow}>
              <Feather name="shield" size={12} color={colors.emerald400} />
              <Text style={styles.sslText}>Valid ({monitor.sslExpiresInDays}d)</Text>
            </View>
          </View>
        </View>
      </CardContainer>

      {/* Quick Action Buttons */}
      <View style={styles.actionButtonsRow}>
        <Button
          title="Visit Website"
          icon={<Feather name="external-link" size={14} color={colors.gray200} />}
          variant="secondary"
          size="sm"
          onPress={handleOpenUrl}
          style={styles.actionButton}
        />
        <Button
          title="View Project"
          icon={<Feather name="folder" size={14} color={colors.gray200} />}
          variant="secondary"
          size="sm"
          onPress={handleViewProject}
          style={styles.actionButton}
        />
      </View>

      {/* Response Time History Chart */}
      <SectionHeader
        title="Response Latency"
        subtitle={`Average ${monitor.averageResponseTimeMs}ms over the last 24 hours`}
      />
      <ResponseTimeChart
        data={monitor.responseTimeHistory}
        averageMs={monitor.averageResponseTimeMs}
      />

      {/* Uptime History Stepper */}
      <SectionHeader
        title="Uptime Timeline"
        subtitle="Last 30 consecutive synthetic health checks"
      />
      <CardContainer style={styles.uptimeCard}>
        <UptimeBar
          history={monitor.uptimeHistory}
          showLabels
          uptimePercentage={monitor.uptimePercentage}
        />

        <View style={styles.uptimeMeta}>
          <View style={styles.uptimeMetaItem}>
            <Feather name="clock" size={11} color={colors.gray500} />
            <Text style={styles.uptimeMetaText}>Checked {monitor.lastChecked}</Text>
          </View>
          <View style={styles.uptimeMetaItem}>
            <Feather name="map-pin" size={11} color={colors.gray500} />
            <Text style={styles.uptimeMetaText}>Edge Node: us-east-1</Text>
          </View>
        </View>
      </CardContainer>

      {/* Incident History Section */}
      <SectionHeader
        title="Incident History"
        subtitle={`${monitor.incidents.length} recorded incident${monitor.incidents.length === 1 ? '' : 's'}`}
      />
      {monitor.incidents.length > 0 ? (
        monitor.incidents.map((incident) => <IncidentCard key={incident.id} incident={incident} />)
      ) : (
        <EmptyState
          icon="check-circle"
          title="No Incidents Reported"
          description="All synthetic checks have succeeded with zero recorded downtime for this endpoint."
        />
      )}

      <View style={styles.bottomSpacer} />
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) => StyleSheet.create({
  overviewCard: {
    padding: Spacing.md,
    marginTop: Spacing.xs,
  },
  overviewTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  monitorTitle: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.3,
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
  statusMessageBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
  },
  statusMessageText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: '600',
  },
  urlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.gray900,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: colors.gray800,
    marginBottom: Spacing.md,
  },
  urlRowPressed: {
    backgroundColor: colors.gray800,
  },
  urlContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  urlText: {
    fontSize: Typography.fontSizes.sm,
    color: colors.blue400,
    fontWeight: '600',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.gray800,
  },
  metricItem: {
    width: '45%',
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
    color: colors.gray200,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  sslRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sslText: {
    fontSize: Typography.fontSizes.xs,
    color: colors.emerald400,
    fontWeight: '600',
  },
  textEmerald: {
    color: colors.emerald400,
  },
  textRed: {
    color: colors.red400,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginVertical: Spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
  uptimeCard: {
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  uptimeMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
    paddingTop: Spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: 'rgba(55, 65, 81, 0.25)',
  },
  uptimeMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  uptimeMetaText: {
    fontSize: 10,
    color: colors.gray500,
  },
  bottomSpacer: {
    height: Spacing.xxl,
  },
});
