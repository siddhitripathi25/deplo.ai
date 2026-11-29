/**
 * apps/mobile/components/profile/ProfileHeaderCard.tsx
 *
 * Reusable profile summary card using local placeholder user data.
 */

import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BorderRadius, Spacing, ThemePalette, Typography } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { ProfileUser } from '../../types/profile';
import { Badge } from '../Badge';

interface ProfileHeaderCardProps {
  user: ProfileUser;
}

export const ProfileHeaderCard: React.FC<ProfileHeaderCardProps> = ({ user }) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.initials}</Text>
        </View>
        <View style={styles.identity}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>
          <View style={styles.roleRow}>
            <Feather name="shield" size={11} color={colors.gray400} />
            <Text style={styles.role}>{user.role}</Text>
          </View>
        </View>
        <Badge label={user.plan} variant="accent" />
      </View>

      <View style={styles.divider} />

      <View style={styles.detailsRow}>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>MEMBER SINCE</Text>
          <Text style={styles.detailValue}>{user.memberSince}</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>LOCATION</Text>
          <Text style={styles.detailValue}>{user.location}</Text>
        </View>
      </View>
    </View>
  );
};

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.gray850,
      borderWidth: 1,
      borderColor: colors.gray750,
      borderRadius: BorderRadius.lg,
      padding: Spacing.base,
      marginBottom: Spacing.lg,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
    },
    avatar: {
      width: 54,
      height: 54,
      borderRadius: BorderRadius.full,
      backgroundColor: colors.violet600,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      fontSize: Typography.fontSizes.md,
      fontWeight: '800',
      color: colors.onAccent,
    },
    identity: {
      flex: 1,
    },
    name: {
      fontSize: Typography.fontSizes.base,
      fontWeight: '700',
      color: colors.text,
    },
    email: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      marginTop: 2,
    },
    roleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      marginTop: Spacing.xs,
    },
    role: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
    },
    divider: {
      height: 1,
      backgroundColor: colors.gray750,
      marginVertical: Spacing.md,
    },
    detailsRow: {
      flexDirection: 'row',
      gap: Spacing.lg,
    },
    detailItem: {
      flex: 1,
    },
    detailLabel: {
      fontSize: 9,
      fontWeight: '700',
      color: colors.gray500,
      letterSpacing: 0.6,
    },
    detailValue: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray300,
      marginTop: 4,
    },
  });
