/**
 * apps/mobile/app/(tabs)/alerts.tsx
 *
 * Database-backed Alerts screen. Categories, severity, read state, filters,
 * and pagination all come from GET /api/v1/alerts. No mock alerts are used.
 */

import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AlertCard,
  AppHeader,
  EmptyState,
  ErrorState,
  FilterTabs,
  FilterTabOption,
  LoadingState,
  ScreenContainer,
} from '../../components';
import { BorderRadius, Spacing, ThemePalette } from '../../constants/theme';
import { useAlerts, useAppTheme, useAuth } from '../../context';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { alertsErrorMessage, alertsService, toUiAlert } from '../../services/alertsService';
import type { AlertItem } from '../../types/alerts';
import type { ApiAlertCategory, PaginationMeta } from '../../types/resources';

type AlertFilter = 'all' | 'unread' | 'deployments' | 'monitoring';

const EMPTY_PAGINATION: PaginationMeta = { page: 1, limit: 10, total: 0, totalPages: 0 };

export default function AlertsScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const router = useRouter();
  const { requestWithAuth } = useAuth();
  const {
    unreadCount,
    isMutating,
    error: contextError,
    refreshAlerts,
    refreshUnreadCount,
    markAsRead: contextMarkAsRead,
    markAllAsRead: contextMarkAllAsRead,
  } = useAlerts();

  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>(EMPTY_PAGINATION);
  const [selectedFilter, setSelectedFilter] = useState<AlertFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const queryForFilter = useCallback(
    (filter: AlertFilter, page: number) => ({
      page,
      limit: 10,
      ...(filter === 'unread' ? { isRead: false } : {}),
      ...(filter === 'deployments' || filter === 'monitoring'
        ? { category: filter as ApiAlertCategory }
        : {}),
    }),
    []
  );

  const loadAlerts = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await requestWithAuth((accessToken) =>
        alertsService.list(accessToken, queryForFilter(selectedFilter, 1))
      );
      setAlerts(result.alerts.map(toUiAlert));
      setPagination(result.pagination);
    } catch (loadError) {
      setError(alertsErrorMessage(loadError));
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [queryForFilter, requestWithAuth, selectedFilter]);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  const loadMore = useCallback(async () => {
    if (isLoadingMore || pagination.page >= pagination.totalPages) {
      return;
    }
    setIsLoadingMore(true);
    try {
      const nextPage = pagination.page + 1;
      const result = await requestWithAuth((accessToken) =>
        alertsService.list(accessToken, queryForFilter(selectedFilter, nextPage))
      );
      setAlerts((current) => {
        const existingIds = new Set(current.map((alert) => alert.id));
        return [
          ...current,
          ...result.alerts.map(toUiAlert).filter((alert) => !existingIds.has(alert.id)),
        ];
      });
      setPagination(result.pagination);
    } catch (loadError) {
      setError(alertsErrorMessage(loadError));
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, pagination, queryForFilter, requestWithAuth, selectedFilter]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void Promise.all([loadAlerts(), refreshAlerts(), refreshUnreadCount()]).finally(() =>
      setRefreshing(false)
    );
  }, [loadAlerts, refreshAlerts, refreshUnreadCount]);

  const filterOptions: FilterTabOption<AlertFilter>[] = useMemo(
    () => [
      { id: 'all', label: 'All', count: pagination.total },
      { id: 'unread', label: 'Unread', count: unreadCount },
      { id: 'deployments', label: 'Deployments' },
      { id: 'monitoring', label: 'Monitoring' },
    ],
    [pagination.total, unreadCount]
  );

  const handleMarkRead = useCallback(
    async (alert: AlertItem) => {
      try {
        await contextMarkAsRead(alert.id);
        setAlerts((current) =>
          current.map((item) => (item.id === alert.id ? { ...item, read: true } : item))
        );
        if (selectedFilter === 'unread') {
          setAlerts((current) => current.filter((item) => item.id !== alert.id));
          setPagination((current) => ({ ...current, total: Math.max(0, current.total - 1) }));
        }
      } catch {
        // AlertsContext exposes the user-safe error in contextError.
      }
    },
    [contextMarkAsRead, selectedFilter]
  );

  const handleMarkAllRead = useCallback(async () => {
    try {
      await contextMarkAllAsRead();
      setAlerts((current) => current.map((alert) => ({ ...alert, read: true })));
      if (selectedFilter === 'unread') {
        setAlerts([]);
        setPagination((current) => ({ ...current, total: 0, totalPages: 0, page: 1 }));
      }
    } catch {
      // AlertsContext exposes the user-safe error in contextError.
    }
  }, [contextMarkAllAsRead, selectedFilter]);

  const handleAlertPress = (alert: AlertItem) => {
    if (!alert.read) {
      void handleMarkRead(alert);
    }

    if (alert.deploymentId) {
      router.push({ pathname: '/deployment/[id]', params: { id: alert.deploymentId } });
    } else if (alert.monitorId) {
      router.push({ pathname: '/monitoring/[id]', params: { id: alert.monitorId } });
    } else if (alert.projectId) {
      router.push({ pathname: '/project/[id]', params: { id: alert.projectId } });
    }
  };

  const displayedError = error ?? contextError;
  const hasMore = pagination.page < pagination.totalPages;

  const rightHeaderAction =
    unreadCount > 0 ? (
      <Pressable
        onPress={() => void handleMarkAllRead()}
        hitSlop={8}
        disabled={isMutating}
        style={({ pressed }) => [styles.markAllBtn, pressed && styles.markAllBtnPressed]}
      >
        <Feather name="check-square" size={13} color={colors.blue400} />
        <Text style={styles.markAllText}>{isMutating ? 'Saving…' : 'Mark all read'}</Text>
      </Pressable>
    ) : null;

  return (
    <ScreenContainer refreshing={refreshing} onRefresh={onRefresh}>
      <AppHeader
        title="Alerts"
        subtitle="In-app deployment and monitoring events."
        rightAction={rightHeaderAction}
      />

      <View style={styles.filterSection}>
        <FilterTabs
          options={filterOptions}
          selectedId={selectedFilter}
          onSelect={setSelectedFilter}
        />
      </View>

      {isLoading ? <LoadingState message="Loading alerts…" /> : null}

      {displayedError ? (
        <ErrorState
          title="Unable to load alerts"
          message={displayedError}
          onRetry={() => void loadAlerts()}
        />
      ) : null}

      {!isLoading && !displayedError ? (
        <View style={styles.listSection}>
          {alerts.length > 0 ? (
            alerts.map((alert) => (
              <AlertCard
                key={alert.id}
                alert={alert}
                onPress={() => handleAlertPress(alert)}
                onMarkAsRead={() => void handleMarkRead(alert)}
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
                  ? 'There are no unread in-app alerts.'
                  : 'No alerts match the selected category filter.'
              }
              actionTitle={selectedFilter !== 'all' ? 'View All Alerts' : undefined}
              onActionPress={selectedFilter !== 'all' ? () => setSelectedFilter('all') : undefined}
            />
          )}

          {hasMore ? (
            <Pressable
              onPress={() => void loadMore()}
              disabled={isLoadingMore}
              style={({ pressed }) => [styles.loadMoreBtn, pressed && styles.loadMoreBtnPressed]}
            >
              <Text style={styles.loadMoreText}>
                {isLoadingMore
                  ? 'Loading more…'
                  : `Load more (${alerts.length}/${pagination.total})`}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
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
    loadMoreBtn: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: Spacing.sm + 2,
      borderRadius: BorderRadius.md,
      borderWidth: 1,
      borderColor: colors.gray700,
      backgroundColor: 'rgba(55, 65, 81, 0.25)',
    },
    loadMoreBtnPressed: {
      backgroundColor: 'rgba(55, 65, 81, 0.45)',
    },
    loadMoreText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.gray300,
    },
  });
