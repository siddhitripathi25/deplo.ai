/**
 * apps/mobile/app/(tabs)/projects.tsx
 *
 * Projects Directory Screen. Project data is loaded from the authenticated
 * backend API with server-side search, status filtering, and pagination.
 */

import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Button,
  EmptyState,
  ErrorState,
  FilterTabs,
  FilterTabOption,
  LoadingState,
  ProjectCard,
  ScreenContainer,
  SearchBar,
} from '../../components';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { projectErrorMessage, projectService } from '../../services/projectService';
import type {
  ApiDeploymentStatus,
  PaginationMeta,
  ProjectStatusCounts,
} from '../../types/resources';
import { Project } from '../../types/project';

type ProjectFilter = 'all' | 'ready' | 'failed' | 'building';

const EMPTY_PAGINATION: PaginationMeta = { page: 1, limit: 10, total: 0, totalPages: 0 };
const EMPTY_COUNTS: ProjectStatusCounts = { ready: 0, failed: 0, building: 0 };

export default function ProjectsScreen() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { requestWithAuth } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<ProjectFilter>('all');
  const [projects, setProjects] = useState<Project[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>(EMPTY_PAGINATION);
  const [statusCounts, setStatusCounts] = useState<ProjectStatusCounts>(EMPTY_COUNTS);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProjects = useCallback(
    async (page: number, append: boolean) => {
      if (append) {
        setIsLoadingMore(true);
      } else if (page === 1) {
        setIsLoading(true);
      }

      setError(null);
      try {
        const result = await requestWithAuth((accessToken) =>
          projectService.list(accessToken, {
            page,
            limit: 10,
            search: searchQuery.trim() || undefined,
            status: selectedFilter === 'all' ? undefined : (selectedFilter as ApiDeploymentStatus),
            sortOrder: 'desc',
          })
        );
        setProjects((current) => (append ? [...current, ...result.projects] : result.projects));
        setPagination(result.pagination);
        setStatusCounts(result.statusCounts);
      } catch (loadError) {
        setError(projectErrorMessage(loadError));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [requestWithAuth, searchQuery, selectedFilter]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadProjects(1, false);
    }, 250);
    return () => clearTimeout(timer);
  }, [loadProjects]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    void loadProjects(1, false);
  }, [loadProjects]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedFilter('all');
  };

  const handleProjectPress = (project: Project) => {
    router.push({
      pathname: '/project/[id]',
      params: { id: project.id },
    });
  };

  const filterOptions: FilterTabOption<ProjectFilter>[] = [
    { id: 'all', label: 'All', count: pagination.total },
    { id: 'ready', label: 'Healthy', count: statusCounts.ready },
    { id: 'failed', label: 'Failed', count: statusCounts.failed },
    { id: 'building', label: 'Building', count: statusCounts.building },
  ];

  return (
    <ScreenContainer refreshing={isRefreshing} onRefresh={handleRefresh}>
      <AppHeader title="Projects" subtitle="Manage all your deployments in one place." />

      <View style={styles.metricsRow}>
        <View style={styles.metricCard}>
          <Text style={styles.metricValue}>{pagination.total}</Text>
          <Text style={styles.metricLabel}>Total</Text>
        </View>
        <View style={[styles.metricCard, styles.metricCardHealthy]}>
          <Text style={[styles.metricValue, styles.healthyText]}>{statusCounts.ready}</Text>
          <Text style={styles.metricLabel}>Healthy</Text>
        </View>
        <View style={[styles.metricCard, styles.metricCardFailed]}>
          <Text style={[styles.metricValue, styles.failedText]}>{statusCounts.failed}</Text>
          <Text style={styles.metricLabel}>Failed</Text>
        </View>
      </View>

      <View style={styles.actionHeaderRow}>
        <Button
          title="Import from GitHub"
          icon={<Feather name="github" size={15} color="#fff" />}
          variant="primary"
          size="sm"
          onPress={() => router.push('/projects/import')}
          style={styles.importButton}
        />
      </View>

      <View style={styles.searchSection}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search projects by name..."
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

      <View style={styles.listSection}>
        {isLoading ? (
          <LoadingState message="Loading your projects…" />
        ) : error ? (
          <ErrorState
            title="Unable to load projects"
            message={error}
            onRetry={() => void loadProjects(1, false)}
          />
        ) : projects.length > 0 ? (
          <>
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onPress={() => handleProjectPress(project)}
              />
            ))}
            {pagination.page < pagination.totalPages ? (
              <Button
                title={isLoadingMore ? 'Loading…' : 'Load more'}
                variant="outline"
                size="md"
                loading={isLoadingMore}
                onPress={() => void loadProjects(pagination.page + 1, true)}
                style={styles.loadMoreButton}
              />
            ) : null}
          </>
        ) : (
          <EmptyState
            icon={searchQuery.trim() ? 'search' : 'github'}
            title={searchQuery.trim() ? 'No projects found' : 'No projects yet'}
            description={
              searchQuery.trim()
                ? `No projects matched "${searchQuery.trim()}". Try another search or filter.`
                : 'Import a repository from GitHub to begin monitoring deployments.'
            }
            actionTitle={searchQuery.trim() ? 'Reset Filters' : 'Import from GitHub'}
            onActionPress={
              searchQuery.trim() ? handleResetFilters : () => router.push('/projects/import')
            }
          />
        )}
      </View>
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    metricsRow: {
      flexDirection: 'row',
      gap: Spacing.sm,
      marginBottom: Spacing.md,
    },
    metricCard: {
      flex: 1,
      backgroundColor: colors.gray900,
      borderRadius: BorderRadius.md,
      paddingVertical: Spacing.sm + 2,
      paddingHorizontal: Spacing.sm,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.gray800,
    },
    metricCardHealthy: {
      borderColor: 'rgba(16, 185, 129, 0.25)',
      backgroundColor: 'rgba(16, 185, 129, 0.05)',
    },
    metricCardFailed: {
      borderColor: 'rgba(239, 68, 68, 0.25)',
      backgroundColor: 'rgba(239, 68, 68, 0.05)',
    },
    metricValue: {
      fontSize: Typography.fontSizes.xl,
      fontWeight: '700',
      color: colors.text,
      letterSpacing: -0.5,
    },
    healthyText: {
      color: colors.emerald400,
    },
    failedText: {
      color: colors.red400,
    },
    actionHeaderRow: {
      marginBottom: Spacing.md,
      alignItems: 'flex-start',
    },
    importButton: {
      paddingHorizontal: Spacing.md,
    },
    metricLabel: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      fontWeight: '500',
      marginTop: 2,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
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
    loadMoreButton: {
      marginTop: Spacing.sm,
    },
  });
