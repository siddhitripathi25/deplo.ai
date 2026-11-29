/**
 * apps/mobile/app/project/[id].tsx
 *
 * Dedicated Project Detail Screen. Project metadata and recent deployments are
 * loaded from authenticated APIs. Includes a confirmed delete action.
 */
import { useAppTheme } from '../../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Button,
  CardContainer,
  DeploymentCard,
  EmptyState,
  ErrorState,
  LoadingState,
  ScreenContainer,
  SectionHeader,
  StatusBadge,
} from '../../components';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { deploymentErrorMessage, deploymentService } from '../../services/deploymentService';
import {
  projectErrorMessage,
  projectService,
  ProjectDetailResult,
} from '../../services/projectService';
import type { Deployment } from '../../types/deployment';

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

export default function ProjectDetailScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const projectId = firstParam(id);
  const router = useRouter();
  const { requestWithAuth } = useAuth();

  const [detailResult, setDetailResult] = useState<ProjectDetailResult | null>(null);
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProject = useCallback(async () => {
    if (!projectId) {
      setError('A valid project ID is required.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const result = await requestWithAuth(async (accessToken) => {
        const [projectResult, deploymentResult] = await Promise.all([
          projectService.getDetails(accessToken, projectId),
          deploymentService.listForProject(accessToken, projectId, {
            page: 1,
            limit: 5,
            sortBy: 'createdAt',
            sortOrder: 'desc',
          }),
        ]);
        return { projectResult, deploymentResult };
      });
      setDetailResult(result.projectResult);
      setDeployments(result.deploymentResult.deployments);
    } catch (loadError) {
      const message = projectErrorMessage(loadError) || deploymentErrorMessage(loadError);
      setError(message);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [projectId, requestWithAuth]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void loadProject();
  }, [loadProject]);

  const confirmDelete = useCallback(() => {
    if (!projectId || !detailResult) {
      return;
    }
    Alert.alert(
      'Delete project?',
      `This permanently removes "${detailResult.detail.name}", its deployments, build logs, and monitoring data. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setDeleting(true);
              try {
                await requestWithAuth((accessToken) =>
                  projectService.delete(accessToken, projectId)
                );
                router.replace('/(tabs)/projects');
              } catch (deleteError) {
                setError(projectErrorMessage(deleteError));
              } finally {
                setDeleting(false);
              }
            })();
          },
        },
      ]
    );
  }, [detailResult, projectId, requestWithAuth, router]);

  if (isLoading) {
    return (
      <ScreenContainer>
        <AppHeader title="Project" showBack />
        <LoadingState message="Loading project details…" />
      </ScreenContainer>
    );
  }

  if (error || !detailResult) {
    return (
      <ScreenContainer>
        <AppHeader title="Project Unavailable" showBack />
        <ErrorState
          title="Project Unavailable"
          message={error ?? 'This project could not be loaded.'}
          onRetry={() => void loadProject()}
        />
      </ScreenContainer>
    );
  }

  const { project, detail } = detailResult;
  const handleOpenDomain = async () => {
    const url = `https://${detail.productionDomain}`;
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    }
  };

  const handleViewAllDeployments = () => {
    router.push({
      pathname: '/deployments',
      params: { projectId: detail.id },
    });
  };

  return (
    <ScreenContainer refreshing={refreshing} onRefresh={handleRefresh}>
      <AppHeader title={project.name} subtitle={project.repository} showBack />

      <CardContainer variant="accent" style={styles.overviewCard}>
        <View style={styles.overviewTopRow}>
          <View style={styles.nameGroup}>
            <Text style={styles.projectName}>{project.name}</Text>
            <View style={styles.frameworkChip}>
              <Text style={styles.frameworkText}>{detail.framework}</Text>
            </View>
          </View>
          <StatusBadge status={project.status} />
        </View>

        <Pressable
          style={({ pressed }) => [styles.domainRow, pressed && styles.domainRowPressed]}
          onPress={handleOpenDomain}
        >
          <View style={styles.domainContent}>
            <Feather name="globe" size={14} color={colors.blue400} />
            <Text style={styles.domainText}>{detail.productionDomain}</Text>
          </View>
          <Feather name="external-link" size={14} color={colors.gray400} />
        </Pressable>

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
            <Text style={styles.statLabel}>TOTAL DEPLOYS</Text>
            <Text style={styles.statValue}>{detail.deploymentCounts.total}</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>RECENT (7D)</Text>
            <Text style={styles.statValue}>{detail.deploymentCounts.recent}</Text>
          </View>
        </View>
      </CardContainer>

      <View style={styles.actionButtonsRow}>
        <Button
          title="Open Live Site"
          icon={<Feather name="external-link" size={14} color={colors.gray200} />}
          variant="secondary"
          size="sm"
          onPress={() => void handleOpenDomain()}
          style={styles.actionButton}
        />
        <Button
          title="History"
          icon={<Feather name="clock" size={14} color={colors.gray200} />}
          variant="secondary"
          size="sm"
          onPress={handleViewAllDeployments}
          style={styles.actionButton}
        />
      </View>

      <SectionHeader title="Project Details" subtitle="Values returned by the project API" />
      <CardContainer style={styles.configCard}>
        <View style={styles.configGrid}>
          <View style={styles.configItem}>
            <Text style={styles.configLabel}>REPOSITORY</Text>
            <Text style={styles.configMono}>{detail.repositoryName}</Text>
          </View>
          <View style={styles.configItem}>
            <Text style={styles.configLabel}>PROVIDER</Text>
            <Text style={styles.configValue}>{detail.provider}</Text>
          </View>
          <View style={styles.configItem}>
            <Text style={styles.configLabel}>FRAMEWORK</Text>
            <Text style={styles.configValue}>{detail.framework}</Text>
          </View>
          <View style={styles.configItem}>
            <Text style={styles.configLabel}>DOMAIN</Text>
            <Text style={styles.configMono}>{detail.productionDomain}</Text>
          </View>
          <View style={styles.configItem}>
            <Text style={styles.configLabel}>CREATED</Text>
            <Text style={styles.configValue}>{formatDate(detail.createdAt)}</Text>
          </View>
          <View style={styles.configItem}>
            <Text style={styles.configLabel}>UPDATED</Text>
            <Text style={styles.configValue}>{formatDate(detail.updatedAt)}</Text>
          </View>
        </View>
      </CardContainer>

      <SectionHeader
        title="Recent Deployments"
        subtitle="Latest 5 records from the deployments API"
        actionText="View all"
        onActionPress={handleViewAllDeployments}
      />
      <View style={styles.deploymentsList}>
        {deployments.length > 0 ? (
          deployments.map((deployment) => (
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
            description="No deployment records have been recorded for this project."
          />
        )}
      </View>

      <Button
        title={deleting ? 'Deleting…' : 'Delete Project'}
        icon={<Feather name="trash-2" size={14} color={colors.red400} />}
        variant="outline"
        size="md"
        loading={deleting}
        onPress={confirmDelete}
        style={styles.deleteButton}
        textStyle={styles.deleteButtonText}
      />
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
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
      paddingBottom: Spacing.md,
    },
    deleteButton: {
      borderColor: colors.red500,
      marginBottom: Spacing.xxl,
    },
    deleteButtonText: {
      color: colors.red400,
    },
  });
