/**
 * apps/mobile/components/DeploymentTimeline.tsx
 *
 * Visual progress stepper illustrating deployment execution:
 * Queued -> Building -> Deployed (or Failed).
 */
import { useAppTheme } from '../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { DeploymentStatus } from '../types/deployment';

interface DeploymentTimelineProps {
  status: DeploymentStatus;
  duration?: string;
}

export const DeploymentTimeline: React.FC<DeploymentTimelineProps> = ({ status, duration }) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const isFailed = status === 'failed';
  const isCancelled = status === 'cancelled';
  const isBuilding = status === 'building';
  const isQueued = status === 'queued';
  const isReady = status === 'ready';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>DEPLOYMENT PIPELINE</Text>

      <View style={styles.timelineRow}>
        {/* Step 1: Queued */}
        <View style={styles.step}>
          <View style={[styles.stepIconBox, styles.stepCompleted]}>
            <Feather name="check" size={12} color={colors.emerald400} />
          </View>
          <Text style={styles.stepLabel}>Queued</Text>
        </View>

        {/* Connector Line 1 */}
        <View
          style={[styles.connector, (isBuilding || isReady || isFailed) && styles.connectorActive]}
        />

        {/* Step 2: Building */}
        <View style={styles.step}>
          <View
            style={[
              styles.stepIconBox,
              isReady && styles.stepCompleted,
              isBuilding && styles.stepActive,
              isFailed && styles.stepFailed,
              isQueued && styles.stepPending,
            ]}
          >
            {isReady ? (
              <Feather name="check" size={12} color={colors.emerald400} />
            ) : isBuilding ? (
              <Feather name="loader" size={12} color={colors.blue400} />
            ) : isFailed ? (
              <Feather name="x" size={12} color={colors.red400} />
            ) : (
              <Feather name="circle" size={8} color={colors.gray600} />
            )}
          </View>
          <Text
            style={[
              styles.stepLabel,
              isBuilding && styles.stepLabelActive,
              isFailed && styles.stepLabelFailed,
            ]}
          >
            Building
          </Text>
        </View>

        {/* Connector Line 2 */}
        <View
          style={[
            styles.connector,
            isReady && styles.connectorActive,
            isFailed && styles.connectorFailed,
          ]}
        />

        {/* Step 3: Edge Deployed / Complete */}
        <View style={styles.step}>
          <View
            style={[
              styles.stepIconBox,
              isReady && styles.stepCompleted,
              isFailed && styles.stepFailed,
              (isBuilding || isQueued) && styles.stepPending,
            ]}
          >
            {isReady ? (
              <Feather name="globe" size={12} color={colors.emerald400} />
            ) : isFailed ? (
              <Feather name="alert-triangle" size={12} color={colors.red400} />
            ) : isCancelled ? (
              <Feather name="slash" size={12} color={colors.gray500} />
            ) : (
              <Feather name="circle" size={8} color={colors.gray600} />
            )}
          </View>
          <Text
            style={[
              styles.stepLabel,
              isReady && styles.stepLabelSuccess,
              isFailed && styles.stepLabelFailed,
            ]}
          >
            {isReady ? 'Deployed' : isFailed ? 'Failed' : 'Deploying'}
          </Text>
        </View>
      </View>

      {duration && (
        <View style={styles.durationBanner}>
          <Feather name="clock" size={12} color={colors.gray400} />
          <Text style={styles.durationText}>Total Pipeline Duration: {duration}</Text>
        </View>
      )}
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      backgroundColor: colors.gray850,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      borderColor: colors.gray750,
      padding: Spacing.base,
      marginVertical: Spacing.sm,
    },
    title: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.gray500,
      letterSpacing: 0.8,
      marginBottom: Spacing.md,
    },
    timelineRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: Spacing.sm,
    },
    step: {
      alignItems: 'center',
      width: 68,
    },
    stepIconBox: {
      width: 28,
      height: 28,
      borderRadius: BorderRadius.full,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      marginBottom: 6,
    },
    stepCompleted: {
      backgroundColor: 'rgba(16, 185, 129, 0.15)',
      borderColor: colors.emerald500,
    },
    stepActive: {
      backgroundColor: 'rgba(59, 130, 246, 0.2)',
      borderColor: colors.blue500,
    },
    stepFailed: {
      backgroundColor: 'rgba(239, 68, 68, 0.15)',
      borderColor: colors.red500,
    },
    stepPending: {
      backgroundColor: colors.gray900,
      borderColor: colors.gray700,
    },
    stepLabel: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      fontWeight: '500',
      textAlign: 'center',
    },
    stepLabelActive: {
      color: colors.blue400,
      fontWeight: '700',
    },
    stepLabelSuccess: {
      color: colors.emerald400,
      fontWeight: '700',
    },
    stepLabelFailed: {
      color: colors.red400,
      fontWeight: '700',
    },
    connector: {
      flex: 1,
      height: 2,
      backgroundColor: colors.gray800,
      marginBottom: 20,
      marginHorizontal: 4,
    },
    connectorActive: {
      backgroundColor: colors.blue500,
    },
    connectorFailed: {
      backgroundColor: colors.red500,
    },
    durationBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      marginTop: Spacing.md,
      paddingTop: Spacing.sm,
      borderTopWidth: 1,
      borderTopColor: colors.gray800,
    },
    durationText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      fontWeight: '500',
    },
  });
