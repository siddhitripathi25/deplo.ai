/**
 * apps/mobile/components/DeploymentTimeline.tsx
 *
 * Visual progress stepper illustrating deployment execution:
 * Queued -> Building -> Deployed (or Failed).
 */

import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BorderRadius, Palette, Spacing, Typography } from '../constants/theme';
import { DeploymentStatus } from '../types/deployment';

interface DeploymentTimelineProps {
  status: DeploymentStatus;
  duration?: string;
}

export const DeploymentTimeline: React.FC<DeploymentTimelineProps> = ({
  status,
  duration,
}) => {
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
            <Feather name="check" size={12} color={Palette.emerald400} />
          </View>
          <Text style={styles.stepLabel}>Queued</Text>
        </View>

        {/* Connector Line 1 */}
        <View
          style={[
            styles.connector,
            (isBuilding || isReady || isFailed) && styles.connectorActive,
          ]}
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
              <Feather name="check" size={12} color={Palette.emerald400} />
            ) : isBuilding ? (
              <Feather name="loader" size={12} color={Palette.blue400} />
            ) : isFailed ? (
              <Feather name="x" size={12} color={Palette.red400} />
            ) : (
              <Feather name="circle" size={8} color={Palette.gray600} />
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
              <Feather name="globe" size={12} color={Palette.emerald400} />
            ) : isFailed ? (
              <Feather name="alert-triangle" size={12} color={Palette.red400} />
            ) : isCancelled ? (
              <Feather name="slash" size={12} color={Palette.gray500} />
            ) : (
              <Feather name="circle" size={8} color={Palette.gray600} />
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
          <Feather name="clock" size={12} color={Palette.gray400} />
          <Text style={styles.durationText}>Total Pipeline Duration: {duration}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Palette.gray850,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Palette.gray750,
    padding: Spacing.base,
    marginVertical: Spacing.sm,
  },
  title: {
    fontSize: 10,
    fontWeight: '700',
    color: Palette.gray500,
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
    borderColor: Palette.emerald500,
  },
  stepActive: {
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    borderColor: Palette.blue500,
  },
  stepFailed: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: Palette.red500,
  },
  stepPending: {
    backgroundColor: Palette.gray900,
    borderColor: Palette.gray700,
  },
  stepLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Palette.gray400,
    fontWeight: '500',
    textAlign: 'center',
  },
  stepLabelActive: {
    color: Palette.blue400,
    fontWeight: '700',
  },
  stepLabelSuccess: {
    color: Palette.emerald400,
    fontWeight: '700',
  },
  stepLabelFailed: {
    color: Palette.red400,
    fontWeight: '700',
  },
  connector: {
    flex: 1,
    height: 2,
    backgroundColor: Palette.gray800,
    marginBottom: 20,
    marginHorizontal: 4,
  },
  connectorActive: {
    backgroundColor: Palette.blue500,
  },
  connectorFailed: {
    backgroundColor: Palette.red500,
  },
  durationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Palette.gray800,
  },
  durationText: {
    fontSize: Typography.fontSizes.xs,
    color: Palette.gray400,
    fontWeight: '500',
  },
});
