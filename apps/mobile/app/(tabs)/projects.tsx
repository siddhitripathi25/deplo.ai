/**
 * apps/mobile/app/(tabs)/projects.tsx
 *
 * Projects Directory Screen.
 * Displays all developer projects with search, filter tabs,
 * quick summary metrics, and links to Project Detail.
 */

import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  EmptyState,
  FilterTabs,
  FilterTabOption,
  ProjectCard,
  ScreenContainer,
  SearchBar,
} from '../../components';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../../constants/theme';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { mockProjects } from '../../data/mockProjects';
import { Project } from '../../types/project';

type ProjectFilter = 'all' | 'ready' | 'failed' | 'building';

export default function ProjectsScreen() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<ProjectFilter>('all');

  // Summary counts
  const totalCount = mockProjects.length;
  const readyCount = useMemo(() => mockProjects.filter((p) => p.status === 'ready').length, []);
  const failedCount = useMemo(() => mockProjects.filter((p) => p.status === 'failed').length, []);
  const buildingCount = useMemo(
    () => mockProjects.filter((p) => p.status === 'building').length,
    []
  );

  const filterOptions: FilterTabOption<ProjectFilter>[] = useMemo(
    () => [
      { id: 'all', label: 'All', count: totalCount },
      { id: 'ready', label: 'Healthy', count: readyCount },
      { id: 'failed', label: 'Failed', count: failedCount },
      { id: 'building', label: 'Building', count: buildingCount },
    ],
    [totalCount, readyCount, failedCount, buildingCount]
  );

  // Filtered & searched project list
  const filteredProjects = useMemo(() => {
    return mockProjects.filter((project: Project) => {
      // Status filter
      if (selectedFilter !== 'all' && project.status !== selectedFilter) {
        return false;
      }

      // Search query filter
      if (searchQuery.trim().length > 0) {
        const query = searchQuery.toLowerCase().trim();
        const matchesName = project.name.toLowerCase().includes(query);
        const matchesRepo = project.repository.toLowerCase().includes(query);
        const matchesFramework = project.framework.toLowerCase().includes(query);
        const matchesDomain = project.productionDomain.toLowerCase().includes(query);

        return matchesName || matchesRepo || matchesFramework || matchesDomain;
      }

      return true;
    });
  }, [searchQuery, selectedFilter]);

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

  return (
    <ScreenContainer>
      <AppHeader title="Projects" subtitle="Manage all your deployments in one place." />

      {/* Quick Summary Metric Cards */}
      <View style={styles.metricsRow}>
        <View style={styles.metricCard}>
          <Text style={styles.metricValue}>{totalCount}</Text>
          <Text style={styles.metricLabel}>Total</Text>
        </View>

        <View style={[styles.metricCard, styles.metricCardHealthy]}>
          <Text style={[styles.metricValue, styles.healthyText]}>{readyCount}</Text>
          <Text style={styles.metricLabel}>Healthy</Text>
        </View>

        <View style={[styles.metricCard, styles.metricCardFailed]}>
          <Text style={[styles.metricValue, styles.failedText]}>{failedCount}</Text>
          <Text style={styles.metricLabel}>Failed</Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchSection}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by project, repo, or framework..."
          onClear={() => setSearchQuery('')}
        />
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterSection}>
        <FilterTabs
          options={filterOptions}
          selectedId={selectedFilter}
          onSelect={setSelectedFilter}
        />
      </View>

      {/* Project Cards List */}
      <View style={styles.listSection}>
        {filteredProjects.length > 0 ? (
          filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onPress={() => handleProjectPress(project)}
            />
          ))
        ) : (
          <EmptyState
            icon="search"
            title="No projects found"
            description={
              searchQuery.trim()
                ? `No projects matched "${searchQuery.trim()}". Try adjusting your search term or filter.`
                : 'No projects match the selected status filter.'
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
    color: colors.white,
    letterSpacing: -0.5,
  },
  healthyText: {
    color: colors.emerald400,
  },
  failedText: {
    color: colors.red400,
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
});
