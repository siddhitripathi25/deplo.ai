/**
 * apps/mobile/components/AlertCard.tsx
 *
 * Clickable alert item component for deployment and monitoring events.
 * Displays severity icon, unread indicator, category badge, and metadata.
 */

import { Feather } from '@expo/vector-icons';
import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { BorderRadius, Palette, Spacing, Typography } from '../constants/theme';
import { AlertItem, AlertSeverity } from '../types/alerts';
import { timeAgo } from '../utils';
import { CardContainer } from './CardContainer';

interface AlertCardProps {
  alert: AlertItem;
  onPress: () => void;
  onMarkAsRead?: () => void;
  style?: StyleProp<ViewStyle>;
}

function getSeverityConfig(severity: AlertSeverity) {
  switch (severity) {
    case 'critical':
      return {
        icon: 'alert-octagon' as const,
        color: Palette.red400,
        bg: 'rgba(239, 68, 68, 0.12)',
        border: 'rgba(239, 68, 68, 0.25)',
      };
    case 'warning':
      return {
        icon: 'alert-triangle' as const,
        color: Palette.amber400,
        bg: 'rgba(245, 158, 11, 0.12)',
        border: 'rgba(245, 158, 11, 0.25)',
      };
    case 'success':
      return {
        icon: 'check-circle' as const,
        color: Palette.emerald400,
        bg: 'rgba(16, 185, 129, 0.12)',
        border: 'rgba(16, 185, 129, 0.25)',
      };
    case 'info':
    default:
      return {
        icon: 'info' as const,
        color: Palette.blue400,
        bg: 'rgba(59, 130, 246, 0.12)',
        border: 'rgba(59, 130, 246, 0.25)',
      };
  }
}

export const AlertCard: React.FC<AlertCardProps> = ({
  alert,
  onPress,
  onMarkAsRead,
  style,
}) => {
  const sevCfg = getSeverityConfig(alert.severity);

  return (
    <CardContainer
      onPress={onPress}
      style={[
        styles.card,
        !alert.read && styles.unreadCard,
        style,
      ]}
    >
      <View style={styles.topRow}>
        {/* Severity Icon Box */}
        <View
          style={[
            styles.iconBox,
            {
              backgroundColor: sevCfg.bg,
              borderColor: sevCfg.border,
            },
          ]}
        >
          <Feather name={sevCfg.icon} size={15} color={sevCfg.color} />
        </View>

        {/* Content Group */}
        <View style={styles.contentGroup}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>
              {alert.title}
            </Text>

            {/* Read status & timestamp */}
            <View style={styles.timeGroup}>
              {!alert.read && <View style={styles.unreadDot} />}
              <Text style={styles.timeText}>{timeAgo(alert.createdAt)}</Text>
            </View>
          </View>

          <Text style={styles.description} numberOfLines={2}>
            {alert.description}
          </Text>

          {/* Bottom Row: Project and Category */}
          <View style={styles.footerRow}>
            <View style={styles.projectGroup}>
              <Feather
                name={alert.category === 'monitoring' ? 'activity' : 'layers'}
                size={11}
                color={Palette.gray400}
              />
              <Text style={styles.projectName}>{alert.projectName}</Text>
            </View>

            <View style={styles.categoryPill}>
              <Text style={styles.categoryText}>
                {alert.category.toUpperCase()}
              </Text>
            </View>

            {!alert.read && onMarkAsRead && (
              <Pressable
                onPress={onMarkAsRead}
                hitSlop={8}
                style={styles.markReadBtn}
              >
                <Text style={styles.markReadText}>Mark read</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </CardContainer>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    marginBottom: Spacing.sm + 2,
  },
  unreadCard: {
    borderColor: 'rgba(59, 130, 246, 0.35)',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm + 2,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginTop: 2,
  },
  contentGroup: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  title: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: '700',
    color: Palette.white,
    flex: 1,
    marginRight: Spacing.sm,
  },
  timeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  unreadDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.blue500,
  },
  timeText: {
    fontSize: Typography.fontSizes.xs,
    color: Palette.gray500,
  },
  description: {
    fontSize: Typography.fontSizes.xs + 1,
    color: Palette.gray300,
    lineHeight: 18,
    marginBottom: Spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: 'rgba(55, 65, 81, 0.25)',
  },
  projectGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  projectName: {
    fontSize: 11,
    color: Palette.gray300,
    fontWeight: '600',
  },
  categoryPill: {
    backgroundColor: 'rgba(55, 65, 81, 0.4)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  categoryText: {
    fontSize: 9,
    fontWeight: '700',
    color: Palette.gray400,
    letterSpacing: 0.5,
  },
  markReadBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  markReadText: {
    fontSize: 10,
    fontWeight: '600',
    color: Palette.blue400,
  },
});
