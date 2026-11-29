/**
 * apps/mobile/components/profile/ConnectedAccountCard.tsx
 *
 * Connected account card for GitHub and Vercel OAuth integrations.
 * Supports live connected/disconnected status, username display,
 * and Connect / Disconnect actions with loading states.
 */

import { Feather } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { BorderRadius, Spacing, ThemePalette, Typography } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { Button } from '../Button';

interface ConnectedAccountCardProps {
  name: string;
  provider: 'github' | 'vercel';
  description: string;
  connected: boolean;
  username?: string | null;
  avatarUrl?: string | null;
  isLoading?: boolean;
  isActionLoading?: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
}

export const ConnectedAccountCard: React.FC<ConnectedAccountCardProps> = ({
  name,
  provider,
  description,
  connected,
  username,
  isLoading = false,
  isActionLoading = false,
  onConnect,
  onDisconnect,
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();

  return (
    <View style={styles.card}>
      <View style={styles.iconBox}>
        <Feather
          name={provider === 'github' ? 'github' : 'triangle'}
          size={18}
          color={colors.blue400}
        />
      </View>

      <View style={styles.textGroup}>
        <View style={styles.titleRow}>
          <Text style={styles.name}>{name}</Text>
          {connected ? (
            <View style={styles.connectedBadge}>
              <View style={styles.connectedDot} />
              <Text style={styles.connectedText}>CONNECTED</Text>
            </View>
          ) : (
            <View style={styles.disconnectedBadge}>
              <Text style={styles.disconnectedText}>NOT CONNECTED</Text>
            </View>
          )}
        </View>

        <Text style={styles.description} numberOfLines={2}>
          {connected && username
            ? `Connected as @${username}`
            : description}
        </Text>
      </View>

      <View style={styles.actionGroup}>
        {isLoading || isActionLoading ? (
          <ActivityIndicator size="small" color={colors.blue400} />
        ) : connected ? (
          <Button
            title="Disconnect"
            variant="outline"
            size="sm"
            onPress={onDisconnect}
            style={styles.disconnectButton}
            textStyle={{ color: colors.red400, fontSize: 11 }}
          />
        ) : (
          <Button
            title="Connect"
            variant="primary"
            size="sm"
            onPress={onConnect}
            style={styles.connectButton}
            textStyle={{ fontSize: 11 }}
          />
        )}
      </View>
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm + 2,
      paddingVertical: Spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.gray750,
    },
    iconBox: {
      width: 40,
      height: 40,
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
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs + 2,
      marginBottom: 2,
    },
    name: {
      fontSize: Typography.fontSizes.sm,
      fontWeight: '700',
      color: colors.text,
    },
    description: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      lineHeight: 16,
      marginTop: 2,
    },
    connectedBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: BorderRadius.full,
      backgroundColor: 'rgba(16, 185, 129, 0.12)',
      borderWidth: 1,
      borderColor: 'rgba(16, 185, 129, 0.3)',
    },
    connectedDot: {
      width: 5,
      height: 5,
      borderRadius: 2.5,
      backgroundColor: colors.emerald400,
    },
    connectedText: {
      fontSize: 9,
      fontWeight: '700',
      color: colors.emerald400,
      letterSpacing: 0.3,
    },
    disconnectedBadge: {
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: BorderRadius.full,
      backgroundColor: 'rgba(107, 114, 128, 0.12)',
      borderWidth: 1,
      borderColor: colors.gray700,
    },
    disconnectedText: {
      fontSize: 9,
      fontWeight: '600',
      color: colors.gray400,
      letterSpacing: 0.3,
    },
    actionGroup: {
      alignItems: 'flex-end',
      justifyContent: 'center',
      minWidth: 80,
    },
    connectButton: {
      paddingVertical: Spacing.xs + 2,
      paddingHorizontal: Spacing.sm + 4,
    },
    disconnectButton: {
      paddingVertical: Spacing.xs + 2,
      paddingHorizontal: Spacing.sm + 4,
      borderColor: 'rgba(239, 68, 68, 0.4)',
    },
  });
