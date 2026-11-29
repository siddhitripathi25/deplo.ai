/**
 * apps/mobile/app/deployment/[id].tsx
 *
 * Enhanced Deployment Detail Screen. Records, metadata, and build logs all
 * come from authenticated APIs. Provider deployment actions are intentionally
 * not rendered in this phase.
 */
import { useAppTheme } from '../../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  BuildLogViewer,
  Button,
  CardContainer,
  DeploymentMetadata,
  DeploymentTimeline,
  EmptyState,
  ErrorState,
  LoadingState,
  ScreenContainer,
  SectionHeader,
  StatusBadge,
} from '../../components';
import { Spacing, Typography, ThemePalette } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import {
  deploymentErrorMessage,
  deploymentService,
  DeploymentDetailResult,
} from '../../services/deploymentService';
import type { PaginationMeta } from '../../types/resources';

const EMPTY_PAGINATION: PaginationMeta = { page: 1, limit: 100, total: 0, totalPages: 0 };

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

export default function DeploymentDetailScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const deploymentId = firstParam(id);
  const router = useRouter();
  const { requestWithAuth } = useAuth();

  const [detailResult, setDetailResult] = useState<DeploymentDetailResult | null>(null);
  const [logLines, setLogLines] = useState<string[]>([]);
  const [logPagination, setLogPagination] = useState<PaginationMeta>(EMPTY_PAGINATION);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMoreLogs, setLoadingMoreLogs] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDeployment = useCallback(async () => {
    if (!deploymentId) {
      setError('A valid deployment ID is required.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const result = await requestWithAuth((accessToken) =>
        deploymentService.getDetails(accessToken, deploymentId)
      );
      setDetailResult(result);
      setLogLines(result.logs);
      setLogPagination(result.logPagination);
    } catch (loadError) {
      setError(deploymentErrorMessage(loadError));
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [deploymentId, requestWithAuth]);

  useEffect(() => {
    void loadDeployment();
  }, [loadDeployment]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void loadDeployment();
  }, [loadDeployment]);

  const loadMoreLogs = useCallback(async () => {
    if (!deploymentId || loadingMoreLogs) {
      return;
    }
    setLoadingMoreLogs(true);
    try {
      const result = await requestWithAuth((accessToken) =>
        deploymentService.getLogs(accessToken, deploymentId, {
          page: logPagination.page + 1,
          limit: 100,
        })
      );
      setLogLines((current) => [...current, ...result.lines]);
      setLogPagination(result.pagination);
    } catch (loadError) {
      setError(deploymentErrorMessage(loadError));
    } finally {
      setLoadingMoreLogs(false);
    }
  }, [deploymentId, loadingMoreLogs, logPagination.page, requestWithAuth]);

  if (isLoading) {
    return (
      <ScreenContainer>
        <AppHeader title="Deployment" showBack />
        <LoadingState message="Loading deployment details…" />
      </ScreenContainer>
    );
  }

  if (error || !detailResult) {
    return (
      <ScreenContainer>
        <AppHeader title="Deployment Unavailable" showBack />
        <ErrorState
          title="Deployment Unavailable"
          message={error ?? 'This deployment could not be loaded.'}
          onRetry={() => void loadDeployment()}
        />
      </ScreenContainer>
    );
  }

  const { deployment, detail } = detailResult;
  const isFailed = deployment.status === 'failed';
  const isReady = deployment.status === 'ready';

  const handleOpenUrl = async () => {
    if (!deployment.url) {
      return;
    }
    const targetUrl = deployment.url.startsWith('http')
      ? deployment.url
      : `https://${deployment.url}`;
    const canOpen = await Linking.canOpenURL(targetUrl);
    if (canOpen) {
      await Linking.openURL(targetUrl);
    }
  };

  const handleViewProject = () => {
    router.push({
      pathname: '/project/[id]',
      params: { id: deployment.projectId },
    });
  };

  return (
    <ScreenContainer refreshing={refreshing} onRefresh={handleRefresh}>
      <AppHeader
        title={deployment.projectName}
        subtitle={`Deployment · ${deployment.id}`}
        showBack
      />

      <CardContainer variant="accent" style={styles.summaryCard}>
        <View style={styles.summaryTopRow}>
          <StatusBadge status={deployment.status} />
          <Badge
            label={deployment.environment.toUpperCase()}
            variant={deployment.environment === 'production' ? 'accent' : 'neutral'}
          />
        </View>
        <Text style={styles.commitMessage}>{deployment.commitMessage}</Text>
        <DeploymentMetadata deployment={deployment} />
      </CardContainer>

      <DeploymentTimeline status={deployment.status} duration={deployment.duration} />

      {isFailed ? (
        <CardContainer style={styles.failureCard}>
          <View style={styles.failureHeader}>
            <Feather name="alert-triangle" size={18} color={colors.red400} />
            <Text style={styles.failureTitle}>Build Failed</Text>
          </View>
          <Text style={styles.failureDescription}>
            {deployment.errorSummary ||
              'This deployment failed. Review the build logs below for details.'}
          </Text>
          <Text style={styles.placeholderNotice}>
            Provider retry actions are not available yet.
          </Text>
        </CardContainer>
      ) : null}

      <View style={styles.actionButtonsRow}>
        {isReady && deployment.url ? (
          <Button
            title="Open Live Site"
            icon={<Feather name="external-link" size={14} color={colors.gray200} />}
            variant="secondary"
            size="sm"
            onPress={() => void handleOpenUrl()}
            style={styles.actionButton}
          />
        ) : null}
        <Button
          title="View Project"
          icon={<Feather name="folder" size={14} color={colors.gray200} />}
          variant="secondary"
          size="sm"
          onPress={handleViewProject}
          style={styles.actionButton}
        />
      </View>

      <SectionHeader title="Deployment Target" />
      <CardContainer>
        <Pressable
          style={({ pressed }) => [styles.urlRow, pressed && styles.urlRowPressed]}
          onPress={() => void handleOpenUrl()}
          disabled={!deployment.url}
        >
          <Feather name="globe" size={14} color={colors.blue400} />
          <Text style={styles.urlText} numberOfLines={1}>
            {deployment.url || 'No active URL assigned'}
          </Text>
          {deployment.url ? (
            <Feather name="external-link" size={13} color={colors.gray400} />
          ) : null}
        </Pressable>

        <View style={styles.divider} />
        <View style={styles.regionsRow}>
          <Text style={styles.regionsLabel}>Provider ID:</Text>
          <Text style={styles.regionsValue}>{detail.providerDeploymentId ?? 'Not recorded'}</Text>
        </View>
      </CardContainer>

      <SectionHeader
        title="Build Logs"
        subtitle={`${logPagination.total} stored entries · ${deployment.triggerType} · ${deployment.branch}`}
      />
      {logLines.length > 0 ? (
        <BuildLogViewer logs={logLines} />
      ) : (
        <EmptyState
          icon="file-text"
          title="No build logs"
          description="No build log entries have been ingested for this deployment."
        />
      )}
      {logPagination.page < logPagination.totalPages ? (
        <Button
          title={loadingMoreLogs ? 'Loading…' : 'Load more logs'}
          variant="outline"
          size="md"
          loading={loadingMoreLogs}
          onPress={() => void loadMoreLogs()}
          style={styles.loadMoreButton}
        />
      ) : null}

      <View style={styles.bottomSpacer} />
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    summaryCard: {
      marginTop: Spacing.xs,
    },
    summaryTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: Spacing.sm,
    },
    commitMessage: {
      fontSize: Typography.fontSizes.base,
      fontWeight: '700',
      color: colors.text,
      lineHeight: 22,
      marginBottom: Spacing.xs,
    },
    failureCard: {
      borderColor: 'rgba(239, 68, 68, 0.35)',
      backgroundColor: 'rgba(239, 68, 68, 0.06)',
      padding: Spacing.md,
      marginVertical: Spacing.sm,
    },
    failureHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 6,
    },
    failureTitle: {
      fontSize: Typography.fontSizes.base,
      fontWeight: '700',
      color: colors.red400,
    },
    failureDescription: {
      fontSize: Typography.fontSizes.xs + 1,
      color: colors.gray300,
      lineHeight: 18,
    },
    placeholderNotice: {
      fontSize: 10,
      color: colors.gray500,
      textAlign: 'center',
      marginTop: 8,
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
    actionButtonsRow: {
      flexDirection: 'row',
      gap: Spacing.sm,
      marginVertical: Spacing.sm,
    },
    actionButton: {
      flex: 1,
    },
    urlRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    urlRowPressed: {
      opacity: 0.8,
    },
    urlText: {
      fontSize: Typography.fontSizes.sm,
      color: colors.blue400,
      fontWeight: '600',
      flex: 1,
    },
    divider: {
      height: 1,
      backgroundColor: colors.gray800,
      marginVertical: Spacing.sm + 2,
    },
    regionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    regionsLabel: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
    },
    regionsValue: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray300,
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
    loadMoreButton: {
      marginTop: Spacing.sm,
    },
    bottomSpacer: {
      height: Spacing.xxl,
    },
  });
