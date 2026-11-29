/**
 * apps/mobile/app/deployment/[id].tsx
 *
 * Enhanced Deployment Detail Screen.
 * Displays real-time status, execution timeline, metadata grid,
 * target domain info, terminal-style build logs, and retry action.
 */
import { useAppTheme } from '../../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  BuildLogViewer,
  Button,
  CardContainer,
  DeploymentMetadata,
  DeploymentTimeline,
  ErrorState,
  ScreenContainer,
  SectionHeader,
  StatusBadge,
} from '../../components';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../../constants/theme';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { mockDeployments } from '../../data/mockDeployments';

export default function DeploymentDetailScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);

  const deployment = mockDeployments.find((d) => d.id === id);

  if (!deployment) {
    return (
      <ScreenContainer>
        <AppHeader title="Deployment Not Found" showBack />
        <ErrorState
          title="Deployment Unavailable"
          message={`Could not locate deployment record "${id ?? 'unknown'}".`}
          onRetry={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  const isFailed = deployment.status === 'failed';
  const isReady = deployment.status === 'ready';

  const handleOpenUrl = async () => {
    if (!deployment.url) return;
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

  const handleRetry = () => {
    setRetrying(true);
    Alert.alert(
      'Retry Deployment',
      'Retry action triggered. (UI Placeholder — Phase 3 Backend Action)',
      [
        {
          text: 'OK',
          onPress: () => setRetrying(false),
        },
      ]
    );
  };

  return (
    <ScreenContainer>
      <AppHeader
        title={deployment.projectName}
        subtitle={`Deployment · ${deployment.id}`}
        showBack
      />

      {/* Primary Status & Environment Card */}
      <CardContainer variant="accent" style={styles.summaryCard}>
        <View style={styles.summaryTopRow}>
          <StatusBadge status={deployment.status} />
          <Badge
            label={deployment.environment.toUpperCase()}
            variant={deployment.environment === 'production' ? 'accent' : 'neutral'}
          />
        </View>

        <Text style={styles.commitMessage}>{deployment.commitMessage}</Text>

        {/* Structured Metadata Grid */}
        <DeploymentMetadata deployment={deployment} />
      </CardContainer>

      {/* Visual Execution Timeline */}
      <DeploymentTimeline status={deployment.status} duration={deployment.duration} />

      {/* Failure Callout & Retry Action */}
      {isFailed && (
        <CardContainer style={styles.failureCard}>
          <View style={styles.failureHeader}>
            <Feather name="alert-triangle" size={18} color={colors.red400} />
            <Text style={styles.failureTitle}>Build Failed</Text>
          </View>
          <Text style={styles.failureDescription}>
            {deployment.errorSummary ||
              'Deployment failed during static compilation. Check build logs below for detailed stack traces.'}
          </Text>

          <Button
            title={retrying ? 'Triggering...' : 'Retry Deployment'}
            icon={<Feather name="rotate-cw" size={14} color={colors.onAccent} />}
            variant="primary"
            size="md"
            onPress={handleRetry}
            disabled={retrying}
            style={styles.retryButton}
          />
          <Text style={styles.placeholderNotice}>(UI Placeholder — Phase 3 Backend Action)</Text>
        </CardContainer>
      )}

      {/* Quick Navigation / Action Buttons */}
      <View style={styles.actionButtonsRow}>
        {isReady && deployment.url && (
          <Button
            title="Open Live Site"
            icon={<Feather name="external-link" size={14} color={colors.gray200} />}
            variant="secondary"
            size="sm"
            onPress={handleOpenUrl}
            style={styles.actionButton}
          />
        )}
        <Button
          title="View Project"
          icon={<Feather name="folder" size={14} color={colors.gray200} />}
          variant="secondary"
          size="sm"
          onPress={handleViewProject}
          style={styles.actionButton}
        />
      </View>

      {/* Deployment Target & Edge Regions */}
      <SectionHeader title="Deployment Target" />
      <CardContainer>
        <Pressable
          style={({ pressed }) => [styles.urlRow, pressed && styles.urlRowPressed]}
          onPress={handleOpenUrl}
          disabled={!deployment.url}
        >
          <Feather name="globe" size={14} color={colors.blue400} />
          <Text style={styles.urlText} numberOfLines={1}>
            {deployment.url || 'No active URL assigned'}
          </Text>
          {deployment.url && <Feather name="external-link" size={13} color={colors.gray400} />}
        </Pressable>

        <View style={styles.divider} />

        <View style={styles.regionsRow}>
          <Text style={styles.regionsLabel}>Edge Regions:</Text>
          <View style={styles.regionsBadges}>
            {deployment.regions.map((region) => (
              <View key={region} style={styles.regionChip}>
                <Text style={styles.regionText}>{region}</Text>
              </View>
            ))}
          </View>
        </View>
      </CardContainer>

      {/* Terminal Build Logs */}
      <SectionHeader
        title="Build Logs"
        subtitle={`Triggered by ${deployment.author} · ${deployment.branch}`}
      />
      <BuildLogViewer logs={deployment.buildLogs || []} />

      <View style={styles.bottomSpacer} />
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) => StyleSheet.create({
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
    marginBottom: Spacing.md,
  },
  retryButton: {
    width: '100%',
  },
  placeholderNotice: {
    fontSize: 10,
    color: colors.gray500,
    textAlign: 'center',
    marginTop: 6,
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
  regionsBadges: {
    flexDirection: 'row',
    gap: 6,
  },
  regionChip: {
    backgroundColor: colors.gray800,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
    borderWidth: 1,
    borderColor: colors.gray700,
  },
  regionText: {
    fontSize: 10,
    color: colors.gray300,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontWeight: '600',
  },
  bottomSpacer: {
    height: Spacing.xxl,
  },
});
