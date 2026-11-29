/**
 * apps/mobile/app/(tabs)/profile.tsx
 *
 * Profile and application settings screen.
 *
 * Everything on this screen is a local preview:
 * - user identity and connected accounts are placeholder data
 * - theme mode and notification flags are in-memory only
 * - logout shows a confirmation dialog but never clears a real session
 *
 * The Phase 1 "Open Welcome & Diagnostics" shortcut is preserved.
 */

import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Alert as NativeAlert, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Button,
  CardContainer,
  ConnectedAccountCard,
  ProfileHeaderCard,
  ScreenContainer,
  SettingsRow,
  SettingsSection,
  ToggleRow,
} from '../../components';
import { Spacing, ThemePalette, Typography } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { usePreferences } from '../../context/PreferencesContext';
import { mockAppInfo, mockConnectedAccounts, mockProfileUser } from '../../data';
import { useThemedStyles } from '../../hooks/useThemedStyles';

export default function ProfileScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, isDark, setMode } = useAppTheme();
  const { preferences, setPreference, resetPreferences, persistenceAvailable } = usePreferences();
  const router = useRouter();

  const handlePlaceholderPress = (title: string, message: string) => {
    NativeAlert.alert(title, message, [{ text: 'Got it' }]);
  };

  const handleLogoutPress = () => {
    NativeAlert.alert(
      'Log out of deplo.ai?',
      'Authentication is planned for a later phase. This preview has no active session to clear, and your local mock data will remain available.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue anyway',
          style: 'destructive',
          onPress: () =>
            NativeAlert.alert(
              'Preview only',
              'No account was signed out. Nothing was deleted or reset.',
              [{ text: 'OK' }]
            ),
        },
      ],
      { cancelable: true }
    );
  };

  const handleResetPreferences = () => {
    resetPreferences();
    NativeAlert.alert('Preferences restored', 'All local notification toggles are back on.', [
      { text: 'OK' },
    ]);
  };

  return (
    <ScreenContainer>
      <AppHeader title="Profile" subtitle="Developer account & preferences" />

      <ProfileHeaderCard user={mockProfileUser} />

      <SettingsSection
        title="Appearance"
        subtitle="Theme changes apply immediately across every screen."
        footer="Theme selection is stored in memory and resets when the app restarts."
      >
        <ToggleRow
          icon="sun"
          title="Light appearance"
          subtitle={isDark ? 'Currently using the dark theme' : 'Currently using the light theme'}
          value={!isDark}
          onValueChange={(enabled) => setMode(enabled ? 'light' : 'dark')}
        />
      </SettingsSection>

      <SettingsSection
        title="Notifications"
        subtitle="Choose which local events should be highlighted in this preview."
        footer={
          persistenceAvailable
            ? 'Preferences are saved on this device.'
            : 'Preferences are session-only: no push service or storage layer is connected yet.'
        }
      >
        <ToggleRow
          icon="bell"
          title="Push notifications"
          subtitle="Master switch for all notification categories"
          value={preferences.pushNotifications}
          onValueChange={(value) => setPreference('pushNotifications', value)}
        />
        <ToggleRow
          icon="check-circle"
          title="Deployment succeeded"
          subtitle="Highlight successful production builds"
          value={preferences.deploymentSuccess}
          onValueChange={(value) => setPreference('deploymentSuccess', value)}
          disabled={!preferences.pushNotifications}
        />
        <ToggleRow
          icon="alert-circle"
          title="Deployment failed"
          subtitle="Highlight failed or cancelled builds"
          value={preferences.deploymentFailure}
          onValueChange={(value) => setPreference('deploymentFailure', value)}
          disabled={!preferences.pushNotifications}
        />
        <ToggleRow
          icon="activity"
          title="Website downtime"
          subtitle="Highlight degraded or down monitors"
          value={preferences.websiteDowntime}
          onValueChange={(value) => setPreference('websiteDowntime', value)}
          disabled={!preferences.pushNotifications}
        />
      </SettingsSection>

      <SettingsSection
        title="Connected accounts"
        subtitle="Integration UI only — no OAuth flow is started."
        footer="GitHub and Vercel connections will be implemented with a backend in a later phase."
      >
        {mockConnectedAccounts.map((account) => (
          <ConnectedAccountCard
            key={account.id}
            account={account}
            onPress={() =>
              handlePlaceholderPress(
                `${account.name} connection`,
                'This is a placeholder card. No browser, OAuth prompt, or external API call is opened.'
              )
            }
          />
        ))}
      </SettingsSection>

      <SettingsSection title="Account" subtitle="Placeholder entries for future account management.">
        <SettingsRow
          icon="user"
          title="Account details"
          subtitle="Name, email, and workspace role"
          value="Local preview"
          onPress={() =>
            handlePlaceholderPress(
              'Account details',
              'Profile information is hard-coded for this UI preview and is not editable yet.'
            )
          }
        />
        <SettingsRow
          icon="credit-card"
          title="Billing & plan"
          subtitle="Invoices, payment methods, and upgrades"
          value="Not connected"
          onPress={() =>
            handlePlaceholderPress(
              'Billing & plan',
              'Billing is a placeholder. The PRO PLAN badge is only sample data.'
            )
          }
        />
        <SettingsRow
          icon="lock"
          title="Security & sessions"
          subtitle="Password, 2FA, and device management"
          value="Planned"
          onPress={() =>
            handlePlaceholderPress(
              'Security & sessions',
              'Authentication and session management are not implemented in this phase.'
            )
          }
        />
        <SettingsRow
          icon="rotate-ccw"
          title="Reset notification preferences"
          subtitle="Restore all local toggles to their defaults"
          onPress={handleResetPreferences}
        />
      </SettingsSection>

      <SettingsSection title="App info" subtitle="Build details for this mobile preview.">
        <SettingsRow icon="info" title="Version" value={mockAppInfo.version} />
        <SettingsRow icon="layers" title="Build" value={mockAppInfo.build} />
        <SettingsRow icon="server" title="Environment" value={mockAppInfo.environment} />
        <SettingsRow icon="database" title="Data mode" value={mockAppInfo.dataMode} />
      </SettingsSection>

      <CardContainer style={styles.diagnosticsCard} variant="accent">
        <View style={styles.diagHeader}>
          <Feather name="server" size={18} color={colors.blue400} />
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

      <View style={styles.logoutSection}>
        <Button
          title="Log out"
          variant="outline"
          size="md"
          onPress={handleLogoutPress}
          style={styles.logoutButton}
          textStyle={{ color: colors.red400 }}
        />
        <Text style={styles.logoutHint}>Demo only — no session is cleared.</Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>deplo.ai mobile · Preview build</Text>
      </View>
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    diagnosticsCard: {
      marginBottom: Spacing.md,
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
      color: colors.text,
    },
    diagDesc: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray400,
      lineHeight: 18,
      marginBottom: Spacing.md,
    },
    logoutSection: {
      alignItems: 'center',
      marginTop: Spacing.sm,
      marginBottom: Spacing.lg,
    },
    logoutButton: {
      minWidth: 180,
      borderColor: 'rgba(239, 68, 68, 0.45)',
    },
    logoutHint: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
      marginTop: Spacing.sm,
    },
    footer: {
      alignItems: 'center',
      paddingBottom: Spacing.sm,
    },
    footerText: {
      fontSize: 10,
      color: colors.gray600,
      letterSpacing: 0.4,
    },
  });
