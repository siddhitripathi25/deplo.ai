/**
 * apps/mobile/app/(tabs)/monitoring.tsx
 *
 * Website Monitoring Screen.
 * Provides developers with an instant pulse on website uptime,
 * response latency distributions, and synthetic endpoint checks.
 */
import { useAppTheme } from '../../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  CardContainer,
  EmptyState,
  FilterTabs,
  FilterTabOption,
  ScreenContainer,
  SearchBar,
  WebsiteMonitorCard,
} from '../../components';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../../constants/theme';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { mockMonitoringSummary, mockWebsites } from '../../data/mockMonitoring';
import { WebsiteMonitor } from '../../types/monitoring';

type MonitorFilter = 'all' | 'operational' | 'degraded' | 'down';

export default function MonitoringScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<MonitorFilter>('all');
  const [summary] = useState(mockMonitoringSummary);
  const [websites, setWebsites] = useState(mockWebsites);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // Simulate local mock data refresh
    setTimeout(() => {
      setWebsites((prev) =>
        prev.map((w) => ({
          ...w,
          lastChecked: 'Just now',
        }))
      );
      setRefreshing(false);
    }, 700);
  }, []);

  // Filter tabs options with counts
  const filterOptions: FilterTabOption<MonitorFilter>[] = useMemo(() => {
    return [
      { id: 'all', label: 'All', count: websites.length },
      {
        id: 'operational',
        label: 'Online',
        count: websites.filter((w) => w.status === 'operational').length,
      },
      {
        id: 'degraded',
        label: 'Degraded',
        count: websites.filter((w) => w.status === 'degraded').length,
      },
      {
        id: 'down',
        label: 'Down',
        count: websites.filter((w) => w.status === 'down').length,
      },
    ];
  }, [websites]);

  // Filtered & searched monitors
  const filteredMonitors = useMemo(() => {
    return websites.filter((site: WebsiteMonitor) => {
      // Status filter
      if (selectedFilter !== 'all' && site.status !== selectedFilter) {
        return false;
      }

      // Search filter
      if (searchQuery.trim().length > 0) {
        const query = searchQuery.toLowerCase().trim();
        const matchesName = site.name.toLowerCase().includes(query);
        const matchesUrl = site.url.toLowerCase().includes(query);
        return matchesName || matchesUrl;
      }

      return true;
    });
  }, [websites, selectedFilter, searchQuery]);

  const handleResetFilters = () => {
    setSelectedFilter('all');
    setSearchQuery('');
  };

  const handleMonitorPress = (site: WebsiteMonitor) => {
    router.push({
      pathname: '/monitoring/[id]',
      params: { id: site.id },
    });
  };

  const hasIssues = summary.downWebsites > 0 || summary.degradedWebsites > 0;

  return (
    <ScreenContainer refreshing={refreshing} onRefresh={onRefresh}>
      <AppHeader title="Monitoring" subtitle="Keep an eye on your websites." />

      {/* 1. Overall System Uptime Summary */}
      <CardContainer variant="accent" style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <View>
            <Text style={styles.summaryTitle}>OVERALL SYSTEM UPTIME</Text>
            <View style={styles.uptimeNumberRow}>
              <Text style={styles.uptimeBig}>{summary.overallUptime.toFixed(2)}%</Text>
              <View
                style={[
                  styles.overallStatusChip,
                  hasIssues ? styles.statusChipWarning : styles.statusChipGood,
                ]}
              >
                <Feather
                  name={hasIssues ? 'alert-triangle' : 'check'}
                  size={11}
                  color={hasIssues ? colors.amber400 : colors.emerald400}
                />
                <Text
                  style={[
                    styles.overallStatusText,
                    hasIssues ? styles.statusTextWarning : styles.statusTextGood,
                  ]}
                >
                  {summary.downWebsites > 0
                    ? `${summary.downWebsites} DOWN`
                    : summary.degradedWebsites > 0
                      ? `${summary.degradedWebsites} DEGRADED`
                      : 'ALL HEALTHY'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.avgLatencyBox}>
            <Text style={styles.avgLatencyLabel}>AVG RESPONSE</Text>
            <Text style={styles.avgLatencyVal}>{summary.averageResponseTimeMs}ms</Text>
          </View>
        </View>

        {/* Visual Multi-Color Distribution Bar */}
        <View style={styles.distributionBar}>
          <View
            style={[
              styles.distSegment,
              {
                flex: summary.onlineWebsites,
                backgroundColor: colors.emerald500,
              },
            ]}
          />
          {summary.degradedWebsites > 0 && (
            <View
              style={[
                styles.distSegment,
                {
                  flex: summary.degradedWebsites,
                  backgroundColor: colors.amber500,
                },
              ]}
            />
          )}
          {summary.downWebsites > 0 && (
            <View
              style={[
                styles.distSegment,
                {
                  flex: summary.downWebsites,
                  backgroundColor: colors.red500,
                },
              ]}
            />
          )}
        </View>

        {/* Metrics Row */}
        <View style={styles.metricCountsRow}>
          <View style={styles.metricCountItem}>
            <View style={[styles.dot, { backgroundColor: colors.blue400 }]} />
            <Text style={styles.metricCountText}>
              <Text style={styles.boldWhite}>{summary.totalWebsites}</Text> Monitored
            </Text>
          </View>

          <View style={styles.metricCountItem}>
            <View style={[styles.dot, { backgroundColor: colors.emerald400 }]} />
            <Text style={styles.metricCountText}>
              <Text style={styles.boldWhite}>{summary.onlineWebsites}</Text> Online
            </Text>
          </View>

          <View style={styles.metricCountItem}>
            <View style={[styles.dot, { backgroundColor: colors.amber400 }]} />
            <Text style={styles.metricCountText}>
              <Text style={styles.boldWhite}>{summary.degradedWebsites}</Text> Degraded
            </Text>
          </View>

          {summary.downWebsites > 0 && (
            <View style={styles.metricCountItem}>
              <View style={[styles.dot, { backgroundColor: colors.red400 }]} />
              <Text style={styles.metricCountText}>
                <Text style={styles.boldWhite}>{summary.downWebsites}</Text> Down
              </Text>
            </View>
          )}
        </View>
      </CardContainer>

      {/* 2. Search Input */}
      <View style={styles.searchSection}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by website or domain..."
          onClear={() => setSearchQuery('')}
        />
      </View>

      {/* 3. Filter Tabs */}
      <View style={styles.filterSection}>
        <FilterTabs
          options={filterOptions}
          selectedId={selectedFilter}
          onSelect={setSelectedFilter}
        />
      </View>

      {/* 4. Website Monitors List */}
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
              searchQuery.trim()
                ? `No monitored endpoints matched "${searchQuery.trim()}".`
                : 'No endpoints match the selected status filter.'
            }
            actionTitle="Reset Filters"
            onActionPress={handleResetFilters}
          />
        )}
      </View>
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) => StyleSheet.create({
  summaryCard: {
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  summaryTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.gray500,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  uptimeNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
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
