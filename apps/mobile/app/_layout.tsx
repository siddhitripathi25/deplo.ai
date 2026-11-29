/**
 * apps/mobile/app/_layout.tsx
 *
 * Root Stack Navigator for deplo.ai Mobile.
 * Coordinates the protected (tabs) interface, detail screens, authentication
 * screens, and the public /welcome diagnostics screen. App-wide providers are
 * mounted here so every route shares one authenticated session.
 */

import { Stack, usePathname, useRouter, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { AppHeader, ErrorState, ScreenContainer } from '../components';
import { Spacing, ThemePalette } from '../constants/theme';
import { AppProviders, useAppTheme, useAuth } from '../context';
import { useThemedStyles } from '../hooks/useThemedStyles';

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <AppProviders>
      <ScreenContainer>
        <AppHeader title="Something went wrong" subtitle="This screen could not be rendered" />
        <ErrorState
          title="Unable to load this screen"
          message={error.message || 'An unexpected error occurred in the mobile preview.'}
          onRetry={retry}
        />
      </ScreenContainer>
    </AppProviders>
  );
}

/** Redirects unauthenticated users away from protected routes. */
function useProtectedRouting() {
  const { user, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) {
      return;
    }

    const isAuthScreen = pathname === '/login' || pathname === '/register';
    const isPublicScreen =
      isAuthScreen || pathname === '/welcome' || pathname === '/oauth/callback';

    if (!user && !isPublicScreen) {
      router.replace('/login');
      return;
    }
    if (user && isAuthScreen) {
      router.replace('/(tabs)');
    }
  }, [isLoading, pathname, router, user]);
}

function SessionLoading() {
  const styles = useThemedStyles(createLoadingStyles);
  const { colors } = useAppTheme();

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.blue500} />
      <Text style={styles.text}>Restoring your secure session…</Text>
    </View>
  );
}

export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}

function RootNavigator() {
  const { colors, isDark } = useAppTheme();
  const { isLoading } = useAuth();
  useProtectedRouting();

  if (isLoading) {
    return <SessionLoading />;
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: colors.gray900,
          },
          animation: 'fade_from_bottom',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
        <Stack.Screen name="register" options={{ animation: 'fade' }} />
        <Stack.Screen
          name="change-password"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen
          name="welcome"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="deployment/[id]"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="deployments/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="project/[id]"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="projects/import"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="oauth/callback"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="monitoring/[id]"
          options={{
            animation: 'slide_from_right',
          }}
        />
      </Stack>
    </>
  );
}

const createLoadingStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.base,
      backgroundColor: colors.gray900,
    },
    text: {
      fontSize: 13,
      color: colors.gray400,
    },
  });
