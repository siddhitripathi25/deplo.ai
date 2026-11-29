/**
 * apps/mobile/app/(tabs)/profile.tsx
 *
 * Profile Tab Placeholder.
 * Includes a convenient link to the Welcome & Backend Diagnostics screen (/welcome).
 */

import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppHeader, Badge, Button, CardContainer, ScreenContainer } from '../../components';
import { BorderRadius, Palette, Spacing, Typography } from '../../constants/theme';

export default function ProfileScreen() {
  const router = useRouter();

  return (
    <ScreenContainer>
      <AppHeader title="Profile" subtitle="Developer account & diagnostics" />

      <CardContainer style={styles.profileCard}>
        <View style={styles.avatarRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>AR</Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>Alex Rivers</Text>
            <Text style={styles.userEmail}>alex@deplo.ai</Text>
          </View>
          <Badge label="PRO PLAN" variant="accent" />
        </View>
      </CardContainer>

      <CardContainer style={styles.diagnosticsCard}>
        <View style={styles.diagHeader}>
          <Feather name="server" size={18} color={Palette.blue400} />
          <Text style={styles.diagTitle}>System & API Diagnostics</Text>
        </View>
        <Text style={styles.diagDesc}>
          Inspect live Express backend connectivity, view Phase 1 welcome telemetry, or test local
          API endpoints.
        </Text>
        <Button
          title="Open Welcome & Diagnostics"
          variant="outline"
          size="sm"
          onPress={() => router.push('/welcome')}
        />
      </CardContainer>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    marginTop: Spacing.xs,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.full,
    backgroundColor: Palette.violet600,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  avatarText: {
    color: Palette.white,
    fontSize: Typography.fontSizes.md,
    fontWeight: '700',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: Typography.fontSizes.base,
    fontWeight: '700',
    color: Palette.white,
  },
  userEmail: {
    fontSize: Typography.fontSizes.xs,
    color: Palette.gray400,
    marginTop: 2,
  },
  diagnosticsCard: {
    marginTop: Spacing.sm,
  },
  diagHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  diagTitle: {
    fontSize: Typography.fontSizes.base,
    fontWeight: '700',
    color: Palette.white,
  },
  diagDesc: {
    fontSize: Typography.fontSizes.xs,
    color: Palette.gray400,
    lineHeight: 18,
    marginBottom: Spacing.md,
  },
});
