/**
 * apps/mobile/app/(tabs)/index.tsx
 *
 * Home Dashboard Screen for deplo.ai Mobile.
 *
 * All project and deployment data comes from the authenticated API. Monitoring
 * metrics are intentionally not shown here because monitoring endpoints are
 * outside the current phase; the health banner is derived from deployment
 * status counts returned by the deployments API.
 */
import { useAppTheme } from '../../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  CardContainer,
  EmptyState,
  ErrorState,
  LoadingState,
  ScreenContainer,
  SectionHeader,
  StatusBadge,
  StatusIndicator,
} from '../../components';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../../constants/theme';
import { useAlerts } from '../../context/AlertsContext';
import { useAuth } from '../../context/AuthContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { deploymentErrorMessage, deploymentService } from '../../services/deploymentService';
import { projectErrorMessage, projectService } from '../../services/projectService';
import type { DeploymentStatusCounts, PaginationMeta } from '../../types/resources';
import type { Deployment } from '../../types/deployment';
import type { Project } from '../../types/project';
import { timeAgo } from '../../utils';

const EMPTY_DEPLOYMENT_COUNTS: DeploymentStatusCounts = {
  ready: 0,
  building: 0,
  failed: 0,
  queued: 0,
  cancelled: 0,
};

const EMPTY_PAGINATION: PaginationMeta = { page: 1, limit: 10, total: 0, totalPages: 0 };

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeDashboardScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const router = useRouter();
  const { requestWithAuth } = useAuth();
  const { unreadCount, refreshUnreadCount } = useAlerts();

  const [projects, setProjects] = useState<Project[]>([]);
  const [recentDeployments, setRecentDeployments] = useState<Deployment[]>([]);
  const [deploymentCounts, setDeploymentCounts] =
    useState<DeploymentStatusCounts>(EMPTY_DEPLOYMENT_COUNTS);
  const [projectTotal, setProjectTotal] = useState(0);
  const [pagination, setPagination] = useState<PaginationMeta>(EMPTY_PAGINATION);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await requestWithAuth(async (accessToken) => {
        const [projectResult, deploymentResult] = await Promise.all([
          projectService.list(accessToken, { page: 1, limit: 3, sortOrder: 'desc' }),
          deploymentService.list(accessToken, {
            page: 1,
            limit: 4,
            sortBy: 'createdAt',
            sortOrder: 'desc',
          }),
        ]);
        return { projectResult, deploymentResult };
      });

      setProjects(result.projectResult.projects);
      setProjectTotal(result.projectResult.pagination.total);
      setRecentDeployments(result.deploymentResult.deployments);
      setDeploymentCounts(result.deploymentResult.statusCounts);
      setPagination(result.deploymentResult.pagination);
    } catch (loadError) {
      const message = projectErrorMessage(loadError) || deploymentErrorMessage(loadError);
      setError(message);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [requestWithAuth]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void Promise.all([loadDashboard(), refreshUnreadCount()]).finally(() => setRefreshing(false));
  }, [loadDashboard, refreshUnreadCount]);

  const completedDeployments = deploymentCounts.ready + deploymentCounts.failed;
  const successRate = completedDeployments
    ? Math.round((deploymentCounts.ready / completedDeployments) * 100)
    : 0;
  const activeBuilds = deploymentCounts.building + deploymentCounts.queued;
  const isHealthy = deploymentCounts.failed === 0 && deploymentCounts.building === 0;
  const healthStatusTitle = isHealthy
    ? 'Deployment activity is healthy'
    : 'Some deployments need attention';

  if (isLoading) {
    return (
      <ScreenContainer>
        <AppHeader showBrand />
        <LoadingState message="Loading your dashboard…" />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer refreshing={refreshing} onRefresh={onRefresh}>
      <AppHeader showBrand />

      <View style={styles.greetingContainer}>
        <Text style={styles.greetingText}>{getGreeting()}</Text>
        <Text style={styles.greetingSubtitle}>
          Here&apos;s what&apos;s happening with your deployments.
        </Text>
      </View>

      {error ? (
        <ErrorState
          title="Unable to load dashboard"
          message={error}
          onRetry={() => void loadDashboard()}
        />
      ) : null}

      {/* 2. Deployment Overview Cards (2x2 Responsive Grid) */}
      <View style={styles.metricsGrid}>
        <View style={styles.metricCardWrapper}>
          <CardContainer style={styles.metricCard}>
            <View style={styles.metricTopRow}>
              <View style={[styles.metricIconBox, { backgroundColor: 'rgba(59, 130, 246, 0.12)' }]}>
                <Feather name="folder" size={16} color={colors.blue400} />
              </View>
              <Text style={styles.metricTrend}>API</Text>
            </View>
            <Text style={styles.metricValue}>{projectTotal}</Text>
            <Text style={styles.metricLabel}>Total Projects</Text>
          </CardContainer>
        </View>

        <View style={styles.metricCardWrapper}>
          <CardContainer style={styles.metricCard}>
            <View style={styles.metricTopRow}>
              <View style={[styles.metricIconBox, { backgroundColor: 'rgba(16, 185, 129, 0.12)' }]}>
                <Feather name="check-circle" size={16} color={colors.emerald400} />
              </View>
              <Text style={[styles.metricTrend, { color: colors.emerald400 }]}>{successRate}%</Text>
            </View>
            <Text style={styles.metricValue}>{deploymentCounts.ready}</Text>
            <Text style={styles.metricLabel}>Successful</Text>
          </CardContainer>
        </View>

        <View style={styles.metricCardWrapper}>
          <CardContainer style={styles.metricCard}>
            <View style={styles.metricTopRow}>
              <View style={[styles.metricIconBox, { backgroundColor: 'rgba(239, 68, 68, 0.12)' }]}>
                <Feather name="alert-circle" size={16} color={colors.red400} />
              </View>
              <Text style={[styles.metricTrend, { color: colors.red400 }]}>Recorded</Text>
            </View>
            <Text style={styles.metricValue}>{deploymentCounts.failed}</Text>
            <Text style={styles.metricLabel}>Failed Builds</Text>
          </CardContainer>
        </View>

        <View style={styles.metricCardWrapper}>
          <CardContainer style={styles.metricCard}>
            <View style={styles.metricTopRow}>
              <View style={[styles.metricIconBox, { backgroundColor: 'rgba(139, 92, 246, 0.12)' }]}>
                <Feather name="activity" size={16} color={colors.violet500} />
              </View>
              <Text style={[styles.metricTrend, { color: colors.violet500 }]}>Live</Text>
            </View>
            <Text style={styles.metricValue}>{activeBuilds}</Text>
            <Text style={styles.metricLabel}>Active Builds</Text>
          </CardContainer>
        </View>
      </View>

      {/* 3. Deployment Health */}
      <CardContainer variant="accent" style={styles.healthCard}>
        <View style={styles.healthHeaderRow}>
          <View style={styles.healthStatusGroup}>
            <StatusIndicator status={isHealthy ? 'connected' : 'error'} size={10} />
            <Text style={styles.healthStatusTitle}>{healthStatusTitle}</Text>
          </View>
          <Badge label={`READY ${successRate}%`} variant="success" />
        </View>

        <View style={styles.healthDivider} />

        <View style={styles.healthStatsRow}>
          <View style={styles.healthStatItem}>
            <View style={[styles.healthDot, { backgroundColor: colors.emerald500 }]} />
            <Text style={styles.healthStatText}>
              <Text style={styles.healthStatBold}>{deploymentCounts.ready}</Text> Ready
            </Text>
          </View>
          <View style={styles.healthStatItem}>
            <View style={[styles.healthDot, { backgroundColor: colors.red500 }]} />
            <Text style={styles.healthStatText}>
              <Text style={styles.healthStatBold}>{deploymentCounts.failed}</Text> Failed
            </Text>
          </View>
          <View style={styles.healthStatItem}>
            <Feather name="layers" size={12} color={colors.blue400} />
            <Text style={styles.healthStatText}>{pagination.total} Total builds</Text>
          </View>
        </View>
      </CardContainer>

      {/* 4. Real in-app alert count */}
      <CardContainer onPress={() => router.push('/(tabs)/alerts')} style={styles.alertSummaryCard}>
        <View style={styles.alertSummaryRow}>
          <View style={styles.alertSummaryIcon}>
            <Feather name="bell" size={16} color={colors.violet500} />
          </View>
          <View style={styles.alertSummaryCopy}>
            <Text style={styles.alertSummaryTitle}>In-app alerts</Text>
            <Text style={styles.alertSummarySubtitle}>
              {unreadCount > 0 ? 'Tap to review unread alerts' : 'No unread alerts'}
            </Text>
          </View>
          <Badge
            label={unreadCount > 0 ? `${unreadCount} unread` : 'Caught up'}
            variant={unreadCount > 0 ? 'accent' : 'success'}
          />
        </View>
      </CardContainer>

      {/* 5. Quick Actions */}
      <SectionHeader title="Quick Actions" />
      <View style={styles.quickActionsRow}>
        <Pressable
          onPress={() => router.push('/(tabs)/projects')}
          style={({ pressed }) => [styles.quickActionBtn, pressed && styles.quickActionPressed]}
        >
          <View style={[styles.quickIcon, { backgroundColor: 'rgba(59, 130, 246, 0.14)' }]}>
            <Feather name="folder" size={16} color={colors.blue400} />
          </View>
          <Text style={styles.quickActionLabel}>Projects</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/(tabs)/monitoring')}
          style={({ pressed }) => [styles.quickActionBtn, pressed && styles.quickActionPressed]}
        >
          <View style={[styles.quickIcon, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
            <Feather name="activity" size={16} color={colors.emerald400} />
          </View>
          <Text style={styles.quickActionLabel}>Monitoring</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/(tabs)/alerts')}
          style={({ pressed }) => [styles.quickActionBtn, pressed && styles.quickActionPressed]}
        >
          <View style={[styles.quickIcon, { backgroundColor: 'rgba(139, 92, 246, 0.14)' }]}>
            <Feather name="bell" size={16} color={colors.violet500} />
          </View>
          <Text style={styles.quickActionLabel}>Alerts</Text>
        </Pressable>
      </View>

      {/* 5. Recent Deployments */}
      <SectionHeader
        title="Recent Deployments"
        subtitle="Tap any build to inspect logs & telemetry"
        actionText="View all"
        onActionPress={() => router.push('/deployments')}
      />
      {recentDeployments.length > 0 ? (
        recentDeployments.map((deployment) => (
          <CardContainer
            key={deployment.id}
            onPress={() => router.push(`/deployment/${deployment.id}`)}
            style={styles.deploymentCard}
          >
            <View style={styles.deploymentTopRow}>
              <View style={styles.deploymentNameGroup}>
                <Text style={styles.deploymentProjectName}>{deployment.projectName}</Text>
                <Badge
                  label={deployment.environment}
                  variant={deployment.environment === 'production' ? 'accent' : 'neutral'}
                />
              </View>
              <StatusBadge status={deployment.status} />
            </View>

            <Text style={styles.commitMessage} numberOfLines={1}>
              {deployment.commitMessage}
            </Text>

            <View style={styles.deploymentMetaRow}>
              <View style={styles.branchGroup}>
                <Feather name="git-branch" size={12} color={colors.gray400} />
                <Text style={styles.branchText}>{deployment.branch}</Text>
                <Text style={styles.shaText}>({deployment.commitSha})</Text>
              </View>
              <Text style={styles.timeText}>{timeAgo(deployment.createdAt)}</Text>
            </View>
          </CardContainer>
        ))
      ) : (
        <EmptyState
          icon="clock"
          title="No deployments yet"
          description="Deployment records created through the API will appear here."
        />
      )}

      {/* 6. Projects Overview */}
      <SectionHeader
        title="Projects Overview"
        actionText="View all"
        onActionPress={() => router.push('/(tabs)/projects')}
      />
      {projects.length > 0 ? (
        projects.map((project) => (
          <CardContainer
            key={project.id}
            onPress={() =>
              router.push({
                pathname: '/project/[id]',
                params: { id: project.id },
              })
            }
            style={styles.projectCard}
          >
            <View style={styles.projectTopRow}>
              <View style={styles.projectTitleGroup}>
                <Text style={styles.projectName}>{project.name}</Text>
                <Text style={styles.projectFramework}>{project.framework}</Text>
              </View>
              <StatusBadge status={project.status} />
            </View>

            <View style={styles.projectBottomRow}>
              <View style={styles.domainRow}>
                <Feather name="globe" size={12} color={colors.blue400} />
                <Text style={styles.domainText}>{project.productionDomain}</Text>
              </View>
              <Text style={styles.timeText}>{project.lastDeploymentTime}</Text>
            </View>
          </CardContainer>
        ))
      ) : (
        <EmptyState
          icon="folder"
          title="No projects yet"
          description="Create a project through the API to see it here."
        />
      )}
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    greetingContainer: {
      marginBottom: Spacing.lg,
    },
    greetingText: {
      fontSize: Typography.fontSizes.xl,
      fontWeight: '800',
      color: colors.text,
      letterSpacing: -0.6,
    },
    greetingSubtitle: {
      fontSize: Typography.fontSizes.sm,
      color: colors.gray400,
      marginTop: 4,
    },
    metricsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginHorizontal: -Spacing.xs,
      marginBottom: Spacing.sm,
    },
    metricCardWrapper: {
      width: '50%',
      paddingHorizontal: Spacing.xs,
    },
    metricCard: {
      padding: Spacing.md + 2,
      marginBottom: Spacing.sm,
    },
    metricTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: Spacing.sm,
    },
    metricIconBox: {
      width: 30,
      height: 30,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    metricTrend: {
      fontSize: Typography.fontSizes.xs - 1,
      fontWeight: '600',
      color: colors.gray400,
    },
    metricValue: {
      fontSize: Typography.fontSizes.xl,
      fontWeight: '800',
      color: colors.text,
      letterSpacing: -0.5,
    },
    metricLabel: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      marginTop: 2,
      fontWeight: '500',
    },
    healthCard: {
      padding: Spacing.md + 2,
      marginTop: Spacing.xs,
    },
    healthHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    healthStatusGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    healthStatusTitle: {
      fontSize: Typography.fontSizes.sm + 1,
      fontWeight: '700',
      color: colors.text,
    },
    healthDivider: {
      height: 1,
      backgroundColor: colors.gray800,
      marginVertical: Spacing.sm + 2,
    },
    healthStatsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    healthStatItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    healthDot: {
      width: 7,
      height: 7,
      borderRadius: 3.5,
    },
    healthStatText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
    },
    healthStatBold: {
      color: colors.text,
      fontWeight: '700',
    },
    alertSummaryCard: {
      padding: Spacing.md,
      marginBottom: Spacing.sm,
    },
    alertSummaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    alertSummaryIcon: {
      width: 34,
      height: 34,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(139, 92, 246, 0.14)',
    },
    alertSummaryCopy: {
      flex: 1,
    },
    alertSummaryTitle: {
      fontSize: Typography.fontSizes.sm,
      fontWeight: '700',
      color: colors.text,
    },
    alertSummarySubtitle: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
      marginTop: 2,
    },
    quickActionsRow: {
      flexDirection: 'row',
      gap: Spacing.sm,
      marginBottom: Spacing.xs,
    },
    quickActionBtn: {
      flex: 1,
      backgroundColor: colors.gray850,
      borderWidth: 1,
      borderColor: colors.gray750,
      borderRadius: BorderRadius.md,
      paddingVertical: Spacing.md,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    quickActionPressed: {
      backgroundColor: colors.gray800,
      transform: [{ scale: 0.98 }],
    },
    quickIcon: {
      width: 32,
      height: 32,
      borderRadius: BorderRadius.full,
      alignItems: 'center',
      justifyContent: 'center',
    },
    quickActionLabel: {
      fontSize: Typography.fontSizes.xs,
      fontWeight: '600',
      color: colors.gray200,
    },
    deploymentCard: {
      padding: Spacing.md + 2,
    },
    deploymentTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    deploymentNameGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      flex: 1,
      marginRight: Spacing.sm,
    },
    deploymentProjectName: {
      fontSize: Typography.fontSizes.base,
      fontWeight: '700',
      color: colors.text,
    },
    commitMessage: {
      fontSize: Typography.fontSizes.sm,
      color: colors.gray300,
      marginBottom: Spacing.sm,
    },
    deploymentMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    branchGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    branchText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
    shaText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
    timeText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
    },
    projectCard: {
      padding: Spacing.md + 2,
    },
    projectTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: Spacing.sm,
    },
    projectTitleGroup: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: Spacing.sm,
    },
    projectName: {
      fontSize: Typography.fontSizes.base,
      fontWeight: '700',
      color: colors.text,
    },
    projectFramework: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      fontWeight: '500',
    },
    projectBottomRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    domainRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    domainText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.blue400,
    },
  });
