/**
 * apps/mobile/app/deployments/index.tsx
 *
 * Dedicated Deployment History Screen backed by the authenticated deployment
 * API. Search, status filtering, sorting, project scoping, and pagination all
 * run server-side; no mock deployment data is used.
 */
import { useAppTheme } from '../../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Button,
  DeploymentCard,
  EmptyState,
  ErrorState,
  FilterTabs,
  FilterTabOption,
  LoadingState,
  ScreenContainer,
  SearchBar,
} from '../../components';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { deploymentErrorMessage, deploymentService } from '../../services/deploymentService';
import { projectService } from '../../services/projectService';
import type { Deployment } from '../../types/deployment';
import type {
  ApiDeploymentStatus,
  DeploymentStatusCounts,
  PaginationMeta,
} from '../../types/resources';

type HistoryFilter = 'all' | 'ready' | 'failed' | 'building';
type SortOrder = 'newest' | 'oldest';

const EMPTY_COUNTS: DeploymentStatusCounts = {
  ready: 0,
  building: 0,
  failed: 0,
  queued: 0,
  cancelled: 0,
};

const EMPTY_PAGINATION: PaginationMeta = { page: 1, limit: 10, total: 0, totalPages: 0 };

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

export default function DeploymentHistoryScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const router = useRouter();
  const { requestWithAuth } = useAuth();
  const { projectId } = useLocalSearchParams<{ projectId?: string | string[] }>();

  const [selectedFilter, setSelectedFilter] = useState<HistoryFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProjectId, setActiveProjectId] = useState<string | undefined>(firstParam(projectId));
  const [activeProjectName, setActiveProjectName] = useState<string | undefined>(undefined);

  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>(EMPTY_PAGINATION);
  const [statusCounts, setStatusCounts] = useState<DeploymentStatusCounts>(EMPTY_COUNTS);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDeployments = useCallback(
    async (page: number, append: boolean) => {
      if (append) {
        setIsLoadingMore(true);
      } else if (page === 1) {
        setIsLoading(true);
      }
      setError(null);

      try {
        const result = await requestWithAuth(async (accessToken) => {
          const params = {
            page,
            limit: 10,
            search: searchQuery.trim() || undefined,
            status: selectedFilter === 'all' ? undefined : (selectedFilter as ApiDeploymentStatus),
            sortBy: 'createdAt' as const,
            sortOrder: sortOrder === 'newest' ? ('desc' as const) : ('asc' as const),
          };
          const [deploymentResult, projectResult] = await Promise.all([
            activeProjectId
              ? deploymentService.listForProject(accessToken, activeProjectId, params)
              : deploymentService.list(accessToken, params),
            activeProjectId ? projectService.getDetails(accessToken, activeProjectId) : null,
          ]);
          return { deploymentResult, projectResult };
        });

        setDeployments((current) =>
          append
            ? [...current, ...result.deploymentResult.deployments]
            : result.deploymentResult.deployments
        );
        setPagination(result.deploymentResult.pagination);
        setStatusCounts(result.deploymentResult.statusCounts);
        setActiveProjectName(result.projectResult?.project.name);
      } catch (loadError) {
        setError(deploymentErrorMessage(loadError));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [requestWithAuth, searchQuery, selectedFilter, sortOrder, activeProjectId]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadDeployments(1, false);
    }, 250);
    return () => clearTimeout(timer);
  }, [loadDeployments]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    void loadDeployments(1, false);
  }, [loadDeployments]);

  const handleResetFilters = () => {
    setSelectedFilter('all');
    setSearchQuery('');
  };

  const toggleSortOrder = () => {
    setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'));
  };

  const allCount = Object.values(statusCounts).reduce((sum, count) => sum + count, 0);
  const filterOptions: FilterTabOption<HistoryFilter>[] = [
    { id: 'all', label: 'All', count: allCount },
    { id: 'ready', label: 'Successful', count: statusCounts.ready },
    { id: 'failed', label: 'Failed', count: statusCounts.failed },
    { id: 'building', label: 'Building', count: statusCounts.building },
  ];

  return (
    <ScreenContainer refreshing={isRefreshing} onRefresh={handleRefresh}>
      <AppHeader
        title="Deployment History"
        subtitle={
          activeProjectId
            ? `Showing deployments for ${activeProjectName ?? activeProjectId}`
            : 'Global deployment activity across all projects'
        }
        showBack
      />

      {activeProjectId ? (
        <View style={styles.projectPillContainer}>
          <View style={styles.projectPill}>
            <Feather name="folder" size={13} color={colors.blue400} />
            <Text style={styles.projectPillText}>{activeProjectName ?? activeProjectId}</Text>
            <Pressable
              hitSlop={8}
              onPress={() => setActiveProjectId(undefined)}
              style={styles.pillClearButton}
            >
              <Feather name="x" size={13} color={colors.gray400} />
            </Pressable>
          </View>
        </View>
      ) : null}

      <View style={styles.searchSection}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by commit, project, branch, or SHA..."
          onClear={() => setSearchQuery('')}
        />
      </View>

      <View style={styles.controlsRow}>
        <View style={styles.filterTabsWrapper}>
          <FilterTabs
            options={filterOptions}
            selectedId={selectedFilter}
            onSelect={setSelectedFilter}
          />
        </View>

        <Pressable
          style={({ pressed }) => [styles.sortButton, pressed && styles.sortButtonPressed]}
          onPress={toggleSortOrder}
        >
          <Feather
            name={sortOrder === 'newest' ? 'arrow-down' : 'arrow-up'}
            size={13}
            color={colors.gray300}
          />
          <Text style={styles.sortButtonText}>{sortOrder === 'newest' ? 'Newest' : 'Oldest'}</Text>
        </Pressable>
      </View>

      <View style={styles.listSection}>
        {isLoading ? (
          <LoadingState message="Loading deployment history…" />
        ) : error ? (
          <ErrorState
            title="Unable to load deployments"
            message={error}
            onRetry={() => void loadDeployments(1, false)}
          />
        ) : deployments.length > 0 ? (
          <>
            {deployments.map((deployment) => (
              <DeploymentCard
                key={deployment.id}
                deployment={deployment}
                onPress={() =>
                  router.push({
                    pathname: '/deployment/[id]',
                    params: { id: deployment.id },
                  })
                }
              />
            ))}
            {pagination.page < pagination.totalPages ? (
              <Button
                title={isLoadingMore ? 'Loading…' : 'Load more'}
                variant="outline"
                size="md"
                loading={isLoadingMore}
                onPress={() => void loadDeployments(pagination.page + 1, true)}
                style={styles.loadMoreButton}
              />
            ) : null}
          </>
        ) : (
          <EmptyState
            icon="clock"
            title="No deployments found"
            description={
              searchQuery.trim()
                ? `No deployments matched "${searchQuery.trim()}". Try modifying your search or filter.`
                : 'No deployments match the selected criteria.'
            }
            actionTitle="Reset Filters"
            onActionPress={handleResetFilters}
          />
        )}
      </View>
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    projectPillContainer: {
      flexDirection: 'row',
      marginBottom: Spacing.sm,
    },
    projectPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: 'rgba(59, 130, 246, 0.12)',
      paddingVertical: 5,
      paddingHorizontal: 10,
      borderRadius: BorderRadius.full,
      borderWidth: 1,
      borderColor: 'rgba(59, 130, 246, 0.3)',
    },
    projectPillText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.blue400,
      fontWeight: '600',
    },
    pillClearButton: {
      padding: 2,
      marginLeft: 2,
    },
    searchSection: {
      marginBottom: Spacing.sm,
    },
    controlsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: Spacing.md,
      gap: Spacing.sm,
    },
    filterTabsWrapper: {
      flex: 1,
    },
    sortButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.gray900,
      paddingHorizontal: Spacing.sm + 2,
      paddingVertical: Spacing.xs + 2,
      borderRadius: BorderRadius.full,
      borderWidth: 1,
      borderColor: colors.gray800,
    },
    sortButtonPressed: {
      backgroundColor: colors.gray800,
    },
    sortButtonText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray300,
      fontWeight: '600',
    },
    listSection: {
      paddingBottom: Spacing.xxl,
    },
    loadMoreButton: {
      marginTop: Spacing.sm,
    },
  });
