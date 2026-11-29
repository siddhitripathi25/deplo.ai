/**
 * apps/mobile/components/AppHeader.tsx
 *
 * Polished top navigation header with title/wordmark, optional back button,
 * notification bell, and profile shortcut.
 */
import { useAppTheme } from '../context/ThemeContext';

import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BorderRadius, Spacing, Typography, ThemePalette } from '../constants/theme';
import { useAlerts } from '../context/AlertsContext';
import { useThemedStyles } from '../hooks/useThemedStyles';

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBackPress?: () => void;
  showBrand?: boolean;
  rightAction?: React.ReactNode;
  style?: ViewStyle;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  subtitle,
  showBack = false,
  onBackPress,
  showBrand = false,
  rightAction,
  style,
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const { unreadCount } = useAlerts();
  const router = useRouter();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else {
      router.back();
    }
  };

  return (
    <View style={[styles.container, style]}>
      <View style={styles.leftGroup}>
        {showBack && (
          <Pressable
            onPress={handleBack}
            hitSlop={8}
            style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
          >
            <Feather name="chevron-left" size={22} color={colors.text} />
          </Pressable>
        )}

        {showBrand ? (
          <View style={styles.brandRow}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoSymbol}>⚡</Text>
            </View>
            <Text style={styles.brandText}>
              deplo<Text style={styles.brandAi}>.ai</Text>
            </Text>
          </View>
        ) : (
          <View>
            {title && <Text style={styles.titleText}>{title}</Text>}
            {subtitle && <Text style={styles.subtitleText}>{subtitle}</Text>}
          </View>
        )}
      </View>

      {/* Right accessory (or notifications/profile shortcuts) */}
      <View style={styles.rightGroup}>
        {rightAction ? (
          rightAction
        ) : (
          <View style={styles.defaultActionsRow}>
            <Pressable
              onPress={() => router.push('/(tabs)/alerts')}
              hitSlop={8}
              style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
            >
              <Feather name="bell" size={18} color={colors.gray300} />
              {unreadCount > 0 && <View style={styles.unreadDot} />}
            </Pressable>

            <Pressable
              onPress={() => router.push('/(tabs)/profile')}
              hitSlop={8}
              style={({ pressed }) => [styles.avatarButton, pressed && styles.iconButtonPressed]}
            >
              <Text style={styles.avatarInitials}>AR</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: Spacing.sm,
      marginBottom: Spacing.md,
    },
    leftGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    backButton: {
      width: 36,
      height: 36,
      borderRadius: BorderRadius.md,
      backgroundColor: colors.gray800,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: Spacing.sm,
      borderWidth: 1,
      borderColor: colors.gray700,
    },
    backButtonPressed: {
      backgroundColor: colors.gray700,
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    logoBadge: {
      width: 28,
      height: 28,
      borderRadius: BorderRadius.sm,
      backgroundColor: 'rgba(59, 130, 246, 0.15)',
      borderWidth: 1,
      borderColor: 'rgba(59, 130, 246, 0.3)',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: Spacing.sm,
    },
    logoSymbol: {
      fontSize: 14,
    },
    brandText: {
      fontSize: Typography.fontSizes.lg,
      fontWeight: '800',
      color: colors.text,
      letterSpacing: Typography.letterSpacing.tight,
    },
    brandAi: {
      color: colors.blue500,
    },
    titleText: {
      fontSize: Typography.fontSizes.lg,
      fontWeight: '700',
      color: colors.text,
      letterSpacing: -0.5,
    },
    subtitleText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      marginTop: 2,
    },
    rightGroup: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    defaultActionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    iconButton: {
      width: 36,
      height: 36,
      borderRadius: BorderRadius.md,
      backgroundColor: colors.gray850,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.gray750,
      position: 'relative',
    },
    iconButtonPressed: {
      backgroundColor: colors.gray750,
    },
    unreadDot: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.blue500,
    },
    avatarButton: {
      width: 36,
      height: 36,
      borderRadius: BorderRadius.full,
      backgroundColor: colors.violet600,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: 'rgba(139, 92, 246, 0.4)',
    },
    avatarInitials: {
      color: colors.onAccent,
      fontSize: Typography.fontSizes.xs,
      fontWeight: '700',
    },
  });
