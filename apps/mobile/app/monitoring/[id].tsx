/**
 * apps/mobile/app/monitoring/[id].tsx
 *
 * API-backed detail screen for one monitored website. Status, latest response
 * time, check history, incident history, and editable configuration all come
 * from the authenticated backend. Missing checks are shown as missing, never
 * as healthy or operational.
 */
import { useAppTheme } from '../../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert as NativeAlert,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  AppHeader,
  Button,
  CardContainer,
  EmptyState,
  ErrorState,
  IncidentCard,
  LoadingState,
  ResponseTimeChart,
  ScreenContainer,
  SectionHeader,
  UptimeBar,
} from '../../components';
import { getMonitorStatusConfig } from '../../components/WebsiteMonitorCard';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import {
  monitoringErrorMessage,
  monitoringService,
  toCheckPoint,
  toUiIncident,
} from '../../services/monitoringService';
import type { WebsiteDetail, WebsiteUpdates } from '../../types/resources';
import type {
  MonitoringIncident,
  ResponseTimePoint,
  UptimeCheckPoint,
  WebsiteMonitor,
} from '../../types/monitoring';

interface DetailData {
  detail: WebsiteDetail;
  monitor: WebsiteMonitor;
  incidents: MonitoringIncident[];
  uptimeHistory: UptimeCheckPoint[];
  responseHistory: ResponseTimePoint[];
}

export default function WebsiteMonitoringDetailScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const websiteId = Array.isArray(params.id) ? params.id[0] : params.id;
  const router = useRouter();
  const { requestWithAuth } = useAuth();

  const [data, setData] = useState<DetailData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState('');
  const [isEnabled, setIsEnabled] = useState(true);
  const [intervalText, setIntervalText] = useState('300');

  const loadDetail = useCallback(
    async (options: { silent?: boolean } = {}) => {
      if (!websiteId) {
        setIsLoading(false);
        return;
      }
      if (!options.silent) {
        setIsLoading(true);
      }
      setError(null);
      try {
        const loaded = await requestWithAuth(async (accessToken) => {
          const [detailResult, checks, incidents] = await Promise.all([
            monitoringService.getDetails(accessToken, websiteId),
            monitoringService.listChecks(accessToken, websiteId, { page: 1, limit: 100 }),
            monitoringService.listIncidents(accessToken, websiteId, { page: 1, limit: 100 }),
          ]);
          return { detailResult, checks, incidents };
        });

        const uptimeHistory = loaded.checks.checks.map(toCheckPoint).reverse();
        const responseHistory: ResponseTimePoint[] = loaded.checks.checks
          .slice(0, 24)
          .reverse()
          .map((check) => ({
            timeLabel: new Date(check.checkedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            responseTimeMs: check.responseTimeMs ?? 0,
          }));

        setData({
          detail: loaded.detailResult.detail,
          monitor: {
            ...loaded.detailResult.monitor,
            uptimeHistory,
            responseTimeHistory: responseHistory,
            incidents: loaded.incidents.incidents.map((incident) =>
              toUiIncident(incident, loaded.detailResult.detail.url)
            ),
          },
          incidents: loaded.incidents.incidents.map((incident) =>
            toUiIncident(incident, loaded.detailResult.detail.url)
          ),
          uptimeHistory,
          responseHistory,
        });
      } catch (loadError) {
        setError(monitoringErrorMessage(loadError));
      } finally {
        setIsLoading(false);
        setRefreshing(false);
      }
    },
    [requestWithAuth, websiteId]
  );

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (!data) {
      return;
    }
    setDisplayName(data.detail.displayName);
    setIsEnabled(data.detail.isEnabled);
    setIntervalText(String(data.detail.checkIntervalSeconds));
  }, [data]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void loadDetail({ silent: true });
  }, [loadDetail]);

  const handleOpenUrl = async (url: string) => {
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    }
  };

  const handleSaveConfig = async () => {
    if (!websiteId || !data) {
      return;
    }
    const name = displayName.trim();
    const interval = Number(intervalText);

    if (!name || name.length > 100) {
      NativeAlert.alert('Invalid name', 'Display name must be between 1 and 100 characters.');
      return;
    }
    if (!Number.isInteger(interval) || interval < 30 || interval > 86400) {
      NativeAlert.alert(
        'Invalid interval',
        'Check interval must be an integer from 30 to 86400 seconds.'
      );
      return;
    }

    const updates: WebsiteUpdates = {
      displayName: name,
      isEnabled,
      checkIntervalSeconds: interval,
    };

    setIsSaving(true);
    setError(null);
    try {
      await requestWithAuth((accessToken) =>
        monitoringService.update(accessToken, websiteId, updates)
      );
      await loadDetail({ silent: true });
      NativeAlert.alert('Saved', 'Monitoring configuration was updated.');
    } catch (saveError) {
      const message = monitoringErrorMessage(saveError);
      setError(message);
      NativeAlert.alert('Unable to save', message);
    } finally {
      setIsSaving(false);
    }
  };

  if (!websiteId) {
    return (
      <ScreenContainer>
        <AppHeader title="Website Not Found" showBack />
        <ErrorState
          title="Monitoring Target Unavailable"
          message="No website ID was provided."
          onRetry={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  if (isLoading && !data) {
    return (
      <ScreenContainer>
        <AppHeader title="Website Monitoring" showBack />
        <LoadingState message="Loading monitoring details…" />
      </ScreenContainer>
    );
  }

  if (!data) {
    return (
      <ScreenContainer>
        <AppHeader title="Website Not Found" showBack />
        <ErrorState
          title="Unable to load this website"
          message={error ?? 'The monitored website is unavailable.'}
          onRetry={() => void loadDetail()}
        />
      </ScreenContainer>
    );
  }

  const { detail, monitor, incidents, uptimeHistory, responseHistory } = data;
  const statusCfg = getMonitorStatusConfig(monitor.status, colors);
  const latestResponse = detail.latestCheck?.responseTimeMs ?? null;
  const hasChecks = detail.totalChecks > 0;

  return (
    <ScreenContainer refreshing={refreshing} onRefresh={onRefresh}>
      <AppHeader
        title={detail.displayName}
        subtitle={detail.url.replace(/^https?:\/\//, '')}
        showBack
      />

      {error ? (
        <ErrorState
          title="Some information could not be refreshed"
          message={error}
          onRetry={() => void loadDetail()}
        />
      ) : null}

      <CardContainer variant="accent" style={styles.overviewCard}>
        <View style={styles.overviewTopRow}>
          <View style={styles.titleGroup}>
            <View style={[styles.statusDot, { backgroundColor: statusCfg.dotColor }]} />
            <Text style={styles.monitorTitle}>{detail.displayName}</Text>
          </View>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: statusCfg.bg, borderColor: statusCfg.border },
            ]}
          >
            <Text style={[styles.statusPillText, { color: statusCfg.color }]}>
              {statusCfg.label}
            </Text>
          </View>
        </View>

        {!detail.isEnabled ? (
          <View style={styles.pausedBanner}>
            <Feather name="pause-circle" size={13} color={colors.gray300} />
            <Text style={styles.pausedText}>Monitoring is paused for this website.</Text>
          </View>
        ) : null}

        {detail.latestCheck?.errorMessage ? (
          <View style={styles.statusMessageBanner}>
            <Feather name="alert-circle" size={13} color={statusCfg.color} />
            <Text style={[styles.statusMessageText, { color: statusCfg.color }]}>
              {detail.latestCheck.errorMessage}
            </Text>
          </View>
        ) : null}

        <Pressable
          style={({ pressed }) => [styles.urlRow, pressed && styles.urlRowPressed]}
          onPress={() => void handleOpenUrl(detail.url)}
        >
          <View style={styles.urlContent}>
            <Feather name="globe" size={14} color={colors.blue400} />
            <Text style={styles.urlText}>{detail.url}</Text>
          </View>
          <Feather name="external-link" size={14} color={colors.gray400} />
        </Pressable>

        <View style={styles.metricsGrid}>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>LATEST RESPONSE</Text>
            <Text
              style={[
                styles.metricValue,
                latestResponse === null ? styles.textMuted : styles.textEmerald,
              ]}
            >
              {latestResponse === null ? 'No data' : `${latestResponse}ms`}
            </Text>
          </View>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>SUCCESS RATE</Text>
            <Text
              style={[
                styles.metricValue,
                detail.uptimePercentage === null ? styles.textMuted : styles.textEmerald,
              ]}
            >
              {detail.uptimePercentage === null
                ? 'No checks yet'
                : `${detail.uptimePercentage.toFixed(2)}%`}
            </Text>
          </View>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>CHECKS RECORDED</Text>
            <Text style={styles.metricValue}>{detail.totalChecks}</Text>
          </View>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>OPEN INCIDENTS</Text>
            <Text
              style={[
                styles.metricValue,
                detail.openIncidentCount > 0 ? styles.textRed : styles.textEmerald,
              ]}
            >
              {detail.openIncidentCount}
            </Text>
          </View>
        </View>
      </CardContainer>

      <View style={styles.actionButtonsRow}>
        <Button
          title="Visit Website"
          icon={<Feather name="external-link" size={14} color={colors.gray200} />}
          variant="secondary"
          size="sm"
          onPress={() => void handleOpenUrl(detail.url)}
          style={styles.actionButton}
        />
        <Button
          title="View Project"
          icon={<Feather name="folder" size={14} color={colors.gray200} />}
          variant="secondary"
          size="sm"
          onPress={() =>
            router.push({ pathname: '/project/[id]', params: { id: detail.projectId } })
          }
          style={styles.actionButton}
        />
      </View>

      <SectionHeader
        title="Monitoring Configuration"
        subtitle="Saved through the authenticated API."
      />
      <CardContainer style={styles.configCard}>
        <View style={styles.configRow}>
          <View style={styles.configCopy}>
            <Text style={styles.configTitle}>Monitoring enabled</Text>
            <Text style={styles.configSubtitle}>Pause or resume accepting stored checks.</Text>
          </View>
          <Switch
            value={isEnabled}
            onValueChange={setIsEnabled}
            disabled={isSaving}
            accessibilityLabel="Monitoring enabled"
          />
        </View>

        <Text style={styles.fieldLabel}>Display name</Text>
        <TextInput
          style={styles.textInput}
          value={displayName}
          onChangeText={setDisplayName}
          editable={!isSaving}
          maxLength={100}
          placeholder="Website name"
          placeholderTextColor={colors.gray500}
        />

        <Text style={styles.fieldLabel}>Check interval (seconds)</Text>
        <TextInput
          style={styles.textInput}
          value={intervalText}
          onChangeText={setIntervalText}
          editable={!isSaving}
          keyboardType="number-pad"
          maxLength={5}
          placeholder="300"
          placeholderTextColor={colors.gray500}
        />
        <Text style={styles.configHint}>
          Allowed range: 30 to 86400 seconds. No polling is started by the app.
        </Text>

        <Button
          title={isSaving ? 'Saving…' : 'Save configuration'}
          variant="primary"
          size="sm"
          onPress={() => void handleSaveConfig()}
          disabled={isSaving}
          style={styles.saveButton}
        />
      </CardContainer>

      <SectionHeader
        title="Response Latency"
        subtitle={
          hasChecks
            ? `Average ${detail.averageResponseTimeMs ?? 0}ms across stored checks`
            : 'No stored checks'
        }
      />
      {responseHistory.length > 0 ? (
        <ResponseTimeChart data={responseHistory} averageMs={detail.averageResponseTimeMs ?? 0} />
      ) : (
        <EmptyState
          icon="activity"
          title="No monitoring data yet."
          description="Response times appear after a check is recorded by the monitoring ingestion service."
        />
      )}

      <SectionHeader
        title="Check History"
        subtitle={`${detail.totalChecks} recorded check${detail.totalChecks === 1 ? '' : 's'}`}
      />
      {uptimeHistory.length > 0 ? (
        <CardContainer style={styles.uptimeCard}>
          <UptimeBar
            history={uptimeHistory}
            showLabels
            uptimePercentage={detail.uptimePercentage ?? undefined}
          />
          <View style={styles.uptimeMeta}>
            <View style={styles.uptimeMetaItem}>
              <Feather name="clock" size={11} color={colors.gray500} />
              <Text style={styles.uptimeMetaText}>
                {detail.lastCheckedAt
                  ? `Checked ${new Date(detail.lastCheckedAt).toLocaleString()}`
                  : 'Never checked'}
              </Text>
            </View>
            <View style={styles.uptimeMetaItem}>
              <Feather name="map-pin" size={11} color={colors.gray500} />
              <Text style={styles.uptimeMetaText}>{detail.projectName}</Text>
            </View>
          </View>
        </CardContainer>
      ) : (
        <EmptyState
          icon="clock"
          title="No monitoring data yet."
          description="Check results will appear here once recorded."
        />
      )}

      <SectionHeader
        title="Incident History"
        subtitle={`${incidents.length} recorded incident${incidents.length === 1 ? '' : 's'}`}
      />
      {incidents.length > 0 ? (
        incidents.map((incident) => <IncidentCard key={incident.id} incident={incident} />)
      ) : (
        <EmptyState
          icon="check-circle"
          title="No incidents recorded"
          description="No downtime incidents are stored for this website."
        />
      )}

      <View style={styles.bottomSpacer} />
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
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
    pausedBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: 'rgba(107, 114, 128, 0.12)',
      paddingHorizontal: Spacing.sm,
      paddingVertical: 6,
      borderRadius: BorderRadius.sm,
      marginBottom: Spacing.sm,
    },
    pausedText: {
      fontSize: Typography.fontSizes.xs,
      fontWeight: '600',
      color: colors.gray300,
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
    textEmerald: {
      color: colors.emerald400,
    },
    textRed: {
      color: colors.red400,
    },
    textMuted: {
      color: colors.gray500,
    },
    actionButtonsRow: {
      flexDirection: 'row',
      gap: Spacing.sm,
      marginVertical: Spacing.sm,
    },
    actionButton: {
      flex: 1,
    },
    configCard: {
      padding: Spacing.md,
      marginBottom: Spacing.sm,
    },
    configRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.md,
      paddingBottom: Spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: colors.gray800,
    },
    configCopy: {
      flex: 1,
    },
    configTitle: {
      fontSize: Typography.fontSizes.sm,
      fontWeight: '700',
      color: colors.text,
    },
    configSubtitle: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
      marginTop: 2,
    },
    fieldLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.gray400,
      letterSpacing: 0.4,
      marginTop: Spacing.md,
      marginBottom: 6,
    },
    textInput: {
      backgroundColor: colors.gray900,
      borderColor: colors.gray800,
      borderWidth: 1,
      borderRadius: BorderRadius.md,
      color: colors.text,
      fontSize: Typography.fontSizes.sm,
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.sm,
    },
    configHint: {
      fontSize: 10,
      color: colors.gray500,
      marginTop: 6,
    },
    saveButton: {
      marginTop: Spacing.md,
    },
    uptimeCard: {
      padding: Spacing.md,
      marginBottom: Spacing.sm,
    },
    uptimeMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: Spacing.xs,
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
