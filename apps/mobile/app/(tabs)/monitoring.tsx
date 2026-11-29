/**
 * apps/mobile/app/(tabs)/monitoring.tsx
 *
 * API-backed website monitoring list. Every website, status, response time,
 * and incident count comes from the authenticated backend. This screen does
 * not poll endpoints or synthesize uptime data.
 */
import { useAppTheme } from '../../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  CardContainer,
  EmptyState,
  ErrorState,
  FilterTabs,
  FilterTabOption,
  LoadingState,
  ScreenContainer,
  SearchBar,
  WebsiteMonitorCard,
} from '../../components';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { monitoringErrorMessage, monitoringService } from '../../services/monitoringService';
import type { ApiMonitoringStatus, WebsiteSummary } from '../../types/resources';
import type { WebsiteMonitor } from '../../types/monitoring';

type MonitorFilter = 'all' | ApiMonitoringStatus;

const STATUS_OPTIONS: MonitorFilter[] = ['all', 'up', 'degraded', 'down', 'unknown'];

const STATUS_LABELS: Record<MonitorFilter, string> = {
  all: 'All',
  up: 'Online',
  operational: 'Online',
  degraded: 'Degraded',
  down: 'Down',
  unknown: 'Unknown',
};

export default function MonitoringScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const router = useRouter();
  const { requestWithAuth } = useAuth();

  const [websites, setWebsites] = useState<WebsiteMonitor[]>([]);
  const [apiWebsites, setApiWebsites] = useState<WebsiteSummary[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<MonitorFilter>('all');
  const [error, setError] = useState<string | null>(null);

  const loadWebsites = useCallback(
    async (options: { silent?: boolean } = {}) => {
      if (!options.silent) {
        setIsLoading(true);
      }
      setError(null);
      try {
        const result = await requestWithAuth((accessToken) =>
          monitoringService.list(accessToken, {
            page: 1,
            limit: 100,
            ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
            ...(selectedFilter !== 'all' ? { status: selectedFilter } : {}),
          })
        );
        setWebsites(result.websites);
        setApiWebsites(result.apiWebsites);
        setTotalCount(result.pagination.total);
      } catch (loadError) {
        setError(monitoringErrorMessage(loadError));
      } finally {
        setIsLoading(false);
        setRefreshing(false);
      }
    },
    [requestWithAuth, searchQuery, selectedFilter]
  );

  useEffect(() => {
    void loadWebsites();
  }, [loadWebsites]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void loadWebsites({ silent: true });
  }, [loadWebsites]);

  const summary = useMemo(() => {
    let upChecks = 0;
    let downChecks = 0;
    let responseTotal = 0;
    let responseSamples = 0;
    const statusCounts: Record<Exclude<MonitorFilter, 'all'>, number> = {
      up: 0,
      operational: 0,
      degraded: 0,
      down: 0,
      unknown: 0,
    };

    for (const website of apiWebsites) {
      upChecks += website.upChecks;
      downChecks += website.downChecks;
      if (website.averageResponseTimeMs !== null) {
        responseTotal += website.averageResponseTimeMs;
        responseSamples += 1;
      }
      if (website.status in statusCounts) {
        statusCounts[website.status as Exclude<MonitorFilter, 'all'>] += 1;
      }
    }

    const recordedChecks = upChecks + downChecks;
    return {
      recordedChecks,
      successRate: recordedChecks > 0 ? (upChecks / recordedChecks) * 100 : null,
      averageResponseMs: responseSamples > 0 ? Math.round(responseTotal / responseSamples) : null,
      statusCounts,
      loadedCount: apiWebsites.length,
    };
  }, [apiWebsites]);

  const filterOptions: FilterTabOption<MonitorFilter>[] = useMemo(
    () =>
      STATUS_OPTIONS.map((status) => ({
        id: status,
        label: STATUS_LABELS[status],
        count:
          status === 'all'
            ? totalCount
            : status === 'up'
              ? summary.statusCounts.up + summary.statusCounts.operational
              : summary.statusCounts[status],
      })),
    [summary.statusCounts, totalCount]
  );

  const filteredMonitors = useMemo(
    () =>
      websites.filter((monitor) => {
        if (selectedFilter === 'all') {
          return true;
        }
        return (
          monitor.status === selectedFilter ||
          (selectedFilter === 'up' && monitor.status === 'operational')
        );
      }),
    [selectedFilter, websites]
  );

  const handleResetFilters = () => {
    setSelectedFilter('all');
    setSearchQuery('');
  };

  const handleMonitorPress = (site: WebsiteMonitor) => {
    router.push({ pathname: '/monitoring/[id]', params: { id: site.id } });
  };

  const { down, degraded } = summary.statusCounts;
  const statusChip =
    down > 0
      ? { label: `${down} DOWN`, tone: 'warning' as const, icon: 'alert-triangle' as const }
      : degraded > 0
        ? {
            label: `${degraded} DEGRADED`,
            tone: 'warning' as const,
            icon: 'alert-triangle' as const,
          }
        : summary.recordedChecks > 0
          ? { label: 'NO OPEN ISSUES', tone: 'good' as const, icon: 'check' as const }
          : { label: 'NO CHECK DATA', tone: 'neutral' as const, icon: 'minus-circle' as const };

  return (
    <ScreenContainer refreshing={refreshing} onRefresh={onRefresh}>
      <AppHeader title="Monitoring" subtitle="Stored website checks and incident history." />

      <CardContainer variant="accent" style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <View style={styles.summaryTitleGroup}>
            <Text style={styles.summaryTitle}>CHECK RESULTS (LOADED TARGETS)</Text>
            <View style={styles.uptimeNumberRow}>
              <Text style={styles.uptimeBig}>
                {summary.successRate === null ? '—' : `${summary.successRate.toFixed(2)}%`}
              </Text>
              <View
                style={[
                  styles.overallStatusChip,
                  statusChip.tone === 'warning'
                    ? styles.statusChipWarning
                    : statusChip.tone === 'good'
                      ? styles.statusChipGood
                      : styles.statusChipNeutral,
                ]}
              >
                <Feather
                  name={statusChip.icon}
                  size={11}
                  color={
                    statusChip.tone === 'warning'
                      ? colors.amber400
                      : statusChip.tone === 'good'
                        ? colors.emerald400
                        : colors.gray400
                  }
                />
                <Text
                  style={[
                    styles.overallStatusText,
                    statusChip.tone === 'warning'
                      ? styles.statusTextWarning
                      : statusChip.tone === 'good'
                        ? styles.statusTextGood
                        : styles.statusTextNeutral,
                  ]}
                >
                  {statusChip.label}
                </Text>
              </View>
            </View>
            <Text style={styles.summaryHint}>No checks are scheduled by this app.</Text>
          </View>

          <View style={styles.avgLatencyBox}>
            <Text style={styles.avgLatencyLabel}>AVG RESPONSE</Text>
            <Text style={styles.avgLatencyVal}>
              {summary.averageResponseMs === null ? '—' : `${summary.averageResponseMs}ms`}
            </Text>
          </View>
        </View>

        <View style={styles.distributionBar}>
          {summary.loadedCount > 0 ? (
            <>
              <View
                style={[
                  styles.distSegment,
                  {
                    flex: summary.statusCounts.up + summary.statusCounts.operational,
                    backgroundColor: colors.emerald500,
                  },
                ]}
              />
              <View
                style={[
                  styles.distSegment,
                  { flex: summary.statusCounts.degraded, backgroundColor: colors.amber500 },
                ]}
              />
              <View
                style={[
                  styles.distSegment,
                  { flex: summary.statusCounts.down, backgroundColor: colors.red500 },
                ]}
              />
              <View
                style={[
                  styles.distSegment,
                  { flex: summary.statusCounts.unknown, backgroundColor: colors.gray600 },
                ]}
              />
            </>
          ) : (
            <View style={[styles.distSegment, { flex: 1, backgroundColor: colors.gray700 }]} />
          )}
        </View>

        <View style={styles.metricCountsRow}>
          <View style={styles.metricCountItem}>
            <View style={[styles.dot, { backgroundColor: colors.blue400 }]} />
            <Text style={styles.metricCountText}>
              <Text style={styles.boldWhite}>{totalCount}</Text> Registered
            </Text>
          </View>
          <View style={styles.metricCountItem}>
            <View style={[styles.dot, { backgroundColor: colors.emerald400 }]} />
            <Text style={styles.metricCountText}>
              <Text style={styles.boldWhite}>
                {summary.statusCounts.up + summary.statusCounts.operational}
              </Text>{' '}
              Up
            </Text>
          </View>
          <View style={styles.metricCountItem}>
            <View style={[styles.dot, { backgroundColor: colors.amber400 }]} />
            <Text style={styles.metricCountText}>
              <Text style={styles.boldWhite}>{summary.statusCounts.degraded}</Text> Degraded
            </Text>
          </View>
          <View style={styles.metricCountItem}>
            <View style={[styles.dot, { backgroundColor: colors.red400 }]} />
            <Text style={styles.metricCountText}>
              <Text style={styles.boldWhite}>{summary.statusCounts.down}</Text> Down
            </Text>
          </View>
        </View>
      </CardContainer>

      <View style={styles.searchSection}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by website or domain..."
          onClear={() => setSearchQuery('')}
        />
      </View>

      <View style={styles.filterSection}>
        <FilterTabs
          options={filterOptions}
          selectedId={selectedFilter}
          onSelect={setSelectedFilter}
        />
      </View>

      {isLoading ? <LoadingState message="Loading monitored websites…" /> : null}

      {error ? (
        <ErrorState
          title="Unable to load monitoring"
          message={error}
          onRetry={() => void loadWebsites()}
        />
      ) : null}

      {!isLoading && !error ? (
        <View style={styles.listSection}>
          {filteredMonitors.length > 0 ? (
            filteredMonitors.map((site) => (
              <WebsiteMonitorCard
                key={site.id}
                monitor={site}
                onPress={() => handleMonitorPress(site)}
              />
            ))
          ) : (
            <EmptyState
              icon="activity"
              title="No websites found"
              description={
                searchQuery.trim() || selectedFilter !== 'all'
                  ? 'No monitored endpoints match the current search or status filter.'
                  : 'No monitoring data yet. Register a website from a project to get started.'
              }
              actionTitle="Reset Filters"
              onActionPress={handleResetFilters}
            />
          )}
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    summaryCard: {
      padding: Spacing.md,
      marginBottom: Spacing.md,
    },
    summaryHeader: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      marginBottom: Spacing.md,
      gap: Spacing.sm,
    },
    summaryTitleGroup: {
      flex: 1,
    },
    summaryTitle: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.gray500,
      letterSpacing: 0.6,
      marginBottom: 4,
    },
    summaryHint: {
      fontSize: 10,
      color: colors.gray500,
      marginTop: 4,
    },
    uptimeNumberRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      flexWrap: 'wrap',
    },
    uptimeBig: {
      fontSize: Typography.fontSizes.xxl,
      fontWeight: '800',
      color: colors.text,
      letterSpacing: -0.5,
    },
    overallStatusChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: BorderRadius.full,
      borderWidth: 1,
    },
    statusChipGood: {
      backgroundColor: 'rgba(16, 185, 129, 0.12)',
      borderColor: 'rgba(16, 185, 129, 0.25)',
    },
    statusChipWarning: {
      backgroundColor: 'rgba(245, 158, 11, 0.12)',
      borderColor: 'rgba(245, 158, 11, 0.25)',
    },
    statusChipNeutral: {
      backgroundColor: 'rgba(107, 114, 128, 0.12)',
      borderColor: 'rgba(107, 114, 128, 0.28)',
    },
    overallStatusText: {
      fontSize: 10,
      fontWeight: '700',
      letterSpacing: 0.4,
    },
    statusTextGood: {
      color: colors.emerald400,
    },
    statusTextWarning: {
      color: colors.amber400,
    },
    statusTextNeutral: {
      color: colors.gray400,
    },
    avgLatencyBox: {
      alignItems: 'flex-end',
    },
    avgLatencyLabel: {
      fontSize: 9,
      fontWeight: '700',
      color: colors.gray500,
      letterSpacing: 0.6,
      marginBottom: 2,
    },
    avgLatencyVal: {
      fontSize: Typography.fontSizes.lg,
      fontWeight: '700',
      color: colors.blue400,
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
    distributionBar: {
      flexDirection: 'row',
      height: 6,
      borderRadius: BorderRadius.full,
      overflow: 'hidden',
      backgroundColor: colors.gray800,
      marginBottom: Spacing.md,
      gap: 2,
    },
    distSegment: {
      height: '100%',
      borderRadius: 1,
    },
    metricCountsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: Spacing.sm,
      paddingTop: Spacing.sm,
      borderTopWidth: 1,
      borderTopColor: 'rgba(55, 65, 81, 0.35)',
    },
    metricCountItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    metricCountText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
    },
    boldWhite: {
      color: colors.text,
      fontWeight: '700',
    },
    searchSection: {
      marginBottom: Spacing.sm,
    },
    filterSection: {
      marginBottom: Spacing.md,
    },
    listSection: {
      paddingBottom: Spacing.xxl,
    },
  });
