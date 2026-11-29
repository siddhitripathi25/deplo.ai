/**
 * apps/mobile/app/change-password.tsx
 *
 * Protected screen for PATCH /api/v1/users/me/password.
 * Changing the password increments the backend token version, revokes all
 * other refresh sessions, and returns a fresh token pair to this device.
 */

import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { AuthField, AuthScreenShell, Button, Card } from '../components';
import { Spacing, ThemePalette, Typography } from '../constants/theme';
import { useAppTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useThemedStyles } from '../hooks/useThemedStyles';

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

export default function ChangePasswordScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const router = useRouter();
  const { changePassword, error, clearError } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const visibleError = localError ?? error;

  const resetError = () => {
    setLocalError(null);
    clearError();
  };

  const handleSubmit = async () => {
    if (!currentPassword) {
      setLocalError('Enter your current password.');
      return;
    }
    if (!PASSWORD_PATTERN.test(newPassword)) {
      setLocalError(
        'Use 8+ characters with an uppercase letter, a lowercase letter, and a number.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setLocalError('New passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert(
        'Password updated',
        'Other sessions were signed out. Your tokens on this device were rotated.',
        [{ text: 'Done', onPress: () => router.back() }]
      );
    } catch {
      // The auth context exposes a sanitized error message for display.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScreenShell
      badge="Account security"
      title="Update password."
      subtitle="Changing your password signs out other sessions and refreshes this device."
      footer={<Button title="Back to profile" variant="ghost" onPress={() => router.back()} />}
    >
      <Text style={styles.cardTitle}>Choose a strong password</Text>
      <Text style={styles.cardSubtitle}>
        Use at least 8 characters, including uppercase, lowercase, and a number.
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
        label="Current password"
        value={currentPassword}
        onChangeText={(value) => {
          resetError();
          setCurrentPassword(value);
        }}
        placeholder="Enter current password"
        secure
        autoComplete="current-password"
        returnKeyType="next"
      />
      <AuthField
        label="New password"
        value={newPassword}
        onChangeText={(value) => {
          resetError();
          setNewPassword(value);
        }}
        placeholder="Enter new password"
        secure
        autoComplete="new-password"
        returnKeyType="next"
      />
      <AuthField
        label="Confirm new password"
        value={confirmPassword}
        onChangeText={(value) => {
          resetError();
          setConfirmPassword(value);
        }}
        placeholder="Repeat new password"
        secure
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={() => void handleSubmit()}
      />

      <Button
        title="Update password"
        size="lg"
        onPress={() => void handleSubmit()}
        loading={submitting}
        disabled={!currentPassword || !newPassword || !confirmPassword}
        style={styles.submitButton}
      />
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
  });
