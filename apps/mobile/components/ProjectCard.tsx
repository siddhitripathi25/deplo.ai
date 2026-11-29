/**
 * apps/mobile/components/ProjectCard.tsx
 *
 * Polished project card component for the Projects directory.
 * Displays project name, framework badge, repository, domain, status, and timestamp.
 */
import { useAppTheme } from '../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { Project } from '../types/project';
import { CardContainer } from './CardContainer';
import { StatusBadge } from './StatusBadge';

interface ProjectCardProps {
  project: Project;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, onPress, style }) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  return (
    <CardContainer onPress={onPress} style={[styles.card, style]}>
      {/* Top Row: Name, Framework, Status */}
      <View style={styles.topRow}>
        <View style={styles.nameGroup}>
          <Text style={styles.projectName}>{project.name}</Text>
          <View style={styles.frameworkChip}>
            <Text style={styles.frameworkText}>{project.framework}</Text>
          </View>
        </View>
        <StatusBadge status={project.status} />
      </View>

      {/* Description if present */}
      {project.description && (
        <Text style={styles.description} numberOfLines={2}>
          {project.description}
        </Text>
      )}

      {/* Repository & Domain Row */}
      <View style={styles.detailsBlock}>
        <View style={styles.detailRow}>
          <Feather name="git-branch" size={13} color={colors.gray400} />
          <Text style={styles.repoText} numberOfLines={1}>
            {project.repository}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Feather name="globe" size={13} color={colors.blue400} />
          <Text style={styles.domainText} numberOfLines={1}>
            {project.productionDomain}
          </Text>
        </View>
      </View>

      {/* Bottom Footer: Uptime, Last Deployed, Chevron */}
      <View style={styles.footerRow}>
        <View style={styles.telemetryGroup}>
          <Text style={styles.uptimeLabel}>Uptime:</Text>
          <Text style={styles.uptimeValue}>{project.uptime}</Text>
          <Text style={styles.dotDivider}>•</Text>
          <Text style={styles.timeText}>{project.lastDeploymentTime}</Text>
        </View>

        <View style={styles.arrowGroup}>
          <Text style={styles.viewDetailsText}>Details</Text>
          <Feather name="chevron-right" size={14} color={colors.gray400} />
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
      marginBottom: Spacing.xs,
    },
    nameGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      flex: 1,
      marginRight: Spacing.sm,
    },
    projectName: {
      fontSize: Typography.fontSizes.base,
      fontWeight: '700',
      color: colors.text,
      letterSpacing: -0.3,
    },
    frameworkChip: {
      backgroundColor: 'rgba(55, 65, 81, 0.45)',
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: BorderRadius.xs,
      borderWidth: 1,
      borderColor: colors.gray700,
    },
    frameworkText: {
      fontSize: 10,
      fontWeight: '600',
      color: colors.gray300,
    },
    description: {
      fontSize: Typography.fontSizes.xs + 1,
      color: colors.gray400,
      lineHeight: 18,
      marginBottom: Spacing.sm,
    },
    detailsBlock: {
      gap: 4,
      marginBottom: Spacing.sm,
      paddingVertical: Spacing.xs,
      borderTopWidth: 1,
      borderTopColor: 'rgba(55, 65, 81, 0.35)',
    },
    detailRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    repoText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray300,
      flex: 1,
    },
    domainText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.blue400,
      fontWeight: '500',
      flex: 1,
    },
    footerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: Spacing.xs + 2,
      borderTopWidth: 1,
      borderTopColor: 'rgba(55, 65, 81, 0.35)',
    },
    telemetryGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    uptimeLabel: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
    },
    uptimeValue: {
      fontSize: Typography.fontSizes.xs,
      color: colors.emerald400,
      fontWeight: '600',
    },
    dotDivider: {
      color: colors.gray700,
      fontSize: 10,
    },
    timeText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
    },
    arrowGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    viewDetailsText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      fontWeight: '600',
    },
  });
