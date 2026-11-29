/**
 * apps/mobile/app/oauth/callback.tsx
 *
 * Deep link callback route for OAuth flows (GitHub and Vercel).
 * When the browser redirect returns to `deploai://oauth/callback?provider=...&status=...`,
 * this screen processes the result, notifies the user, and navigates back to Profile.
 */

import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { Button, Card, ScreenContainer } from '../../components';
import { Spacing, ThemePalette, Typography } from '../../constants/theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useThemedStyles } from '../../hooks/useThemedStyles';

export default function OAuthCallbackScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{
    provider?: string;
    status?: string;
    message?: string;
  }>();

  const providerName = params.provider ? params.provider.toUpperCase() : 'Provider';
  const isSuccess = params.status === 'success';
  const errorMessage = params.message || 'Authorization could not be completed.';

  useEffect(() => {
    if (isSuccess) {
      Alert.alert(
        `${providerName} Connected`,
        `Your ${providerName} account has been successfully connected to deplo.ai.`,
        [
          {
            text: 'Continue',
            onPress: () => router.replace('/profile'),
          },
        ]
      );
    }
  }, [isSuccess, providerName, router]);

  return (
    <ScreenContainer contentContainerStyle={styles.container}>
      <Card style={styles.card} variant="elevated">
        <View style={styles.iconContainer}>
          <Feather
            name={isSuccess ? 'check-circle' : 'alert-circle'}
            size={40}
            color={isSuccess ? colors.emerald500 : colors.red400}
          />
        </View>

        <Text style={styles.title}>
          {isSuccess ? `${providerName} Connected!` : 'Connection Failed'}
        </Text>

        <Text style={styles.subtitle}>
          {isSuccess
            ? `Your ${providerName} account is now connected and ready for repository imports and deployment sync.`
            : errorMessage}
        </Text>

        <Button
          title="Return to Profile"
          variant="primary"
          size="md"
          onPress={() => router.replace('/profile')}
          style={styles.button}
        />
      </Card>
    </ScreenContainer>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: Spacing.xl,
    },
    card: {
      width: '100%',
      maxWidth: 400,
      alignItems: 'center',
      padding: Spacing.xl,
    },
    iconContainer: {
      marginBottom: Spacing.md,
    },
    title: {
      fontSize: Typography.fontSizes.xl,
      fontWeight: '700',
      color: colors.text,
      marginBottom: Spacing.sm,
      textAlign: 'center',
    },
    subtitle: {
      fontSize: Typography.fontSizes.sm,
      color: colors.gray400,
      textAlign: 'center',
      lineHeight: 20,
      marginBottom: Spacing.xl,
    },
    button: {
      width: '100%',
    },
  });
