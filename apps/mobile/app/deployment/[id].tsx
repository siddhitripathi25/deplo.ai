/**
 * apps/mobile/app/deployment/[id].tsx
 *
 * Deployment Detail Screen.
 * Accessible by tapping any deployment card on the Home Dashboard.
 * Displays deployment status, commit metadata, edge regions, and terminal build logs.
 */

import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  CardContainer,
  ErrorState,
  ScreenContainer,
  SectionHeader,
  StatusBadge,
} from '../../components';
import { BorderRadius, Palette, Spacing, Typography } from '../../constants/theme';
import { mockDeployments } from '../../data';
import { timeAgo } from '../../utils';

export default function DeploymentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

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

  return (
    <ScreenContainer>
      <AppHeader
        title={deployment.projectName}
        subtitle={`Deployment ID · ${deployment.id}`}
        showBack
      />

      {/* Primary Status & Environment Card */}
      <CardContainer variant="accent" style={styles.summaryCard}>
        <View style={styles.summaryTopRow}>
          <StatusBadge status={deployment.status} />
          <Badge
            label={deployment.environment}
            variant={deployment.environment === 'production' ? 'accent' : 'neutral'}
          />
        </View>

        <Text style={styles.commitMessage}>{deployment.commitMessage}</Text>

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>BRANCH</Text>
            <View style={styles.metaValueRow}>
              <Feather name="git-branch" size={12} color={Palette.blue400} />
              <Text style={styles.metaValueMono}>{deployment.branch}</Text>
            </View>
          </View>

          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>COMMIT</Text>
            <Text style={styles.metaValueMono}>{deployment.commitSha}</Text>
          </View>

          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>DURATION</Text>
            <Text style={styles.metaValue}>{deployment.duration ?? 'Pending'}</Text>
          </View>

          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>CREATED</Text>
            <Text style={styles.metaValue}>{timeAgo(deployment.createdAt)}</Text>
          </View>
        </View>
      </CardContainer>

      {/* Deployment URL & Regions */}
      <SectionHeader title="Deployment Target" />
      <CardContainer>
        <View style={styles.infoRow}>
          <Feather name="globe" size={14} color={Palette.blue400} />
          <Text style={styles.urlText} numberOfLines={1}>
            {deployment.url}
          </Text>
        </View>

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
      <SectionHeader title="Build Logs" subtitle={`Triggered by ${deployment.author}`} />
      <View style={styles.terminalCard}>
        <View style={styles.terminalHeader}>
          <View style={styles.windowDots}>
            <View style={[styles.dot, { backgroundColor: '#EF4444' }]} />
            <View style={[styles.dot, { backgroundColor: '#F59E0B' }]} />
            <View style={[styles.dot, { backgroundColor: '#10B981' }]} />
          </View>
          <Text style={styles.terminalTitle}>build-runner.log</Text>
        </View>

        <View style={styles.logsBody}>
          {deployment.buildLogs?.map((line, index) => {
            const isError =
              line.toLowerCase().includes('error') || line.toLowerCase().includes('failed');
            const isSuccess =
              line.toLowerCase().includes('ready') || line.toLowerCase().includes('deployed');
            return (
              <Text
                key={index}
                style={[styles.logLine, isError && styles.logError, isSuccess && styles.logSuccess]}
              >
                {line}
              </Text>
            );
          })}
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    marginTop: Spacing.xs,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  commitMessage: {
    fontSize: Typography.fontSizes.base,
    fontWeight: '700',
    color: Palette.white,
    lineHeight: 22,
    marginBottom: Spacing.md,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Palette.gray800,
  },
  metaItem: {
    width: '45%',
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Palette.gray500,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  metaValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaValue: {
    fontSize: Typography.fontSizes.sm,
    color: Palette.gray200,
    fontWeight: '600',
  },
  metaValueMono: {
    fontSize: Typography.fontSizes.xs,
    color: Palette.gray200,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  urlText: {
    fontSize: Typography.fontSizes.sm,
    color: Palette.blue400,
    fontWeight: '600',
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.gray800,
    marginVertical: Spacing.sm + 2,
  },
  regionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  regionsLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Palette.gray400,
  },
  regionsBadges: {
    flexDirection: 'row',
    gap: 6,
  },
  regionChip: {
    backgroundColor: Palette.gray800,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
    borderWidth: 1,
    borderColor: Palette.gray700,
  },
  regionText: {
    fontSize: 10,
    color: Palette.gray300,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontWeight: '600',
  },
  terminalCard: {
    backgroundColor: Palette.gray950,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Palette.gray800,
    overflow: 'hidden',
  },
  terminalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Palette.gray900,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Palette.gray800,
  },
  windowDots: {
    flexDirection: 'row',
    gap: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  terminalTitle: {
    fontSize: 11,
    color: Palette.gray400,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  logsBody: {
    padding: Spacing.md,
    gap: 6,
  },
  logLine: {
    fontSize: 11,
    color: Palette.gray300,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    lineHeight: 16,
  },
  logError: {
    color: Palette.red400,
  },
  logSuccess: {
    color: Palette.emerald400,
  },
});
