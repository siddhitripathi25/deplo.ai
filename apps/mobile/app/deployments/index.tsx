/**
 * apps/mobile/app/deployments/index.tsx
 *
 * Dedicated Deployment History Screen.
 * Displays a comprehensive list of all deployments with status filtering,
 * chronological sorting (newest/oldest), search, and optional project filtering.
 */
import { useAppTheme } from '../../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  DeploymentCard,
  EmptyState,
  FilterTabs,
  FilterTabOption,
  ScreenContainer,
  SearchBar,
} from '../../components';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../../constants/theme';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { mockDeployments } from '../../data/mockDeployments';
import { mockProjects } from '../../data/mockProjects';
import { Deployment } from '../../types/deployment';

type HistoryFilter = 'all' | 'ready' | 'failed' | 'building';
type SortOrder = 'newest' | 'oldest';

export default function DeploymentHistoryScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const router = useRouter();
  const { projectId } = useLocalSearchParams<{ projectId?: string }>();

  const [selectedFilter, setSelectedFilter] = useState<HistoryFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProjectId, setActiveProjectId] = useState<string | undefined>(projectId);

  // Active project if filtered
  const activeProject = useMemo(() => {
    if (!activeProjectId) return undefined;
    return mockProjects.find((p) => p.id === activeProjectId);
  }, [activeProjectId]);

  // Base list of deployments (project scoped or global)
  const baseDeployments = useMemo(() => {
    if (activeProjectId) {
      return mockDeployments.filter((d) => d.projectId === activeProjectId);
    }
    return mockDeployments;
  }, [activeProjectId]);

  // Summary counts for filter tabs
  const totalCount = baseDeployments.length;
  const readyCount = useMemo(
    () => baseDeployments.filter((d) => d.status === 'ready').length,
    [baseDeployments]
  );
  const failedCount = useMemo(
    () => baseDeployments.filter((d) => d.status === 'failed').length,
    [baseDeployments]
  );
  const buildingCount = useMemo(
    () => baseDeployments.filter((d) => d.status === 'building').length,
    [baseDeployments]
  );

  const filterOptions: FilterTabOption<HistoryFilter>[] = useMemo(
    () => [
      { id: 'all', label: 'All', count: totalCount },
      { id: 'ready', label: 'Successful', count: readyCount },
      { id: 'failed', label: 'Failed', count: failedCount },
      { id: 'building', label: 'Building', count: buildingCount },
    ],
    [totalCount, readyCount, failedCount, buildingCount]
  );

  // Filtered & sorted deployment list
  const displayDeployments = useMemo(() => {
    let list = baseDeployments.filter((deployment: Deployment) => {
      // Status filter
      if (selectedFilter !== 'all' && deployment.status !== selectedFilter) {
        return false;
      }

      // Search query filter
      if (searchQuery.trim().length > 0) {
        const query = searchQuery.toLowerCase().trim();
        const matchesProject = deployment.projectName.toLowerCase().includes(query);
        const matchesCommit = deployment.commitMessage.toLowerCase().includes(query);
        const matchesSha = deployment.commitSha.toLowerCase().includes(query);
        const matchesAuthor = deployment.author.toLowerCase().includes(query);
        const matchesBranch = deployment.branch.toLowerCase().includes(query);

        return matchesProject || matchesCommit || matchesSha || matchesAuthor || matchesBranch;
      }

      return true;
    });

    // Sort order
    list = [...list].sort((a, b) => {
      const timeA = new Date(a.createdAt).getTime();
      const timeB = new Date(b.createdAt).getTime();
      return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
    });

    return list;
  }, [baseDeployments, selectedFilter, searchQuery, sortOrder]);

  const handleResetFilters = () => {
    setSelectedFilter('all');
    setSearchQuery('');
  };

  const toggleSortOrder = () => {
    setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'));
  };

  return (
    <ScreenContainer>
      <AppHeader
        title="Deployment History"
        subtitle={
          activeProject
            ? `Showing deployments for ${activeProject.name}`
            : 'Global deployment activity across all projects'
        }
        showBack
      />

      {/* Project Scope Pill (if scoped) */}
      {activeProject && (
        <View style={styles.projectPillContainer}>
          <View style={styles.projectPill}>
            <Feather name="folder" size={13} color={colors.blue400} />
            <Text style={styles.projectPillText}>{activeProject.name}</Text>
            <Pressable
              hitSlop={8}
              onPress={() => setActiveProjectId(undefined)}
              style={styles.pillClearButton}
            >
              <Feather name="x" size={13} color={colors.gray400} />
            </Pressable>
          </View>
        </View>
      )}

      {/* Search Bar */}
      <View style={styles.searchSection}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by commit, project, or author..."
          onClear={() => setSearchQuery('')}
        />
      </View>

      {/* Filter Tabs & Sort Toggle Controls */}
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

      {/* Deployment Card List */}
      <View style={styles.listSection}>
        {displayDeployments.length > 0 ? (
          displayDeployments.map((deployment) => (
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
          ))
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

const createStyles = (colors: ThemePalette) => StyleSheet.create({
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
});
