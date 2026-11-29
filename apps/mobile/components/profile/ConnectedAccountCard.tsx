/**
 * apps/mobile/components/profile/ConnectedAccountCard.tsx
 *
 * Reusable placeholder card for third-party account connections.
 * It does not open OAuth or contact any external service.
 */

import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BorderRadius, Spacing, ThemePalette, Typography } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { ConnectedAccount, ConnectedAccountIcon } from '../../types/profile';

interface ConnectedAccountCardProps {
  account: ConnectedAccount;
  onPress: () => void;
}

function getIconName(icon: ConnectedAccountIcon): keyof typeof Feather.glyphMap {
  return icon === 'github' ? 'github' : 'cloud';
}

export const ConnectedAccountCard: React.FC<ConnectedAccountCardProps> = ({ account, onPress }) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const isPlaceholder = account.status === 'placeholder';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${account.name} connection placeholder`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.iconBox}>
        <Feather name={getIconName(account.icon)} size={18} color={colors.blue400} />
      </View>

      <View style={styles.textGroup}>
        <Text style={styles.name}>{account.name}</Text>
        <Text style={styles.description} numberOfLines={2}>
          {account.description}
        </Text>
      </View>

      <View style={styles.statusGroup}>
        <View style={[styles.statusPill, isPlaceholder && styles.placeholderPill]}>
          <Text style={[styles.statusText, isPlaceholder && styles.placeholderText]}>
            {isPlaceholder ? 'PLANNED' : 'CONNECTED'}
          </Text>
        </View>
        <Feather name="chevron-right" size={15} color={colors.gray500} />
      </View>
    </Pressable>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm + 2,
      paddingVertical: Spacing.sm + 2,
      borderBottomWidth: 1,
      borderBottomColor: colors.gray750,
    },
    pressed: {
      opacity: 0.7,
    },
    iconBox: {
      width: 38,
      height: 38,
      borderRadius: BorderRadius.md,
      backgroundColor: colors.gray800,
      borderWidth: 1,
      borderColor: colors.gray700,
      alignItems: 'center',
      justifyContent: 'center',
    },
    textGroup: {
      flex: 1,
    },
    name: {
      fontSize: Typography.fontSizes.sm,
      fontWeight: '700',
      color: colors.text,
    },
    description: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      lineHeight: 15,
      marginTop: 2,
    },
    statusGroup: {
      alignItems: 'flex-end',
      gap: Spacing.xs,
    },
    statusPill: {
      paddingHorizontal: Spacing.sm,
      paddingVertical: 3,
      borderRadius: BorderRadius.full,
      backgroundColor: 'rgba(16, 185, 129, 0.12)',
      borderWidth: 1,
      borderColor: 'rgba(16, 185, 129, 0.3)',
    },
    placeholderPill: {
      backgroundColor: 'rgba(107, 114, 128, 0.12)',
      borderColor: colors.gray700,
    },
    statusText: {
      fontSize: 9,
      fontWeight: '700',
      color: colors.emerald400,
      letterSpacing: 0.4,
    },
    placeholderText: {
      color: colors.gray400,
    },
  });
