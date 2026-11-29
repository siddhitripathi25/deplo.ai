/**
 * apps/mobile/components/IncidentCard.tsx
 *
 * Polished incident item component showing incident status,
 * timestamps, duration, and root cause notes.
 */
import { useAppTheme } from '../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../constants/theme';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { IncidentStatus, MonitoringIncident } from '../types/monitoring';
import { CardContainer } from './CardContainer';

interface IncidentCardProps {
  incident: MonitoringIncident;
}

function getIncidentStatusConfig(status: IncidentStatus, colors: ThemePalette) {
  switch (status) {
    case 'open':
      return {
        label: 'Open',
        color: colors.red400,
        bg: 'rgba(239, 68, 68, 0.12)',
        border: 'rgba(239, 68, 68, 0.28)',
      };
    case 'resolved':
      return {
        label: 'Resolved',
        color: colors.emerald400,
        bg: 'rgba(16, 185, 129, 0.12)',
        border: 'rgba(16, 185, 129, 0.28)',
      };
    case 'investigating':
      return {
        label: 'Investigating',
        color: colors.red400,
        bg: 'rgba(239, 68, 68, 0.12)',
        border: 'rgba(239, 68, 68, 0.28)',
      };
    case 'identified':
      return {
        label: 'Identified',
        color: colors.amber400,
        bg: 'rgba(245, 158, 11, 0.12)',
        border: 'rgba(245, 158, 11, 0.28)',
      };
    case 'monitoring':
    default:
      return {
        label: 'Monitoring',
        color: colors.blue400,
        bg: 'rgba(59, 130, 246, 0.12)',
        border: 'rgba(59, 130, 246, 0.28)',
      };
  }
}

export const IncidentCard: React.FC<IncidentCardProps> = ({ incident }) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const statusCfg = getIncidentStatusConfig(incident.status, colors);

  return (
    <CardContainer style={styles.card}>
      {/* Top Header: Title & Status Badge */}
      <View style={styles.topRow}>
        <Text style={styles.title} numberOfLines={2}>
          {incident.title}
        </Text>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: statusCfg.bg,
              borderColor: statusCfg.border,
            },
          ]}
        >
          <Text style={[styles.badgeText, { color: statusCfg.color }]}>{statusCfg.label}</Text>
        </View>
      </View>

      {/* Description */}
      <Text style={styles.description}>{incident.description}</Text>

      {/* Details Grid: Started, Duration, Component */}
      <View style={styles.metaGrid}>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>DURATION</Text>
          <View style={styles.metaRow}>
            <Feather name="clock" size={11} color={colors.gray400} />
            <Text style={styles.metaValue}>{incident.duration || 'Ongoing'}</Text>
          </View>
        </View>

        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>AFFECTED COMPONENT</Text>
          <View style={styles.metaRow}>
            <Feather name="server" size={11} color={colors.gray400} />
            <Text style={styles.metaValue} numberOfLines={1}>
              {incident.affectedComponent}
            </Text>
          </View>
        </View>
      </View>
    </CardContainer>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    card: {
      padding: Spacing.md,
      marginBottom: Spacing.sm,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: Spacing.sm,
      marginBottom: Spacing.xs,
    },
    title: {
      fontSize: Typography.fontSizes.sm,
      fontWeight: '700',
      color: colors.text,
      flex: 1,
    },
    badge: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: BorderRadius.xs,
      borderWidth: 1,
    },
    badgeText: {
      fontSize: 10,
      fontWeight: '700',
      textTransform: 'uppercase',
    },
    description: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray300,
      lineHeight: 18,
      marginBottom: Spacing.sm,
    },
    metaGrid: {
      flexDirection: 'row',
      gap: Spacing.md,
      paddingTop: Spacing.xs + 2,
      borderTopWidth: 1,
      borderTopColor: 'rgba(55, 65, 81, 0.35)',
    },
    metaItem: {
      flex: 1,
    },
    metaLabel: {
      fontSize: 9,
      fontWeight: '700',
      color: colors.gray500,
      letterSpacing: 0.6,
      marginBottom: 2,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    metaValue: {
      fontSize: 11,
      color: colors.gray300,
      fontWeight: '500',
    },
  });
