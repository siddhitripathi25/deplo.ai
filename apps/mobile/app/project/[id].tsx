/**
 * apps/mobile/app/project/[id].tsx
 *
 * Dedicated Project Detail Screen.
 * Displays project metadata, GitHub repository information, Vercel linking status,
 * live provider deployments, and local deployment records. Includes a confirmed delete action.
 */

import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  CardContainer,
  DeploymentCard,
  EmptyState,
  ErrorState,
  LoadingState,
  ScreenContainer,
  SectionHeader,
  StatusBadge,
} from '../../components';
import { BorderRadius, Spacing, ThemePalette, Typography } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { deploymentErrorMessage, deploymentService } from '../../services/deploymentService';
import { integrationErrorMessage, integrationService } from '../../services/integrationService';
import {
  projectErrorMessage,
  projectService,
  ProjectDetailResult,
} from '../../services/projectService';
import type { Deployment } from '../../types/deployment';
import type { ProviderDeploymentItem, VercelProjectItem } from '../../types/integrations';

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

function formatRelativeTime(value: string | number): string {
  const ts = typeof value === 'number' ? value : new Date(value).getTime();
  if (Number.isNaN(ts)) return String(value);
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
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
  const [providerDeployments, setProviderDeployments] = useState<ProviderDeploymentItem[]>([]);
  const [isLoadingProviderDeployments, setIsLoadingProviderDeployments] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Vercel Link Modal state
  const [isVercelModalOpen, setIsVercelModalOpen] = useState(false);
  const [vercelProjects, setVercelProjects] = useState<VercelProjectItem[]>([]);
  const [isLoadingVercelProjects, setIsLoadingVercelProjects] = useState(false);
  const [isLinkingVercel, setIsLinkingVercel] = useState(false);

  const loadProviderDeployments = useCallback(async () => {
    if (!projectId) return;
    setIsLoadingProviderDeployments(true);
    try {
      const res = await requestWithAuth((token) =>
        integrationService.getProviderDeployments(token, projectId, 10)
      );
      setProviderDeployments(res.deployments);
    } catch {
      // Graceful fallback if provider deployments are not configured
    } finally {
      setIsLoadingProviderDeployments(false);
    }
  }, [projectId, requestWithAuth]);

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

      // If linked to Vercel, fetch live provider deployments
      if (result.projectResult.detail.vercelProjectId) {
        void loadProviderDeployments();
      }
    } catch (loadError) {
      const message = projectErrorMessage(loadError) || deploymentErrorMessage(loadError);
      setError(message);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [projectId, requestWithAuth, loadProviderDeployments]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void loadProject();
  }, [loadProject]);

  const handleOpenVercelModal = async () => {
    try {
      const vercelStatus = await requestWithAuth((token) =>
        integrationService.getVercelStatus(token)
      );
      if (!vercelStatus.connected) {
        Alert.alert(
          'Vercel Account Required',
          'Please connect your Vercel account in Profile before linking a project.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Go to Profile', onPress: () => router.push('/(tabs)/profile') },
          ]
        );
        return;
      }

      setIsVercelModalOpen(true);
      setIsLoadingVercelProjects(true);
      const res = await requestWithAuth((token) => integrationService.listVercelProjects(token));
      setVercelProjects(res.projects);
    } catch (err) {
      Alert.alert('Error', integrationErrorMessage(err));
    } finally {
      setIsLoadingVercelProjects(false);
    }
  };

  const handleSelectVercelProject = async (vercelProj: VercelProjectItem) => {
    if (!projectId) return;
    setIsLinkingVercel(true);
    try {
      await requestWithAuth((token) =>
        integrationService.connectVercelProject(token, projectId, {
          vercelProjectId: vercelProj.id,
        })
      );
      setIsVercelModalOpen(false);
      Alert.alert('Vercel Linked', `Project connected to Vercel project "${vercelProj.name}".`);
      await loadProject();
    } catch (err) {
      Alert.alert('Link Failed', integrationErrorMessage(err));
    } finally {
      setIsLinkingVercel(false);
    }
  };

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

  const handleOpenGitHub = async () => {
    if (detail.repositoryUrl) {
      const canOpen = await Linking.canOpenURL(detail.repositoryUrl);
      if (canOpen) {
        await Linking.openURL(detail.repositoryUrl);
      }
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
        {detail.repositoryUrl ? (
          <Button
            title="GitHub"
            icon={<Feather name="github" size={14} color={colors.gray200} />}
            variant="secondary"
            size="sm"
            onPress={() => void handleOpenGitHub()}
            style={styles.actionButton}
          />
        ) : null}
        <Button
          title="History"
          icon={<Feather name="clock" size={14} color={colors.gray200} />}
          variant="secondary"
          size="sm"
          onPress={handleViewAllDeployments}
          style={styles.actionButton}
        />
      </View>

      {/* VERCEL INTEGRATION CARD */}
      <SectionHeader title="Deployment Provider" subtitle="Vercel cloud integration" />
      <CardContainer variant="elevated" style={styles.providerCard}>
        <View style={styles.providerHeader}>
          <View style={styles.providerInfo}>
            <View style={styles.providerIconCircle}>
              <Feather name="triangle" size={18} color={colors.blue400} />
            </View>
            <View>
              <Text style={styles.providerTitle}>Vercel</Text>
              <Text style={styles.providerSubtitle}>
                {detail.vercelProjectId
                  ? `Linked: ${detail.vercelProjectId}`
                  : 'Not linked to a Vercel project'}
              </Text>
            </View>
          </View>
          <Button
            title={detail.vercelProjectId ? 'Change' : 'Link Vercel'}
            variant={detail.vercelProjectId ? 'outline' : 'primary'}
            size="sm"
            onPress={() => void handleOpenVercelModal()}
            style={styles.linkButton}
          />
        </View>
      </CardContainer>

      {/* LIVE VERCEL DEPLOYMENTS */}
      {detail.vercelProjectId ? (
        <>
          <SectionHeader
            title="Live Vercel Deployments"
            subtitle="Directly fetched from Vercel"
            actionText={isLoadingProviderDeployments ? 'Syncing…' : 'Sync'}
            onActionPress={() => void loadProviderDeployments()}
          />
          <View style={styles.deploymentsList}>
            {isLoadingProviderDeployments && providerDeployments.length === 0 ? (
              <LoadingState message="Fetching live Vercel deployments…" />
            ) : providerDeployments.length > 0 ? (
              providerDeployments.map((dep) => (
                <Card key={dep.id} variant="elevated" style={styles.providerDeploymentCard}>
                  <View style={styles.depTopRow}>
                    <View style={styles.depEnvGroup}>
                      <StatusBadge status={dep.status} />
                      <View style={styles.envChip}>
                        <Text style={styles.envChipText}>
                          {(dep.environment || 'preview').toUpperCase()}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.depTimeText}>{formatRelativeTime(dep.startedAt)}</Text>
                  </View>

                  <Text style={styles.depCommitText} numberOfLines={2}>
                    {dep.commitMessage || `Deployment ${dep.id.slice(0, 10)}`}
                  </Text>

                  <View style={styles.depMetaRow}>
                    <View style={styles.depMetaItem}>
                      <Feather name="git-branch" size={12} color={colors.gray400} />
                      <Text style={styles.depMetaVal}>{dep.branch || 'main'}</Text>
                    </View>
                    {dep.author ? (
                      <View style={styles.depMetaItem}>
                        <Feather name="user" size={12} color={colors.gray400} />
                        <Text style={styles.depMetaVal}>@{dep.author}</Text>
                      </View>
                    ) : null}
                    {dep.url ? (
                      <Pressable
                        style={styles.previewLink}
                        onPress={() => Linking.openURL(`https://${dep.url}`)}
                      >
                        <Feather name="external-link" size={12} color={colors.blue400} />
                        <Text style={styles.previewLinkText}>Preview</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </Card>
              ))
            ) : (
              <EmptyState
                icon="cloud"
                title="No Vercel Deployments"
                description="No recent deployments were returned from Vercel for this project."
                actionTitle="Refresh"
                onActionPress={() => void loadProviderDeployments()}
              />
            )}
          </View>
        </>
      ) : null}

      {/* PROJECT CONFIGURATION DETAILS */}
      <SectionHeader title="Project Details" subtitle="Repository configuration and metadata" />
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
            <Text style={styles.configLabel}>DEFAULT BRANCH</Text>
            <Text style={styles.configMono}>{detail.defaultBranch || 'main'}</Text>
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
        </View>
      </CardContainer>

      {/* RECENT LOCAL DEPLOYMENTS */}
      <SectionHeader
        title="Recorded Deployments"
        subtitle="Internal deployment database records"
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
            title="No deployments recorded"
            description="No deployment events have been recorded for this project yet."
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

      {/* VERCEL PROJECT SELECTION MODAL */}
      <Modal
        visible={isVercelModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsVercelModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Link Vercel Project</Text>
                <Text style={styles.modalSubtitle}>
                  Choose a Vercel project to connect to {project.name}
                </Text>
              </View>
              <Pressable onPress={() => setIsVercelModalOpen(false)} style={styles.modalCloseBtn}>
                <Feather name="x" size={20} color={colors.gray400} />
              </Pressable>
            </View>

            {isLoadingVercelProjects ? (
              <View style={styles.modalLoading}>
                <ActivityIndicator size="large" color={colors.blue400} />
                <Text style={styles.modalLoadingText}>Fetching your Vercel projects…</Text>
              </View>
            ) : vercelProjects.length > 0 ? (
              <ScrollView style={styles.modalList}>
                {vercelProjects.map((vp) => (
                  <Pressable
                    key={vp.id}
                    style={({ pressed }) => [
                      styles.vercelItem,
                      pressed && styles.vercelItemPressed,
                    ]}
                    disabled={isLinkingVercel}
                    onPress={() => void handleSelectVercelProject(vp)}
                  >
                    <View style={styles.vercelItemLeft}>
                      <Feather name="triangle" size={16} color={colors.blue400} />
                      <View>
                        <Text style={styles.vercelItemName}>{vp.name}</Text>
                        <Text style={styles.vercelItemMeta}>
                          {vp.framework ? `${vp.framework} · ` : ''}ID: {vp.id.slice(0, 16)}…
                        </Text>
                      </View>
                    </View>
                    <Feather name="chevron-right" size={16} color={colors.gray500} />
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <EmptyState
                icon="triangle"
                title="No Vercel Projects"
                description="No projects found on your connected Vercel account."
              />
            )}
          </View>
        </View>
      </Modal>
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
    providerCard: {
      padding: Spacing.md,
      marginBottom: Spacing.md,
    },
    providerHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    providerInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      flex: 1,
    },
    providerIconCircle: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    providerTitle: {
      fontSize: Typography.fontSizes.base,
      fontWeight: '700',
      color: colors.text,
    },
    providerSubtitle: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      marginTop: 2,
    },
    linkButton: {
      minWidth: 88,
    },
    providerDeploymentCard: {
      padding: Spacing.md,
      borderRadius: BorderRadius.md,
      marginBottom: Spacing.sm,
    },
    depTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: Spacing.xs,
    },
    depEnvGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs + 2,
    },
    envChip: {
      backgroundColor: colors.gray800,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: BorderRadius.xs,
    },
    envChipText: {
      fontSize: 9,
      fontWeight: '700',
      color: colors.gray300,
      letterSpacing: 0.5,
    },
    depTimeText: {
      fontSize: 11,
      color: colors.gray500,
    },
    depCommitText: {
      fontSize: Typography.fontSizes.sm,
      fontWeight: '600',
      color: colors.text,
      lineHeight: 18,
      marginBottom: Spacing.sm,
    },
    depMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      borderTopWidth: 1,
      borderTopColor: colors.gray800,
      paddingTop: Spacing.xs,
    },
    depMetaItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    depMetaVal: {
      fontSize: 11,
      color: colors.gray400,
    },
    previewLink: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      marginLeft: 'auto',
    },
    previewLinkText: {
      fontSize: 11,
      color: colors.blue400,
      fontWeight: '600',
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
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      justifyContent: 'flex-end',
    },
    modalContainer: {
      backgroundColor: colors.gray900,
      borderTopLeftRadius: BorderRadius.xl,
      borderTopRightRadius: BorderRadius.xl,
      padding: Spacing.lg,
      maxHeight: '80%',
      borderTopWidth: 1,
      borderColor: colors.gray800,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: Spacing.md,
    },
    modalTitle: {
      fontSize: Typography.fontSizes.lg,
      fontWeight: '700',
      color: colors.text,
    },
    modalSubtitle: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      marginTop: 2,
    },
    modalCloseBtn: {
      padding: Spacing.xs,
    },
    modalLoading: {
      alignItems: 'center',
      paddingVertical: Spacing.xxl,
      gap: Spacing.sm,
    },
    modalLoadingText: {
      fontSize: Typography.fontSizes.sm,
      color: colors.gray400,
    },
    modalList: {
      maxHeight: 360,
    },
    vercelItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: colors.gray800,
    },
    vercelItemPressed: {
      backgroundColor: colors.gray800,
      borderRadius: BorderRadius.sm,
    },
    vercelItemLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      flex: 1,
    },
    vercelItemName: {
      fontSize: Typography.fontSizes.base,
      fontWeight: '600',
      color: colors.text,
    },
    vercelItemMeta: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
      marginTop: 2,
    },
  });
