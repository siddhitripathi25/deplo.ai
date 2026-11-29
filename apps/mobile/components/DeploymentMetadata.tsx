/**
 * apps/mobile/components/DeploymentMetadata.tsx
 *
 * Structured 2-column key-value grid for deployment parameters.
 */
import { useAppTheme } from '../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Spacing, Typography, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { Deployment } from '../types/deployment';

interface DeploymentMetadataProps {
  deployment: Deployment;
}

export const DeploymentMetadata: React.FC<DeploymentMetadataProps> = ({ deployment }) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  return (
    <View style={styles.grid}>
      <View style={styles.item}>
        <Text style={styles.label}>TRIGGER</Text>
        <Text style={styles.value}>{deployment.triggerType.toUpperCase()}</Text>
      </View>

      <View style={styles.item}>
        <Text style={styles.label}>AUTHOR</Text>
        <Text style={styles.value}>{deployment.author}</Text>
      </View>

      <View style={styles.item}>
        <Text style={styles.label}>BRANCH</Text>
        <View style={styles.iconValRow}>
          <Feather name="git-branch" size={11} color={colors.blue400} />
          <Text style={styles.monoValue}>{deployment.branch}</Text>
        </View>
      </View>

      <View style={styles.item}>
        <Text style={styles.label}>COMMIT</Text>
        <Text style={styles.monoValue}>{deployment.commitSha}</Text>
      </View>

      <View style={styles.item}>
        <Text style={styles.label}>DURATION</Text>
        <Text style={styles.value}>{deployment.duration ?? 'In progress'}</Text>
      </View>

      <View style={styles.item}>
        <Text style={styles.label}>ENVIRONMENT</Text>
        <Text style={styles.value}>{deployment.environment.toUpperCase()}</Text>
      </View>
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.md,
      paddingVertical: Spacing.sm,
    },
    item: {
      width: '45%',
    },
    label: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.gray500,
      letterSpacing: 0.6,
      marginBottom: 4,
    },
    value: {
      fontSize: Typography.fontSizes.sm,
      color: colors.gray200,
      fontWeight: '600',
    },
    iconValRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    monoValue: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray200,
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
      fontWeight: '600',
    },
  });
