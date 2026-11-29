/**
 * apps/mobile/app/project/[id].tsx
 *
 * Dedicated Project Detail Screen.
 * Displays project overview, telemetry, build configuration,
 * quick actions, and recent project-specific deployments.
 */
import { useAppTheme } from '../../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Button,
  CardContainer,
  DeploymentCard,
  EmptyState,
  ErrorState,
  ScreenContainer,
  SectionHeader,
  StatusBadge,
} from '../../components';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../../constants/theme';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { mockDeployments } from '../../data/mockDeployments';
import { mockWebsites } from '../../data/mockMonitoring';
import { mockProjects } from '../../data/mockProjects';

export default function ProjectDetailScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const project = mockProjects.find((p) => p.id === id);

  if (!project) {
    return (
      <ScreenContainer>
        <AppHeader title="Project Not Found" showBack />
        <ErrorState
          title="Project Unavailable"
          message={`Could not locate project "${id ?? 'unknown'}" in your connected workspace.`}
          onRetry={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  // Get recent deployments for this project
  const projectDeployments = mockDeployments.filter((d) => d.projectId === project.id).slice(0, 5);

  const handleOpenDomain = async () => {
    const url = `https://${project.productionDomain}`;
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    }
  };

  const handleViewAllDeployments = () => {
    router.push({
      pathname: '/deployments',
      params: { projectId: project.id },
    });
  };

  const handleViewMonitoring = () => {
    const site = mockWebsites.find((w) => w.projectId === project.id);
    if (site) {
      router.push({
        pathname: '/monitoring/[id]',
        params: { id: site.id },
      });
    } else {
      router.push('/(tabs)/monitoring');
    }
  };

  return (
    <ScreenContainer>
      <AppHeader title={project.name} subtitle={project.repository} showBack />

      {/* Project Overview Card */}
      <CardContainer variant="accent" style={styles.overviewCard}>
        <View style={styles.overviewTopRow}>
          <View style={styles.nameGroup}>
            <Text style={styles.projectName}>{project.name}</Text>
            <View style={styles.frameworkChip}>
              <Text style={styles.frameworkText}>{project.framework}</Text>
            </View>
          </View>
          <StatusBadge status={project.status} />
        </View>

        {project.description ? <Text style={styles.description}>{project.description}</Text> : null}

        {/* Live Domain Row */}
        <Pressable
          style={({ pressed }) => [styles.domainRow, pressed && styles.domainRowPressed]}
          onPress={handleOpenDomain}
        >
          <View style={styles.domainContent}>
            <Feather name="globe" size={14} color={colors.blue400} />
            <Text style={styles.domainText}>{project.productionDomain}</Text>
          </View>
          <Feather name="external-link" size={14} color={colors.gray400} />
        </Pressable>

        {/* Quick Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>UPTIME</Text>
            <Text style={[styles.statValue, styles.uptimeText]}>{project.uptime}</Text>
          </View>

          <View style={styles.statItem}>
            <Text style={styles.statLabel}>LAST DEPLOYED</Text>
            <Text style={styles.statValue}>{project.lastDeploymentTime}</Text>
          </View>

          <View style={styles.statItem}>
            <Text style={styles.statLabel}>ACTIVE DEPLOYS</Text>
            <Text style={styles.statValue}>{project.activeDeploymentsCount}</Text>
          </View>

          <View style={styles.statItem}>
            <Text style={styles.statLabel}>ENV VARIABLES</Text>
            <Text style={styles.statValue}>{project.envVarsCount} configured</Text>
          </View>
        </View>
      </CardContainer>

      {/* Quick Action Buttons */}
      <View style={styles.actionButtonsRow}>
        <Button
          title="Open Live Site"
          icon={<Feather name="external-link" size={14} color={colors.gray200} />}
          variant="secondary"
          size="sm"
          onPress={handleOpenDomain}
          style={styles.actionButton}
        />
        <Button
          title="View Telemetry"
          icon={<Feather name="activity" size={14} color={colors.gray200} />}
          variant="secondary"
          size="sm"
          onPress={handleViewMonitoring}
          style={styles.actionButton}
        />
      </View>

      {/* Build & Runtime Configuration */}
      <SectionHeader title="Build Configuration" subtitle="CI/CD and runtime specifications" />
      <CardContainer style={styles.configCard}>
        <View style={styles.configGrid}>
          <View style={styles.configItem}>
            <Text style={styles.configLabel}>BUILD COMMAND</Text>
            <Text style={styles.configMono}>{project.configuration?.buildCommand || 'None'}</Text>
          </View>

          <View style={styles.configItem}>
            <Text style={styles.configLabel}>OUTPUT DIRECTORY</Text>
            <Text style={styles.configMono}>
              {project.configuration?.outputDirectory || 'Default'}
            </Text>
          </View>

          <View style={styles.configItem}>
            <Text style={styles.configLabel}>INSTALL COMMAND</Text>
            <Text style={styles.configMono}>
              {project.configuration?.installCommand || 'Default'}
            </Text>
          </View>

          <View style={styles.configItem}>
            <Text style={styles.configLabel}>NODE.JS VERSION</Text>
            <Text style={styles.configValue}>{project.configuration?.nodeVersion || '20.x'}</Text>
          </View>

          <View style={styles.configItem}>
            <Text style={styles.configLabel}>ROOT DIRECTORY</Text>
            <Text style={styles.configMono}>{project.configuration?.rootDirectory || '/'}</Text>
          </View>

          <View style={styles.configItem}>
            <Text style={styles.configLabel}>REPOSITORY</Text>
            <Text style={styles.configValue} numberOfLines={1}>
              {project.repository}
            </Text>
          </View>
        </View>
      </CardContainer>

      {/* Recent Deployments Section */}
      <SectionHeader
        title="Recent Deployments"
        actionText={projectDeployments.length > 0 ? 'View all' : undefined}
        onActionPress={projectDeployments.length > 0 ? handleViewAllDeployments : undefined}
      />

      <View style={styles.deploymentsList}>
        {projectDeployments.length > 0 ? (
          projectDeployments.map((deployment) => (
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
            description="No recent deployments have been recorded for this project."
          />
        )}
      </View>
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) => StyleSheet.create({
  overviewCard: {
    marginTop: Spacing.xs,
  },
  overviewTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  nameGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
    marginRight: Spacing.sm,
  },
  projectName: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.3,
  },
  frameworkChip: {
    backgroundColor: 'rgba(55, 65, 81, 0.45)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
    borderWidth: 1,
    borderColor: colors.gray700,
  },
  frameworkText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.gray300,
  },
  description: {
    fontSize: Typography.fontSizes.sm,
    color: colors.gray300,
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  domainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.gray900,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: colors.gray800,
    marginBottom: Spacing.md,
  },
  domainRowPressed: {
    backgroundColor: colors.gray800,
  },
  domainContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  domainText: {
    fontSize: Typography.fontSizes.sm,
    color: colors.blue400,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.gray800,
  },
  statItem: {
    width: '45%',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.gray500,
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  statValue: {
    fontSize: Typography.fontSizes.sm,
    color: colors.gray200,
    fontWeight: '600',
  },
  uptimeText: {
    color: colors.emerald400,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  actionButton: {
    flex: 1,
  },
  configCard: {
    padding: Spacing.md,
  },
  configGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  configItem: {
    width: '45%',
  },
  configLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.gray500,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  configValue: {
    fontSize: Typography.fontSizes.xs + 1,
    color: colors.gray200,
    fontWeight: '500',
  },
  configMono: {
    fontSize: Typography.fontSizes.xs,
    color: colors.blue400,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontWeight: '600',
  },
  deploymentsList: {
    paddingBottom: Spacing.xxl,
  },
});
