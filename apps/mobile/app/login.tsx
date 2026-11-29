/**
 * apps/mobile/app/login.tsx
 *
 * Sign-in screen backed by POST /api/v1/auth/login.
 * Uses the deplo.ai auth shell, token storage, and protected navigation.
 */

import { Feather } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AuthField, AuthScreenShell, Button, Card } from '../components';
import { Spacing, ThemePalette, Typography } from '../constants/theme';
import { useAppTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useThemedStyles } from '../hooks/useThemedStyles';

export default function LoginScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const router = useRouter();
  const { signIn, error, clearError } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const visibleError = localError ?? error;

  const handleFieldChange = (field: 'email' | 'password', value: string) => {
    setLocalError(null);
    clearError();
    if (field === 'email') {
      setEmail(value);
    } else {
      setPassword(value);
    }
  };

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      setLocalError('Enter your email and password to continue.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn({ email: email.trim(), password });
      router.replace('/(tabs)');
    } catch {
      // The auth context exposes a sanitized error message for display.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScreenShell
      badge="Secure access"
      title="Welcome back."
      subtitle="Sign in to monitor deployments, uptime, and build logs from anywhere."
      footer={
        <>
          <View style={styles.linkRow}>
            <Text style={styles.footerText}>New to deplo.ai? </Text>
            <Link href="/register" style={styles.link}>
              Create an account
            </Link>
          </View>
          <Link href="/welcome" style={styles.secondaryLink}>
            Back to diagnostics
          </Link>
        </>
      }
    >
      <Text style={styles.cardTitle}>Sign in to your account</Text>
      <Text style={styles.cardSubtitle}>
        Use the email and password for your deplo.ai workspace.
      </Text>

      {visibleError ? (
        <Card style={styles.errorCard} variant="glass">
          <View style={styles.errorRow}>
            <Feather name="alert-circle" size={16} color={colors.red400} />
            <Text style={styles.errorText}>{visibleError}</Text>
          </View>
        </Card>
      ) : null}

      <AuthField
        label="Email address"
        value={email}
        onChangeText={(value) => handleFieldChange('email', value)}
        placeholder="you@company.com"
        autoComplete="email"
        keyboardType="email-address"
        returnKeyType="next"
      />
      <AuthField
        label="Password"
        value={password}
        onChangeText={(value) => handleFieldChange('password', value)}
        placeholder="Enter your password"
        secure
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={() => void handleSubmit()}
      />

      <Button
        title="Sign in"
        size="lg"
        onPress={() => void handleSubmit()}
        loading={submitting}
        disabled={!email.trim() || !password}
        style={styles.submitButton}
      />
      <Text style={styles.securityNote}>
        Tokens are encrypted on this device. Nothing is written to plain-text storage.
      </Text>
    </AuthScreenShell>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    cardTitle: {
      fontSize: Typography.fontSizes.lg,
      fontWeight: '700',
      color: colors.text,
      marginBottom: Spacing.xs,
    },
    cardSubtitle: {
      fontSize: Typography.fontSizes.sm,
      color: colors.gray400,
      lineHeight: 20,
      marginBottom: Spacing.lg,
    },
    errorCard: {
      padding: Spacing.md,
      marginBottom: Spacing.md,
      backgroundColor: 'rgba(239, 68, 68, 0.08)',
      borderColor: 'rgba(239, 68, 68, 0.3)',
    },
    errorRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: Spacing.sm,
    },
    errorText: {
      flex: 1,
      fontSize: Typography.fontSizes.sm,
      color: colors.red400,
      lineHeight: 19,
    },
    submitButton: {
      width: '100%',
      marginTop: Spacing.sm,
    },
    securityNote: {
      marginTop: Spacing.md,
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
      textAlign: 'center',
      lineHeight: 16,
    },
    linkRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
    footerText: {
      fontSize: Typography.fontSizes.sm,
      color: colors.gray400,
    },
    link: {
      fontSize: Typography.fontSizes.sm,
      fontWeight: '700',
      color: colors.blue400,
    },
    secondaryLink: {
      fontSize: Typography.fontSizes.xs,
      color: colors.gray500,
    },
  });
