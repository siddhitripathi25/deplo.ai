/**
 * apps/mobile/app/register.tsx
 *
 * Registration screen backed by POST /api/v1/auth/register.
 * Client-side validation mirrors the backend password policy before submit.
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

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const router = useRouter();
  const { signUp, error, clearError } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const visibleError = localError ?? error;

  const resetError = () => {
    setLocalError(null);
    clearError();
  };

  const handleSubmit = async () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim();

    if (cleanName.length < 2) {
      setLocalError('Enter a name with at least 2 characters.');
      return;
    }
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setLocalError('Enter a valid email address.');
      return;
    }
    if (!PASSWORD_PATTERN.test(password)) {
      setLocalError(
        'Use 8+ characters with an uppercase letter, a lowercase letter, and a number.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await signUp({ name: cleanName, email: cleanEmail, password });
      router.replace('/(tabs)');
    } catch {
      // The auth context exposes a sanitized error message for display.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScreenShell
      badge="Create account"
      title="Start shipping smarter."
      subtitle="One account gives you deployment history, uptime alerts, and secure API access."
      footer={
        <>
          <View style={styles.linkRow}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <Link href="/login" style={styles.link}>
              Sign in
            </Link>
          </View>
          <Link href="/welcome" style={styles.secondaryLink}>
            Back to diagnostics
          </Link>
        </>
      }
    >
      <Text style={styles.cardTitle}>Create your workspace</Text>
      <Text style={styles.cardSubtitle}>
        Your password is hashed before it reaches the database.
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
        label="Full name"
        value={name}
        onChangeText={(value) => {
          resetError();
          setName(value);
        }}
        placeholder="Alex Rivers"
        autoComplete="name"
        returnKeyType="next"
      />
      <AuthField
        label="Email address"
        value={email}
        onChangeText={(value) => {
          resetError();
          setEmail(value);
        }}
        placeholder="you@company.com"
        autoComplete="email"
        keyboardType="email-address"
        returnKeyType="next"
      />
      <AuthField
        label="Password"
        value={password}
        onChangeText={(value) => {
          resetError();
          setPassword(value);
        }}
        placeholder="At least 8 characters"
        secure
        autoComplete="new-password"
        returnKeyType="next"
        helper="8–128 characters, with uppercase, lowercase, and a number."
      />
      <AuthField
        label="Confirm password"
        value={confirmPassword}
        onChangeText={(value) => {
          resetError();
          setConfirmPassword(value);
        }}
        placeholder="Repeat your password"
        secure
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={() => void handleSubmit()}
      />

      <Button
        title="Create account"
        size="lg"
        onPress={() => void handleSubmit()}
        loading={submitting}
        disabled={!name.trim() || !email.trim() || !password || !confirmPassword}
        style={styles.submitButton}
      />
      <Text style={styles.securityNote}>
        By continuing, you agree to keep your credentials private. deplo.ai never stores plain-text
        passwords.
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
