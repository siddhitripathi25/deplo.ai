/**
 * apps/mobile/components/DeploymentCard.tsx
 *
 * Clickable deployment item card used on Home recent deployments,
 * Project detail history, and the global Deployment History screen.
 */
import { useAppTheme } from '../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Platform, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { Deployment } from '../types/deployment';
import { timeAgo } from '../utils';
import { Badge } from './Badge';
import { CardContainer } from './CardContainer';
import { StatusBadge } from './StatusBadge';

interface DeploymentCardProps {
  deployment: Deployment;
  onPress: () => void;
  showProjectName?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const DeploymentCard: React.FC<DeploymentCardProps> = ({
  deployment,
  onPress,
  showProjectName = true,
  style,
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  return (
    <CardContainer onPress={onPress} style={[styles.card, style]}>
      {/* Top Header Row */}
      <View style={styles.topRow}>
        <View style={styles.nameGroup}>
          {showProjectName && <Text style={styles.projectName}>{deployment.projectName}</Text>}
          <Badge
            label={deployment.environment}
            variant={deployment.environment === 'production' ? 'accent' : 'neutral'}
          />
          <View style={styles.triggerChip}>
            <Text style={styles.triggerText}>{deployment.triggerType}</Text>
          </View>
        </View>

        <StatusBadge status={deployment.status} />
      </View>

      {/* Commit Message */}
      <Text style={styles.commitMessage} numberOfLines={2}>
        {deployment.commitMessage}
      </Text>

      {/* Meta Bar: Branch, Commit SHA, Duration, Timestamp */}
      <View style={styles.metaRow}>
        <View style={styles.branchGroup}>
          <Feather name="git-branch" size={12} color={colors.gray400} />
          <Text style={styles.branchText} numberOfLines={1}>
            {deployment.branch}
          </Text>
          <Text style={styles.shaText}>({deployment.commitSha})</Text>
        </View>

        <View style={styles.timingGroup}>
          {deployment.duration && (
            <View style={styles.durationRow}>
              <Feather name="clock" size={11} color={colors.gray500} />
              <Text style={styles.durationText}>{deployment.duration}</Text>
              <Text style={styles.dotDivider}>•</Text>
            </View>
          )}
          <Text style={styles.timeText}>{timeAgo(deployment.createdAt)}</Text>
        </View>
      </View>
    </CardContainer>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    card: {
      padding: Spacing.md + 2,
      marginBottom: Spacing.sm + 2,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    nameGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs + 2,
      flex: 1,
      marginRight: Spacing.sm,
    },
    projectName: {
      fontSize: Typography.fontSizes.base,
      fontWeight: '700',
      color: colors.text,
      letterSpacing: -0.3,
    },
    triggerChip: {
      backgroundColor: 'rgba(55, 65, 81, 0.4)',
      paddingHorizontal: 5,
      paddingVertical: 1,
      borderRadius: BorderRadius.xs,
    },
    triggerText: {
      fontSize: 9,
      fontWeight: '600',
      color: colors.gray400,
      textTransform: 'uppercase',
    },
    commitMessage: {
      fontSize: Typography.fontSizes.sm,
      color: colors.gray200,
      lineHeight: 20,
      marginBottom: Spacing.sm,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    branchGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      flex: 1,
      marginRight: Spacing.sm,
    },
    branchText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray300,
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
      maxWidth: 120,
    },
    shaText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
    timingGroup: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    durationRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
    },
    durationText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
    dotDivider: {
      color: colors.gray700,
      marginHorizontal: 4,
      fontSize: 10,
    },
    timeText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
    },
  });
