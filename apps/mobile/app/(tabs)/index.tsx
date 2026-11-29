/**
 * apps/mobile/app/(tabs)/index.tsx
 *
 * Home Dashboard Screen for deplo.ai Mobile.
 *
 * Answers at a glance:
 * "Are my deployments healthy, and is my website online?"
 *
 * Sections:
 * 1. Dashboard Header (Wordmark, Time-aware greeting, Notifications & Profile shortcuts)
 * 2. Overview Metrics Grid (4 cards: Total Projects, Successful, Failed, Online)
 * 3. Overall System Health Banner
 * 4. Quick Actions (Projects, Monitoring, Alerts)
 * 5. Recent Deployments (Clickable cards navigating to /deployment/[id])
 * 6. Projects Overview (Compact summary with "View all" -> Projects tab)
 */
import { useAppTheme } from '../../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  CardContainer,
  ScreenContainer,
  SectionHeader,
  StatusBadge,
  StatusIndicator,
} from '../../components';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../../constants/theme';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import {
  mockDashboardMetrics,
  mockDeployments,
  mockMonitoringSummary,
  mockProjects,
  mockSystemHealth,
} from '../../data';
import { timeAgo } from '../../utils';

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
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 800);
  }, []);

  const recentDeployments = mockDeployments.slice(0, 4);
  const featuredProjects = mockProjects.slice(0, 3);
  const completedDeployments =
    mockDashboardMetrics.successfulDeployments + mockDashboardMetrics.failedDeployments;
  const successRate = completedDeployments
    ? Math.round((mockDashboardMetrics.successfulDeployments / completedDeployments) * 100)
    : 0;

  return (
    <ScreenContainer refreshing={refreshing} onRefresh={onRefresh}>
      {/* 1. Dashboard Header */}
      <AppHeader showBrand />

      <View style={styles.greetingContainer}>
        <Text style={styles.greetingText}>{getGreeting()}</Text>
        <Text style={styles.greetingSubtitle}>
          Here&apos;s what&apos;s happening with your deployments.
        </Text>
      </View>

      {/* 2. Deployment Overview Cards (2x2 Responsive Grid) */}
      <View style={styles.metricsGrid}>
        {/* Total Projects */}
        <View style={styles.metricCardWrapper}>
          <CardContainer style={styles.metricCard}>
            <View style={styles.metricTopRow}>
              <View style={[styles.metricIconBox, { backgroundColor: 'rgba(59, 130, 246, 0.12)' }]}>
                <Feather name="folder" size={16} color={colors.blue400} />
              </View>
              <Text style={styles.metricTrend}>Active</Text>
            </View>
            <Text style={styles.metricValue}>{mockDashboardMetrics.totalProjects}</Text>
            <Text style={styles.metricLabel}>Total Projects</Text>
          </CardContainer>
        </View>

        {/* Successful Deployments */}
        <View style={styles.metricCardWrapper}>
          <CardContainer style={styles.metricCard}>
            <View style={styles.metricTopRow}>
              <View style={[styles.metricIconBox, { backgroundColor: 'rgba(16, 185, 129, 0.12)' }]}>
                <Feather name="check-circle" size={16} color={colors.emerald400} />
              </View>
              <Text style={[styles.metricTrend, { color: colors.emerald400 }]}>
                {successRate}%
              </Text>
            </View>
            <Text style={styles.metricValue}>{mockDashboardMetrics.successfulDeployments}</Text>
            <Text style={styles.metricLabel}>Successful</Text>
          </CardContainer>
        </View>

        {/* Failed Deployments */}
        <View style={styles.metricCardWrapper}>
          <CardContainer style={styles.metricCard}>
            <View style={styles.metricTopRow}>
              <View style={[styles.metricIconBox, { backgroundColor: 'rgba(239, 68, 68, 0.12)' }]}>
                <Feather name="alert-circle" size={16} color={colors.red400} />
              </View>
              <Text style={[styles.metricTrend, { color: colors.red400 }]}>Recent</Text>
            </View>
            <Text style={styles.metricValue}>{mockDashboardMetrics.failedDeployments}</Text>
            <Text style={styles.metricLabel}>Failed Builds</Text>
          </CardContainer>
        </View>

        {/* Websites Online */}
        <View style={styles.metricCardWrapper}>
          <CardContainer style={styles.metricCard}>
            <View style={styles.metricTopRow}>
              <View style={[styles.metricIconBox, { backgroundColor: 'rgba(139, 92, 246, 0.12)' }]}>
                <Feather name="globe" size={16} color={colors.violet500} />
              </View>
              <Text style={[styles.metricTrend, { color: colors.violet500 }]}>Live</Text>
            </View>
            <Text style={styles.metricValue}>{mockDashboardMetrics.websitesOnline}</Text>
            <Text style={styles.metricLabel}>Sites Online</Text>
          </CardContainer>
        </View>
      </View>

      {/* 3. Overall System Health */}
      <CardContainer variant="accent" style={styles.healthCard}>
        <View style={styles.healthHeaderRow}>
          <View style={styles.healthStatusGroup}>
            <StatusIndicator
              status={mockSystemHealth.status === 'operational' ? 'connected' : 'error'}
              size={10}
            />
            <Text style={styles.healthStatusTitle}>{mockSystemHealth.statusText}</Text>
          </View>
          <Badge label={`UPTIME ${mockMonitoringSummary.overallUptime.toFixed(2)}%`} variant="success" />
        </View>

        <View style={styles.healthDivider} />

        <View style={styles.healthStatsRow}>
          <View style={styles.healthStatItem}>
            <View style={[styles.healthDot, { backgroundColor: colors.emerald500 }]} />
            <Text style={styles.healthStatText}>
              <Text style={styles.healthStatBold}>{mockSystemHealth.websitesOnline}</Text> Online
            </Text>
          </View>
          <View style={styles.healthStatItem}>
            <View style={[styles.healthDot, { backgroundColor: colors.gray600 }]} />
            <Text style={styles.healthStatText}>
              <Text style={styles.healthStatBold}>{mockSystemHealth.websitesDown}</Text> Down
            </Text>
          </View>
          <View style={styles.healthStatItem}>
            <Feather name="shield" size={12} color={colors.blue400} />
            <Text style={styles.healthStatText}>Edge Protected</Text>
          </View>
        </View>
      </CardContainer>

      {/* 4. Quick Actions */}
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
      {recentDeployments.map((deployment) => (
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
      ))}

      {/* 6. Projects Overview */}
      <SectionHeader
        title="Projects Overview"
        actionText="View all"
        onActionPress={() => router.push('/(tabs)/projects')}
      />
      {featuredProjects.map((project) => (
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
      ))}
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) => StyleSheet.create({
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
