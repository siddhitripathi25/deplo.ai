/**
 * apps/mobile/components/DeploymentGraphic.tsx
 *
 * Vector-inspired deployment pipeline visualizer.
 * Displays a high-tech developer telemetry preview showcasing:
 * - Simulated deployment stream: Git push -> Edge CDN deployment
 * - Visual status badges
 * - Uptime & latency metrics
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BorderRadius, Palette, Shadows, Spacing, Typography } from '../constants/theme';
import { Badge } from './Badge';

export const DeploymentGraphic: React.FC = () => {
  return (
    <View style={styles.container}>
      {/* Outer ambient glow card */}
      <View style={[styles.mainCard, Shadows.card]}>
        {/* Terminal / Card Header */}
        <View style={styles.header}>
          <View style={styles.windowControls}>
            <View style={[styles.circle, { backgroundColor: '#EF4444' }]} />
            <View style={[styles.circle, { backgroundColor: '#F59E0B' }]} />
            <View style={[styles.circle, { backgroundColor: '#10B981' }]} />
          </View>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle}>deplo-core / production</Text>
          </View>
          <Badge label="LIVE" variant="success" />
        </View>

        {/* Deployment Pipeline Flow */}
        <View style={styles.pipeline}>
          {/* Step 1: Commit */}
          <View style={styles.step}>
            <View style={[styles.stepDot, { backgroundColor: Palette.blue500 }]} />
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>git push origin main</Text>
              <Text style={styles.stepMeta}>commit 8a4c1f · 2m ago</Text>
            </View>
          </View>

          {/* Connector Line */}
          <View style={styles.connector} />

          {/* Step 2: Build */}
          <View style={styles.step}>
            <View style={[styles.stepDot, { backgroundColor: Palette.violet500 }]} />
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Edge Build & Optimization</Text>
              <Text style={styles.stepMeta}>4.2s · 0 errors</Text>
            </View>
          </View>

          {/* Connector Line */}
          <View style={styles.connector} />

          {/* Step 3: Deployed */}
          <View style={styles.step}>
            <View style={[styles.stepDot, { backgroundColor: Palette.emerald500 }]} />
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Deployed to 38 Global Regions</Text>
              <Text style={styles.stepMeta}>Latency: 18ms · SSL Verified</Text>
            </View>
          </View>
        </View>

        {/* Live Metrics Row */}
        <View style={styles.metricsRow}>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>UPTIME</Text>
            <Text style={[styles.metricValue, { color: Palette.emerald400 }]}>99.99%</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>EDGE CACHE</Text>
            <Text style={[styles.metricValue, { color: Palette.blue400 }]}>98.4%</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>RESPONSE</Text>
            <Text style={[styles.metricValue, { color: Palette.violet500 }]}>18ms</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginVertical: Spacing.lg,
  },
  mainCard: {
    backgroundColor: Palette.gray850,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: 'rgba(55, 65, 81, 0.6)',
    padding: Spacing.base,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Palette.gray800,
  },
  windowControls: {
    flexDirection: 'row',
    gap: 6,
  },
  circle: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  headerTitleWrap: {
    paddingHorizontal: Spacing.sm,
  },
  headerTitle: {
    color: Palette.gray300,
    fontSize: Typography.fontSizes.xs,
    fontFamily: 'Courier',
    fontWeight: '600',
  },
  pipeline: {
    paddingVertical: Spacing.md,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: Spacing.md,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    color: Palette.gray100,
    fontSize: Typography.fontSizes.sm,
    fontWeight: '600',
  },
  stepMeta: {
    color: Palette.gray500 || '#6B7280',
    fontSize: Typography.fontSizes.xs,
    marginTop: 2,
  },
  connector: {
    width: 2,
    height: 14,
    backgroundColor: Palette.gray700,
    marginLeft: 4,
    marginVertical: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(11, 15, 25, 0.65)',
    borderRadius: BorderRadius.md,
    padding: Spacing.sm + 2,
    borderWidth: 1,
    borderColor: Palette.gray800,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  metricItem: {
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Palette.gray400 || '#9CA3AF',
    letterSpacing: 0.8,
  },
  metricValue: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: '700',
    marginTop: 2,
  },
  metricDivider: {
    width: 1,
    height: 20,
    backgroundColor: Palette.gray700,
  },
});
