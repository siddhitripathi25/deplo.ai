/**
 * apps/mobile/components/ResponseTimeChart.tsx
 *
 * Lightweight, dependency-free native bar chart for response time telemetry.
 * Displays latency bars over time with touch inspection and average indicators.
 */
import { useAppTheme } from '../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { ResponseTimePoint } from '../types/monitoring';

interface ResponseTimeChartProps {
  data: ResponseTimePoint[];
  averageMs: number;
  style?: ViewStyle;
}

export const ResponseTimeChart: React.FC<ResponseTimeChartProps> = ({ data, averageMs, style }) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const maxMs = Math.max(...data.map((d) => d.responseTimeMs), 100);
  const selectedPoint =
    selectedIndex !== null && data[selectedIndex] ? data[selectedIndex] : data[data.length - 1];

  return (
    <View style={[styles.container, style]}>
      {/* Chart Header: Average & Inspected Point */}
      <View style={styles.header}>
        <View>
          <Text style={styles.metricLabel}>RESPONSE TIME HISTORY (24H)</Text>
          <View style={styles.readingRow}>
            <Text style={styles.primaryValue}>
              {selectedPoint
                ? selectedPoint.responseTimeMs === 0
                  ? 'Timeout'
                  : `${selectedPoint.responseTimeMs}ms`
                : `${averageMs}ms`}
            </Text>
            {selectedPoint && <Text style={styles.timeLabel}>at {selectedPoint.timeLabel}</Text>}
          </View>
        </View>

        <View style={styles.avgBadge}>
          <Feather name="activity" size={11} color={colors.blue400} />
          <Text style={styles.avgBadgeText}>Avg: {averageMs}ms</Text>
        </View>
      </View>

      {/* Chart Bars Area */}
      <View style={styles.chartArea}>
        {/* Horizontal grid lines */}
        <View style={styles.gridLineTop} />
        <View style={styles.gridLineMid} />

        {/* Bars Container */}
        <View style={styles.barsContainer}>
          {data.map((point, index) => {
            const isSelected = selectedIndex === index;
            const isTimeout = point.responseTimeMs === 0;
            const heightPercent = isTimeout
              ? 8
              : Math.min(100, Math.max(8, (point.responseTimeMs / maxMs) * 100));

            return (
              <Pressable
                key={index}
                style={styles.barColumn}
                onPress={() => setSelectedIndex(index)}
                hitSlop={{ top: 10, bottom: 10, left: 2, right: 2 }}
              >
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { height: `${heightPercent}%` },
                      isTimeout
                        ? styles.barTimeout
                        : isSelected
                          ? styles.barSelected
                          : point.responseTimeMs > 250
                            ? styles.barDegraded
                            : styles.barNormal,
                    ]}
                  />
                </View>

                {/* X-axis label */}
                <Text
                  style={[styles.xLabel, isSelected && styles.xLabelSelected]}
                  numberOfLines={1}
                >
                  {point.timeLabel}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Footer Legend */}
      <View style={styles.footerLegend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.blue500 }]} />
          <Text style={styles.legendText}>Normal (&lt;250ms)</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.amber500 }]} />
          <Text style={styles.legendText}>Degraded (&gt;250ms)</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.red500 }]} />
          <Text style={styles.legendText}>Timeout</Text>
        </View>
      </View>
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      backgroundColor: colors.gray900,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      borderColor: colors.gray800,
      padding: Spacing.md,
      marginVertical: Spacing.sm,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      marginBottom: Spacing.md,
    },
    metricLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.gray500,
      letterSpacing: 0.6,
      marginBottom: 4,
    },
    readingRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 8,
    },
    primaryValue: {
      fontSize: Typography.fontSizes.xl,
      fontWeight: '700',
      color: colors.text,
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
      letterSpacing: -0.5,
    },
    timeLabel: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
    },
    avgBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: 'rgba(59, 130, 246, 0.12)',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: BorderRadius.full,
      borderWidth: 1,
      borderColor: 'rgba(59, 130, 246, 0.25)',
    },
    avgBadgeText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.blue400,
    },
    chartArea: {
      height: 140,
      position: 'relative',
      justifyContent: 'flex-end',
      marginBottom: Spacing.sm,
    },
    gridLineTop: {
      position: 'absolute',
      top: 10,
      left: 0,
      right: 0,
      height: 1,
      backgroundColor: 'rgba(55, 65, 81, 0.3)',
    },
    gridLineMid: {
      position: 'absolute',
      top: 70,
      left: 0,
      right: 0,
      height: 1,
      backgroundColor: 'rgba(55, 65, 81, 0.2)',
    },
    barsContainer: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      height: '100%',
      paddingBottom: 20, // space for x-labels
    },
    barColumn: {
      flex: 1,
      height: '100%',
      alignItems: 'center',
      justifyContent: 'flex-end',
      marginHorizontal: 1,
    },
    barTrack: {
      width: '75%',
      height: '80%',
      justifyContent: 'flex-end',
    },
    barFill: {
      width: '100%',
      borderRadius: BorderRadius.xs,
    },
    barNormal: {
      backgroundColor: colors.blue500,
    },
    barDegraded: {
      backgroundColor: colors.amber500,
    },
    barTimeout: {
      backgroundColor: colors.red500,
    },
    barSelected: {
      backgroundColor: colors.onAccent,
      shadowColor: colors.blue400,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.8,
      shadowRadius: 6,
      elevation: 4,
    },
    xLabel: {
      fontSize: 9,
      color: colors.gray500,
      marginTop: 4,
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
    xLabelSelected: {
      color: colors.text,
      fontWeight: '700',
    },
    footerLegend: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.md,
      paddingTop: Spacing.xs,
      borderTopWidth: 1,
      borderTopColor: colors.gray800,
    },
    legendItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    legendDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    legendText: {
      fontSize: 10,
      color: colors.gray400,
    },
  });
