/**
 * apps/mobile/app/(tabs)/profile.tsx
 *
 * Profile and application settings screen.
 *
 * User identity is loaded from GET /api/v1/users/me. Connected accounts,
 * billing, theme, and notification previews remain local-only placeholders.
 * Logout clears the real encrypted session and revokes the refresh token.
 *
 * The Phase 1 "Open Welcome & Diagnostics" shortcut is preserved.
 */

import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert as NativeAlert, Linking, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Button,
  Card,
  CardContainer,
  ConnectedAccountCard,
  EmptyState,
  LoadingState,
  ProfileHeaderCard,
  ScreenContainer,
  SettingsRow,
  SettingsSection,
  ToggleRow,
} from '../../components';
import { Spacing, ThemePalette, Typography } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { usePreferences } from '../../context/PreferencesContext';
import { mockAppInfo } from '../../data';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { integrationErrorMessage, integrationService } from '../../services/integrationService';
import { AuthUser } from '../../types/auth';
import { ConnectedAccountStatus } from '../../types/integrations';
import { ProfileUser } from '../../types/profile';

/** Maps the authenticated API user into the existing Profile card shape. */
function toProfileUser(user: AuthUser): ProfileUser {
  const displayName = user.name.trim() || user.email.split('@')[0];
  const parts = displayName.split(/\s+/).filter(Boolean);
  const initials = (
    parts.length > 1 ? parts[0][0] + parts[1][0] : displayName.slice(0, 2)
  ).toUpperCase();
  const memberSince = Number.isNaN(new Date(user.createdAt).getTime())
    ? 'Recently'
    : new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return {
    id: user.id,
    name: displayName,
    email: user.email,
    initials,
    plan: 'ACTIVE ACCOUNT',
    role: 'Authenticated developer',
    memberSince,
    location: 'Not provided',
  };
}

