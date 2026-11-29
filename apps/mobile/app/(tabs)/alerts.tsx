/**
 * apps/mobile/app/(tabs)/alerts.tsx
 *
 * Developer Alerts & Incident Notifications Screen.
 * Provides categorized push-style alerts for deployment successes/failures,
 * website outages, latency spikes, and uptime recoveries.
 *
 * Read/unread state is shared with the tab badge and header indicator through
 * AlertsContext. It is session-local and does not modify the imported mock data.
 */

import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AlertCard,
  AppHeader,
  EmptyState,
  FilterTabs,
  FilterTabOption,
  ScreenContainer,
} from '../../components';
import { BorderRadius, Spacing, ThemePalette } from '../../constants/theme';
import { useAlerts, useAppTheme } from '../../context';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { AlertItem } from '../../types/alerts';

type AlertFilter = 'all' | 'unread' | 'deployments' | 'monitoring';

export default function AlertsScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const { alerts, unreadCount, markAsRead, markAllAsRead } = useAlerts();
  const router = useRouter();
  const [selectedFilter, setSelectedFilter] = useState<AlertFilter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const deploymentAlertsCount = useMemo(
    () => alerts.filter((alert) => alert.category === 'deployments').length,
    [alerts]
  );

  const monitoringAlertsCount = useMemo(
    () => alerts.filter((alert) => alert.category === 'monitoring').length,
    [alerts]
  );

  const filterOptions: FilterTabOption<AlertFilter>[] = useMemo(
    () => [
      { id: 'all', label: 'All', count: alerts.length },
      { id: 'unread', label: 'Unread', count: unreadCount },
      { id: 'deployments', label: 'Deployments', count: deploymentAlertsCount },
      { id: 'monitoring', label: 'Monitoring', count: monitoringAlertsCount },
    ],
    [alerts.length, unreadCount, deploymentAlertsCount, monitoringAlertsCount]
  );

  const filteredAlerts = useMemo(() => {
    return alerts.filter((alert) => {
      if (selectedFilter === 'unread') return !alert.read;
      if (selectedFilter === 'deployments') return alert.category === 'deployments';
      if (selectedFilter === 'monitoring') return alert.category === 'monitoring';
      return true;
    });
  }, [alerts, selectedFilter]);

  const handleAlertPress = (alert: AlertItem) => {
    if (!alert.read) {
      markAsRead(alert.id);
    }

    if (alert.deploymentId) {
      router.push({
        pathname: '/deployment/[id]',
        params: { id: alert.deploymentId },
      });
    } else if (alert.monitorId) {
      router.push({
        pathname: '/monitoring/[id]',
        params: { id: alert.monitorId },
      });
    } else if (alert.projectId) {
      router.push({
        pathname: '/project/[id]',
        params: { id: alert.projectId },
      });
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 500);
  };

  const rightHeaderAction =
    unreadCount > 0 ? (
      <Pressable
        onPress={markAllAsRead}
        hitSlop={8}
        style={({ pressed }) => [styles.markAllBtn, pressed && styles.markAllBtnPressed]}
      >
        <Feather name="check-square" size={13} color={colors.blue400} />
        <Text style={styles.markAllText}>Mark all read</Text>
      </Pressable>
    ) : null;

  return (
    <ScreenContainer refreshing={refreshing} onRefresh={onRefresh}>
      <AppHeader
        title="Alerts"
        subtitle="Stay informed about your deployments."
        rightAction={rightHeaderAction}
      />

      <View style={styles.filterSection}>
        <FilterTabs
          options={filterOptions}
          selectedId={selectedFilter}
          onSelect={setSelectedFilter}
        />
      </View>

      <View style={styles.listSection}>
        {filteredAlerts.length > 0 ? (
          filteredAlerts.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              onPress={() => handleAlertPress(alert)}
              onMarkAsRead={() => markAsRead(alert.id)}
            />
          ))
        ) : (
          <EmptyState
            icon={selectedFilter === 'unread' ? 'check-circle' : 'bell'}
            title={
              selectedFilter === 'unread'
                ? "You're All Caught Up"
                : selectedFilter === 'deployments'
                  ? 'No Deployment Alerts'
                  : selectedFilter === 'monitoring'
                    ? 'No Monitoring Alerts'
                    : 'No Alerts Recorded'
            }
            description={
              selectedFilter === 'unread'
                ? 'All incidents and build notifications have been marked as read.'
                : 'No alerts match the selected category filter.'
            }
            actionTitle={selectedFilter !== 'all' ? 'View All Alerts' : undefined}
            onActionPress={selectedFilter !== 'all' ? () => setSelectedFilter('all') : undefined}
          />
        )}
      </View>
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    markAllBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: 'rgba(59, 130, 246, 0.12)',
      paddingHorizontal: Spacing.sm + 2,
      paddingVertical: 6,
      borderRadius: BorderRadius.full,
      borderWidth: 1,
      borderColor: 'rgba(59, 130, 246, 0.25)',
    },
    markAllBtnPressed: {
      backgroundColor: 'rgba(59, 130, 246, 0.22)',
    },
    markAllText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.blue400,
    },
    filterSection: {
      marginBottom: Spacing.md,
    },
    listSection: {
      paddingBottom: Spacing.xxl,
    },
  });