export default function ProfileScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, isDark, setMode } = useAppTheme();
  const {
    preferences,
    isLoading: isPreferencesLoading,
    isSaving: isPreferencesSaving,
    error: preferencesError,
    refreshPreferences,
    setPreference,
    resetPreferences,
  } = usePreferences();
  const { user, signOut, refreshProfile, storageAvailable, isLoading, error, requestWithAuth } =
    useAuth();
  const router = useRouter();

  const [githubStatus, setGithubStatus] = useState<ConnectedAccountStatus | null>(null);
  const [vercelStatus, setVercelStatus] = useState<ConnectedAccountStatus | null>(null);
  const [isIntegrationsLoading, setIsIntegrationsLoading] = useState(false);
  const [actionLoadingProvider, setActionLoadingProvider] = useState<'github' | 'vercel' | null>(
    null
  );

  const loadIntegrations = useCallback(async () => {
    setIsIntegrationsLoading(true);
    try {
      const [gh, vc] = await requestWithAuth(async (token) => {
        return await Promise.all([
          integrationService.getGitHubStatus(token),
          integrationService.getVercelStatus(token),
        ]);
      });
      setGithubStatus(gh);
      setVercelStatus(vc);
    } catch {
      // Graceful fallback if integration endpoints are unavailable
    } finally {
      setIsIntegrationsLoading(false);
    }
  }, [requestWithAuth]);

  useEffect(() => {
    void loadIntegrations();
  }, [loadIntegrations]);

  if (!user) {
    return null;
  }

  const profileUser = toProfileUser(user);

  const handleConnect = async (provider: 'github' | 'vercel') => {
    setActionLoadingProvider(provider);
    try {
      const result = await requestWithAuth(async (token) => {
        if (provider === 'github') {
          return await integrationService.getGitHubConnectUrl(token);
        } else {
          return await integrationService.getVercelConnectUrl(token);
        }
      });
      if (result.url) {
        await Linking.openURL(result.url);
      }
    } catch (err) {
      NativeAlert.alert('Connection Error', integrationErrorMessage(err));
    } finally {
      setActionLoadingProvider(null);
    }
  };

  const handleDisconnect = (provider: 'github' | 'vercel') => {
    const title = provider === 'github' ? 'Disconnect GitHub?' : 'Disconnect Vercel?';
    const message =
      provider === 'github'
        ? 'Disconnecting GitHub will prevent automatic repository imports and synchronization.'
        : 'Disconnecting Vercel will prevent real-time deployment status synchronization.';

    NativeAlert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Disconnect',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setActionLoadingProvider(provider);
            try {
              await requestWithAuth(async (token) => {
                if (provider === 'github') {
                  await integrationService.disconnectGitHub(token);
                } else {
                  await integrationService.disconnectVercel(token);
                }
              });
              await loadIntegrations();
              NativeAlert.alert(
                'Disconnected',
                `${provider === 'github' ? 'GitHub' : 'Vercel'} account disconnected.`
              );
            } catch (err) {
              NativeAlert.alert('Error', integrationErrorMessage(err));
            } finally {
              setActionLoadingProvider(null);
            }
          })();
        },
      },
    ]);
  };

  const handlePlaceholderPress = (title: string, message: string) => {
    NativeAlert.alert(title, message, [{ text: 'Got it' }]);
  };

  const confirmLogout = (everywhere: boolean) => {
    NativeAlert.alert(
      everywhere ? 'Log out everywhere?' : 'Log out of deplo.ai?',
      everywhere
        ? 'All refresh sessions will be revoked and existing access tokens invalidated.'
        : 'This device will be signed out and its refresh token revoked.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: everywhere ? 'Log out everywhere' : 'Log out',
          style: 'destructive',
          onPress: () => void performLogout(everywhere),
        },
      ],
      { cancelable: true }
    );
  };

  const performLogout = async (everywhere: boolean) => {
    await signOut({ everywhere });
    router.replace('/login');
  };

  const handleAccountDetails = () => {
    NativeAlert.alert(
      'Account details',
      `Name: ${profileUser.name}\nEmail: ${profileUser.email}\nMember since: ${profileUser.memberSince}`,
      [{ text: 'OK' }]
    );
  };

  const handleResetPreferences = () => {
    NativeAlert.alert(
      'Reset notification preferences?',
      'All notification choices will be restored to their API defaults.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            void resetPreferences()
              .then(() =>
                NativeAlert.alert(
                  'Preferences restored',
                  'Your saved notification choices were reset.'
                )
              )
              .catch(() =>
                NativeAlert.alert('Unable to reset', preferencesError ?? 'Please try again.')
              );
          },
        },
      ]
    );
  };

  return (
    <ScreenContainer
      refreshing={isLoading || isIntegrationsLoading}
      onRefresh={() => {
        void refreshProfile();
        void loadIntegrations();
      }}
      contentContainerStyle={styles.screenContent}
    >
      <AppHeader title="Profile" subtitle={`Signed in as ${user.email}`} />

      {error ? (
        <Card style={styles.errorCard} variant="glass">
          <Text style={styles.errorText}>{error}</Text>
        </Card>
      ) : null}

      {preferencesError ? (
        <Card style={styles.errorCard} variant="glass">
          <Text style={styles.errorText}>{preferencesError}</Text>
          <Button
            title="Retry preferences"
            variant="outline"
            size="sm"
            onPress={() => void refreshPreferences()}
            style={styles.retryButton}
          />
        </Card>
      ) : null}

      <ProfileHeaderCard user={profileUser} />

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
        subtitle="Choose which in-app alerts are generated for your account."
        footer="Saved through the API. These flags do not enable push delivery; no device token or push provider is connected."
      >
        {isPreferencesLoading && !preferences ? (
          <LoadingState message="Loading notification preferences…" />
        ) : preferences ? (
          <>
            <ToggleRow
              icon="bell"
              title="In-app alerts"
              subtitle="Master switch for every notification category"
              value={preferences.pushEnabled}
              disabled={isPreferencesSaving}
              onValueChange={(value) =>
                void setPreference('pushEnabled', value).catch(() => undefined)
              }
            />
            <ToggleRow
              icon="check-circle"
              title="Deployment succeeded"
              subtitle="Create an alert for successful builds"
              value={preferences.deploymentSuccess}
              disabled={isPreferencesSaving || !preferences.pushEnabled}
              onValueChange={(value) =>
                void setPreference('deploymentSuccess', value).catch(() => undefined)
              }
            />
            <ToggleRow
              icon="alert-circle"
              title="Deployment failed"
              subtitle="Create an alert for failed or cancelled builds"
              value={preferences.deploymentFailure}
              disabled={isPreferencesSaving || !preferences.pushEnabled}
              onValueChange={(value) =>
                void setPreference('deploymentFailure', value).catch(() => undefined)
              }
            />
            <ToggleRow
              icon="activity"
              title="Website downtime"
              subtitle="Create an alert when a website goes down"
              value={preferences.websiteDown}
              disabled={isPreferencesSaving || !preferences.pushEnabled}
              onValueChange={(value) =>
                void setPreference('websiteDown', value).catch(() => undefined)
              }
            />
            <ToggleRow
              icon="check-circle"
              title="Website recovered"
              subtitle="Create an alert when an incident is resolved"
              value={preferences.websiteRecovered}
              disabled={isPreferencesSaving || !preferences.pushEnabled}
              onValueChange={(value) =>
                void setPreference('websiteRecovered', value).catch(() => undefined)
              }
            />
            {isPreferencesSaving ? (
              <Text style={styles.savingText}>Saving preferences…</Text>
            ) : null}
          </>
        ) : (
          <EmptyState
            icon="bell"
            title="Preferences unavailable"
            description="Notification preferences could not be loaded."
            actionTitle="Retry"
            onActionPress={() => void refreshPreferences()}
          />
        )}
      </SettingsSection>

      <SettingsSection
        title="Connected accounts"
        subtitle="Manage OAuth connections to your code and deployment providers."
        footer="Connecting GitHub enables repository importing; connecting Vercel enables real-time deployment synchronization."
      >
        <ConnectedAccountCard
          name="GitHub"
          provider="github"
          description="Import repositories and sync code branches."
          connected={Boolean(githubStatus?.connected)}
          username={githubStatus?.username}
          avatarUrl={githubStatus?.avatarUrl}
          isLoading={isIntegrationsLoading}
          isActionLoading={actionLoadingProvider === 'github'}
          onConnect={() => void handleConnect('github')}
          onDisconnect={() => handleDisconnect('github')}
        />
        <ConnectedAccountCard
          name="Vercel"
          provider="vercel"
          description="Sync deployment statuses, environments and preview links."
          connected={Boolean(vercelStatus?.connected)}
          username={vercelStatus?.username}
          avatarUrl={vercelStatus?.avatarUrl}
          isLoading={isIntegrationsLoading}
          isActionLoading={actionLoadingProvider === 'vercel'}
          onConnect={() => void handleConnect('vercel')}
          onDisconnect={() => handleDisconnect('vercel')}
        />
      </SettingsSection>

      <SettingsSection title="Account" subtitle="Identity loaded from the authenticated API.">
        <SettingsRow
          icon="user"
          title="Account details"
          subtitle="Name, email, and member since"
          value={user.email}
          onPress={handleAccountDetails}
        />
        <SettingsRow
          icon="credit-card"
          title="Billing & plan"
          subtitle="Invoices, payment methods, and upgrades"
          value="Not connected"
          onPress={() =>
            handlePlaceholderPress(
              'Billing & plan',
              'Billing is a placeholder. The active-account badge reflects authentication only.'
            )
          }
        />
        <SettingsRow
          icon="lock"
          title="Security & sessions"
          subtitle="Password, token rotation, and device sessions"
          value="Active"
          onPress={() => router.push('/change-password')}
        />
        <SettingsRow
          icon="log-out"
          title="Log out everywhere"
          subtitle="Revoke all refresh sessions and invalidate access tokens"
          onPress={() => confirmLogout(true)}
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
          onPress={() => confirmLogout(false)}
          style={styles.logoutButton}
          textStyle={{ color: colors.red400 }}
        />
        <Text style={styles.logoutHint}>
          {storageAvailable
            ? 'Encrypted tokens are cleared from this device.'
            : 'This platform keeps the session in memory only.'}
        </Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>deplo.ai mobile · {user.email}</Text>
      </View>
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    screenContent: {
      paddingBottom: Spacing.xxxl + 20,
    },
    errorCard: {
      marginBottom: Spacing.md,
      padding: Spacing.md,
      backgroundColor: 'rgba(239, 68, 68, 0.08)',
      borderColor: 'rgba(239, 68, 68, 0.3)',
    },
    errorText: {
      fontSize: Typography.fontSizes.sm,
      color: colors.red400,
      lineHeight: 19,
    },
    retryButton: {
      marginTop: Spacing.sm,
    },
    savingText: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
      paddingHorizontal: Spacing.md,
      paddingBottom: Spacing.sm,
    },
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
